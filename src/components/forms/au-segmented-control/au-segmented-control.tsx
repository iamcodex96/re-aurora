import {
  AttachInternals,
  Component,
  Element,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  FormControlController,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  dispatchHostInput,
  joinIdRefs,
  omitUndefinedAttributes,
  requiredSelectionFlags,
  restoredText,
} from '../../../shared/form-control';
import { ITEM_UPDATE_EVENT, initialTabStop, rovingTargetIndex } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  SEGMENTED_CONTROL_ORIENTATION,
  SEGMENTED_CONTROL_SIZE,
  SEGMENTED_OPTION_MODE,
  isSegmentedControlOrientation,
  isSegmentedControlSize,
  segmentedFormValue,
  type SegmentedControlOrientation,
  type SegmentedControlSize,
} from '../internal/segmented';

const ITEM_TAG = 'au-segmented-option';

/** The part of an `au-segmented-option` the group reads and writes. */
type OptionItem = HTMLElement & {
  value: string;
  selected: boolean;
  disabled: boolean;
  mode: string;
};

/** The values a browser restored for a multiple group: the entries saved under its own name. */
function restoredValues(
  state: string | File | FormData | null,
  name: string | undefined,
): string[] | undefined {
  // Not `instanceof FormData`: the restored object may come from another realm.
  if (!name?.trim() || state === null || typeof state !== 'object') return undefined;
  const { getAll } = state as { getAll?: unknown };
  if (typeof getAll !== 'function') return undefined;
  return (state as FormData)
    .getAll(name)
    .filter((entry): entry is string => typeof entry === 'string');
}

@Component({
  tag: 'au-segmented-control',
  styleUrl: 'au-segmented-control.scss',
  shadow: true,
  formAssociated: true,
})
export class AuSegmentedControl {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Switches to toggle semantics: several options can be selected and the group is a `role="group"` of buttons. */
  @Prop({ reflect: true }) multiple = false;

  /** Value of the selected option in single mode. Unset means no selection. Updated when the user selects an option. */
  @Prop({ mutable: true }) value: string | undefined = undefined;

  /** Values of the selected options in multiple mode. A new array on every user change; never mutate it. */
  @Prop({ mutable: true, attribute: null }) values: string[] = [];

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Visible group label, referenced by the group through `aria-labelledby`. */
  @Prop() label?: string;

  /** Layout. Multiple mode also uses it to choose the arrow keys. Unsupported values fall back to `horizontal`. */
  @Prop({ reflect: true }) orientation: SegmentedControlOrientation =
    SEGMENTED_CONTROL_ORIENTATION.horizontal;

  /** Density. Unsupported values fall back to `medium`. */
  @Prop({ reflect: true }) size: SegmentedControlSize = SEGMENTED_CONTROL_SIZE.medium;

  /** Makes a single-mode group without a selection invalid. Ignored in multiple mode. */
  @Prop({ reflect: true }) required = false;

  /** Disables every option and excludes the group from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Exposes an invalid state even when the group has no constraint violation. */
  @Prop({ reflect: true }) invalid = false;

  /** Supporting text displayed below the group. */
  @Prop() hint?: string;

  /** Error text displayed below the group and exposed to assistive technology. */
  @Prop() error?: string;

  /**
   * Fallback message for the invalid state, exposed through constraint validation only.
   * It is not rendered; use `error` for visible text. Use it to localize the default message.
   */
  @Prop({ attribute: 'invalid-message' }) invalidMessage?: string;

  /** Accessible name used when there is no visible label. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  @State() private formDisabled = false;
  @State() private hasInteracted = false;
  @State() private nativeInvalid = false;

  private readonly groupId = createControlId('segmented-control');
  private readonly labelId = `${this.groupId}-label`;
  private readonly hintId = controlDescriptionIds(this.groupId).hint;
  private readonly errorId = controlDescriptionIds(this.groupId).error;
  private readonly formControl = new FormControlController(() => this.internals);

  private slotElement: HTMLSlotElement | undefined;
  private items: OptionItem[] = [];
  private tabStopIndex = -1;
  /** The option that last had focus: the multiple-mode tab stop (SG-D7). */
  private lastFocused: OptionItem | undefined;
  /** The `selected` value the group last wrote to each item, to tell a consumer write from a value change. */
  private readonly knownSelected = new WeakMap<OptionItem, boolean>();
  /** True while the group writes item state; `au-item-update` is ignored meanwhile. */
  private syncing = false;
  /** True while a switch of `multiple` converts `value` and `values`. */
  private converting = false;
  private initialized = false;
  private initialValue: string | undefined;
  private initialValues: string[] = [];
  private pendingRestore: string | undefined;
  private pendingRestoreValues: string[] | undefined;

  componentWillLoad(): void {
    if (this.multiple) this.value = undefined;
    else this.values = [];
    this.initialValue = this.value;
    this.initialValues = [...this.values];
  }

  componentDidLoad(): void {
    this.discoverItems();
  }

  componentDidRender(): void {
    this.refresh();
  }

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.refresh();
  }

  /** Returns the group to the selection it had when it first discovered its options. */
  formResetCallback(): void {
    this.hasInteracted = false;
    if (this.multiple) this.values = [...this.initialValues];
    else this.value = this.initialValue;
    this.refresh();
  }

  /** Restores the selection supplied by browser form-state restoration. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    const restoredSingle = this.multiple ? undefined : restoredText(state);
    const restoredMultiple = this.multiple ? restoredValues(state, this.name) : undefined;
    if (restoredSingle === undefined && restoredMultiple === undefined) return;
    this.hasInteracted = false;
    // Before the first discovery the reset target is not known yet; apply it afterwards.
    if (!this.initialized) {
      this.pendingRestore = restoredSingle;
      this.pendingRestoreValues = restoredMultiple;
      return;
    }
    if (restoredMultiple !== undefined) this.values = restoredMultiple;
    else this.value = restoredSingle;
    this.refresh();
  }

  /** Focuses the tab-stop option (the selected one in single mode, else the first enabled one). */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.items[this.tabStopIndex]?.focus(options);
  }

  @Watch('multiple')
  protected handleMultipleChange(): void {
    // Convert the state without events: single to multiple keeps the selection, multiple to single keeps the first value.
    this.converting = true;
    try {
      if (this.multiple) {
        this.values = this.value ? [this.value] : [];
        this.value = undefined;
      } else {
        this.value = this.values[0];
        this.values = [];
      }
    } finally {
      this.converting = false;
    }
    this.refresh();
  }

  @Watch('value')
  protected handleValueChange(): void {
    if (this.converting) return;
    // `value` belongs to single mode: a write in multiple mode is ignored.
    if (this.multiple) {
      if (this.value !== undefined) this.value = undefined;
      return;
    }
    this.refresh();
  }

  @Watch('values')
  protected handleValuesChange(): void {
    if (this.converting) return;
    // `values` belongs to multiple mode: a write in single mode is ignored.
    if (!this.multiple) {
      if (this.values.length > 0) this.values = [];
      return;
    }
    this.refresh();
  }

  @Listen('invalid')
  protected handleInvalidEvent(): void {
    this.hasInteracted = true;
  }

  @Listen(ITEM_UPDATE_EVENT)
  protected handleItemUpdate(event: Event): void {
    if (this.syncing) return;
    const item = event.target as OptionItem;
    const index = this.items.indexOf(item);
    if (index === -1) return;

    // A changed `selected` is a consumer write; a changed `value`, `disabled` or `mode` only needs a re-sync.
    if (item.selected !== (this.knownSelected.get(item) ?? false)) {
      if (this.multiple) {
        if (item.selected) {
          if (!this.isSkipped(index) && !this.values.includes(item.value)) {
            this.values = this.withValue(this.values, item.value);
          }
        } else if (this.values.includes(item.value) && this.isFirstWithValue(index)) {
          this.values = this.values.filter((value) => value !== item.value);
        }
      } else if (item.selected) {
        if (!this.isSkipped(index)) this.value = item.value;
      } else if (index === this.checkedIndex()) {
        this.value = undefined;
      }
    }
    this.refresh();
  }

  @Listen('focusin')
  protected handleFocusIn(event: FocusEvent): void {
    const item = event.target as OptionItem;
    const index = this.items.indexOf(item);
    if (index === -1 || this.isSkipped(index) || this.lastFocused === item) return;
    this.lastFocused = item;
    // Only the multiple-mode tab stop follows focus (single mode follows the selection).
    if (this.multiple) this.syncItems();
  }

  @Listen('keydown')
  protected handleKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = this.items.indexOf(event.target as OptionItem);
    if (index === -1 || this.isSkipped(index)) return;

    if (event.key === ' ' || (this.multiple && event.key === 'Enter')) {
      // Always stop the page from scrolling; Space on a selected radio does nothing else.
      event.preventDefault();
      if (this.multiple) this.toggleByUser(index);
      else this.selectByUser(index);
      return;
    }

    const target = rovingTargetIndex({
      key: event.key,
      current: index,
      count: this.items.length,
      orientation: this.multiple ? this.safeOrientation : 'both',
      rtl: getComputedStyle(this.host).direction === 'rtl',
      loop: true,
      homeEnd: this.multiple,
      isSkipped: (candidate) => this.isSkipped(candidate),
    });
    if (target === null) return;
    event.preventDefault();
    if (target === index) return;
    this.items[target]?.focus();
    // Single mode: selection follows focus. Multiple mode: arrows move focus only.
    if (!this.multiple) this.selectByUser(target);
  }

  @Listen('click')
  protected handleClick(event: MouseEvent): void {
    const item = (event.target as Element).closest?.(ITEM_TAG) as OptionItem | null | undefined;
    const index = item ? this.items.indexOf(item) : -1;
    if (!item || index === -1 || this.isSkipped(index)) return;
    item.focus();
    if (this.multiple) this.toggleByUser(index);
    else this.selectByUser(index);
  }

  private handleSlotChange = (): void => {
    this.discoverItems();
  };

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get errorText(): string | undefined {
    return this.error?.trim() || undefined;
  }

  private get hintText(): string | undefined {
    return this.hint?.trim() || undefined;
  }

  private get hasCustomInvalidState(): boolean {
    return this.invalid || Boolean(this.errorText);
  }

  private get isInvalid(): boolean {
    return (
      !this.isDisabled && (this.hasCustomInvalidState || (this.nativeInvalid && this.hasInteracted))
    );
  }

  private get descriptionIds(): string | undefined {
    return joinIdRefs(
      this.hintText ? this.hintId : undefined,
      this.errorText ? this.errorId : undefined,
    );
  }

  private get safeOrientation(): SegmentedControlOrientation {
    return isSegmentedControlOrientation(this.orientation)
      ? this.orientation
      : SEGMENTED_CONTROL_ORIENTATION.horizontal;
  }

  private get safeSize(): SegmentedControlSize {
    return isSegmentedControlSize(this.size) ? this.size : SEGMENTED_CONTROL_SIZE.medium;
  }

  /** Skipped items are the disabled ones, or all of them when the group is disabled. */
  private isSkipped(index: number): boolean {
    return this.isDisabled || this.items[index]?.disabled === true;
  }

  /** The first item whose value equals the group value (single mode), or -1. */
  private checkedIndex(): number {
    const { value } = this;
    return value === undefined ? -1 : this.items.findIndex((item) => item.value === value);
  }

  /** True when no earlier item has the same value (the first item with a duplicate value wins). */
  private isFirstWithValue(index: number): boolean {
    const value = this.items[index]?.value;
    return this.items.findIndex((item) => item.value === value) === index;
  }

  /** The indexes of the selected items: the first item per selected value. */
  private selectedIndexes(): Set<number> {
    const selected = new Set<number>();
    if (!this.multiple) {
      const index = this.checkedIndex();
      if (index !== -1) selected.add(index);
      return selected;
    }
    this.items.forEach((item, index) => {
      if (this.values.includes(item.value) && this.isFirstWithValue(index)) selected.add(index);
    });
    return selected;
  }

  /** The values of the selected, enabled items in DOM order: what the form submits. */
  private enabledSelectedValues(): string[] {
    if (!this.multiple) {
      const { value } = this;
      if (value === undefined) return [];
      const match = this.items.find(
        (item, index) => !this.isSkipped(index) && item.value === value,
      );
      return match ? [match.value] : [];
    }
    return this.items.flatMap((item, index) =>
      this.selectedIndexes().has(index) && !this.isSkipped(index) ? [item.value] : [],
    );
  }

  /** Adds `value` to `values` and keeps the list in DOM order (unknown values stay last). */
  private withValue(values: string[], value: string): string[] {
    const position = (candidate: string): number => {
      const index = this.items.findIndex((item) => item.value === candidate);
      return index === -1 ? Number.MAX_SAFE_INTEGER : index;
    };
    return [...values, value].sort((a, b) => position(a) - position(b));
  }

  /** Reads the assigned options and, once, resolves the initial selection and the reset target. */
  private discoverItems(): void {
    const assigned = this.slotElement?.assignedElements({ flatten: true }) ?? [];
    this.items = assigned.filter((element) => element.localName === ITEM_TAG) as OptionItem[];

    if (!this.initialized && this.items.length > 0) {
      this.initialized = true;
      const preSelected = this.items.filter(
        (item) => item.selected || item.hasAttribute('selected'),
      );
      if (this.multiple) {
        if (this.values.length === 0 && preSelected.length > 0) {
          this.values = Array.from(new Set(preSelected.map((item) => item.value)));
        }
        this.initialValues = [...this.values];
        if (this.pendingRestoreValues !== undefined) {
          this.values = this.pendingRestoreValues;
          this.pendingRestoreValues = undefined;
        }
      } else {
        if (this.value === undefined && preSelected[0]) this.value = preSelected[0].value;
        this.initialValue = this.value;
        if (this.pendingRestore !== undefined) {
          this.value = this.pendingRestore;
          this.pendingRestore = undefined;
        }
      }
    }
    this.refresh();
  }

  /** Writes every owned attribute and the form value from the current facts. */
  private refresh(): void {
    this.syncItems();
    this.syncFormState();
  }

  private syncItems(): void {
    const { items } = this;
    const selected = this.selectedIndexes();
    const mode = this.multiple ? SEGMENTED_OPTION_MODE.toggle : SEGMENTED_OPTION_MODE.radio;

    if (this.isDisabled) {
      this.tabStopIndex = -1;
    } else if (this.multiple) {
      // Focus and selection diverge here: the tab stop is the last focused option, else the first enabled one.
      const focused = this.lastFocused ? items.indexOf(this.lastFocused) : -1;
      this.tabStopIndex =
        focused !== -1 && !this.isSkipped(focused)
          ? focused
          : initialTabStop({
              count: items.length,
              selected: -1,
              isSkipped: (index) => this.isSkipped(index),
            });
    } else {
      this.tabStopIndex = initialTabStop({
        count: items.length,
        selected: this.checkedIndex(),
        isSkipped: (index) => this.isSkipped(index),
      });
    }

    this.syncing = true;
    try {
      items.forEach((item, index) => {
        const isSelected = selected.has(index);
        this.knownSelected.set(item, isSelected);
        if (item.mode !== mode) item.mode = mode;
        if (item.selected !== isSelected) item.selected = isSelected;
        setAttribute(item, 'aria-disabled', this.isSkipped(index) ? 'true' : null);
        const tabindex = this.isSkipped(index) ? null : index === this.tabStopIndex ? '0' : '-1';
        setAttribute(item, 'tabindex', tabindex);
      });
    } finally {
      this.syncing = false;
    }
  }

  private syncFormState(): void {
    if (this.multiple && this.required) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-segmented-control:required-multiple',
        '[au-segmented-control] `required` is ignored in multiple mode: there is no "at least one" constraint for a set of toggles. Use `invalid` and `error` to report a missing choice.',
      );
    }

    const errorText = this.errorText;
    const formValue = this.isDisabled
      ? null
      : segmentedFormValue({
          multiple: this.multiple,
          name: this.name,
          selected: this.enabledSelectedValues(),
        });
    const anchor = this.items[this.tabStopIndex];
    const { nativeInvalid } = this.formControl.sync({
      value: formValue,
      // A FormData value is also its own restore state; it is passed only with a real value.
      ...(formValue !== null && typeof formValue !== 'string' && { state: formValue }),
      disabled: this.isDisabled,
      barred: false,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      computed: {
        flags: this.multiple ? {} : requiredSelectionFlags(this.required, formValue !== null),
        ...(anchor && { anchor }),
      },
    });
    if (nativeInvalid !== undefined) this.nativeInvalid = nativeInvalid;
  }

  /** Selects an item for the user (single mode): sets the value, then dispatches `input` and `change`. */
  private selectByUser(index: number): void {
    const item = this.items[index];
    if (!item || this.isSkipped(index)) return;
    this.hasInteracted = true;
    if (item.value === this.value) {
      this.refresh();
      return;
    }
    this.value = item.value;
    dispatchHostInput(this.host);
    dispatchHostChange(this.host);
  }

  /** Toggles an item for the user (multiple mode): replaces `values`, then dispatches `input` and `change`. */
  private toggleByUser(index: number): void {
    const item = this.items[index];
    if (!item || this.isSkipped(index)) return;
    this.hasInteracted = true;
    this.values = this.values.includes(item.value)
      ? this.values.filter((value) => value !== item.value)
      : this.withValue(this.values, item.value);
    dispatchHostInput(this.host);
    dispatchHostChange(this.host);
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const radioMode = !this.multiple;
    const groupAttributes = omitUndefinedAttributes({
      'aria-labelledby': labelText ? this.labelId : undefined,
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-describedby': this.descriptionIds,
      // `aria-required` is only allowed on a radiogroup, not on `role="group"`.
      'aria-required': radioMode && this.required ? 'true' : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-disabled': this.isDisabled ? 'true' : undefined,
    });
    const orientation = this.safeOrientation;
    const size = this.safeSize;

    return (
      <Host
        class={{
          'segmented-control-host--disabled': this.isDisabled,
          'segmented-control-host--invalid': this.isInvalid,
        }}
      >
        <div
          part="base"
          class={{
            'segmented-control': true,
            'segmented-control--horizontal':
              orientation === SEGMENTED_CONTROL_ORIENTATION.horizontal,
            'segmented-control--vertical': orientation === SEGMENTED_CONTROL_ORIENTATION.vertical,
            'segmented-control--size-small': size === SEGMENTED_CONTROL_SIZE.small,
            'segmented-control--size-medium': size === SEGMENTED_CONTROL_SIZE.medium,
            'segmented-control--size-large': size === SEGMENTED_CONTROL_SIZE.large,
            'segmented-control--multiple': this.multiple,
            'segmented-control--disabled': this.isDisabled,
            'segmented-control--invalid': this.isInvalid,
          }}
        >
          {labelText ? (
            <span class="segmented-control__label" part="label" id={this.labelId}>
              {labelText}
              {radioMode && this.required ? (
                <span class="segmented-control__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </span>
          ) : null}
          <div
            class="segmented-control__items"
            part="group"
            role={radioMode ? 'radiogroup' : 'group'}
            {...groupAttributes}
          >
            <slot
              ref={(element) => {
                this.slotElement = element;
              }}
              onSlotchange={this.handleSlotChange}
            ></slot>
          </div>
          {hintText ? (
            <p class="segmented-control__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="segmented-control__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}

/** Sets an attribute, or removes it when `value` is null, touching the DOM only on change. */
function setAttribute(element: Element, name: string, value: string | null): void {
  if (element.getAttribute(name) === value) return;
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}
