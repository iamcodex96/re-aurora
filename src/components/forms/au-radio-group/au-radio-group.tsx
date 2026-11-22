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
  RADIO_GROUP_ORIENTATIONS,
  isRadioGroupOrientation,
  type RadioGroupOrientation,
} from './au-radio-group.constants';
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

const ITEM_TAG = 'au-radio';

/** The part of an `au-radio` the group reads and writes. */
type RadioItem = HTMLElement & { value: string; checked: boolean; disabled: boolean };

@Component({
  tag: 'au-radio-group',
  styleUrl: 'au-radio-group.scss',
  shadow: true,
  formAssociated: true,
})
export class AuRadioGroup {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Value of the selected radio. Unset means no selection. Updated when the user selects a radio. */
  @Prop({ mutable: true }) value: string | undefined = undefined;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Visible group label, referenced by the radiogroup through `aria-labelledby`. */
  @Prop() label?: string;

  /** Layout only; the arrow keys always behave as native radios. Unsupported values fall back to `vertical`. */
  @Prop({ reflect: true }) orientation: RadioGroupOrientation = RADIO_GROUP_ORIENTATIONS.vertical;

  /** Makes a group without a selection invalid through constraint validation. */
  @Prop({ reflect: true }) required = false;

  /** Disables every radio and excludes the group from form submission. */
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

  private readonly groupId = createControlId('radio-group');
  private readonly labelId = `${this.groupId}-label`;
  private readonly hintId = controlDescriptionIds(this.groupId).hint;
  private readonly errorId = controlDescriptionIds(this.groupId).error;
  private readonly formControl = new FormControlController(() => this.internals);

  private slotElement: HTMLSlotElement | undefined;
  private items: RadioItem[] = [];
  private tabStopIndex = -1;
  /** The `checked` value the group last wrote to each item, to tell a consumer write from a value change. */
  private readonly knownChecked = new WeakMap<RadioItem, boolean>();
  /** True while the group writes item state; `au-item-update` is ignored meanwhile. */
  private syncing = false;
  private initialized = false;
  private initialValue: string | undefined;
  private pendingRestore: string | undefined;

  componentWillLoad(): void {
    this.initialValue = this.value;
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

  /** Returns the group to the value it had when it first discovered its radios. */
  formResetCallback(): void {
    this.hasInteracted = false;
    this.value = this.initialValue;
    this.refresh();
  }

  /** Restores the value supplied by browser form-state restoration. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    const restored = restoredText(state);
    if (restored === undefined) return;
    this.hasInteracted = false;
    // Before the first discovery the reset target is not known yet; apply it afterwards.
    if (!this.initialized) {
      this.pendingRestore = restored;
      return;
    }
    this.value = restored;
    this.refresh();
  }

  /** Focuses the tab-stop radio (the checked one, else the first enabled one). */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.items[this.tabStopIndex]?.focus(options);
  }

  @Watch('value')
  protected handleValueChange(): void {
    this.refresh();
  }

  @Listen('invalid')
  protected handleInvalidEvent(): void {
    this.hasInteracted = true;
  }

  @Listen(ITEM_UPDATE_EVENT)
  protected handleItemUpdate(event: Event): void {
    if (this.syncing) return;
    const item = event.target as RadioItem;
    const index = this.items.indexOf(item);
    if (index === -1) return;

    // A changed `checked` is a consumer write; a changed `value` or `disabled` only needs a re-sync.
    if (item.checked !== (this.knownChecked.get(item) ?? false)) {
      if (item.checked) {
        if (!this.isSkipped(index)) this.value = item.value;
      } else if (index === this.checkedIndex()) {
        this.value = undefined;
      }
    }
    this.refresh();
  }

  @Listen('keydown')
  protected handleKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = this.items.indexOf(event.target as RadioItem);
    if (index === -1 || this.isSkipped(index)) return;

    if (event.key === ' ') {
      // Always stop the page from scrolling; Space on a checked radio does nothing else.
      event.preventDefault();
      this.selectByUser(index);
      return;
    }

    const target = rovingTargetIndex({
      key: event.key,
      current: index,
      count: this.items.length,
      orientation: 'both',
      rtl: getComputedStyle(this.host).direction === 'rtl',
      loop: true,
      homeEnd: false,
      isSkipped: (candidate) => this.isSkipped(candidate),
    });
    if (target === null) return;
    event.preventDefault();
    if (target === index) return;
    this.items[target]?.focus();
    this.selectByUser(target);
  }

  @Listen('click')
  protected handleClick(event: MouseEvent): void {
    const item = (event.target as Element).closest?.(ITEM_TAG) as RadioItem | null | undefined;
    const index = item ? this.items.indexOf(item) : -1;
    if (!item || index === -1 || this.isSkipped(index)) return;
    item.focus();
    this.selectByUser(index);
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

  private get safeOrientation(): RadioGroupOrientation {
    return isRadioGroupOrientation(this.orientation)
      ? this.orientation
      : RADIO_GROUP_ORIENTATIONS.vertical;
  }

  /** Skipped items are the disabled ones, or all of them when the group is disabled. */
  private isSkipped(index: number): boolean {
    return this.isDisabled || this.items[index]?.disabled === true;
  }

  /** The first item whose value equals the group value, or -1. */
  private checkedIndex(): number {
    const { value } = this;
    return value === undefined ? -1 : this.items.findIndex((item) => item.value === value);
  }

  /** The `value` of the first enabled item whose value equals the group value, else null. */
  private get formValue(): string | null {
    const { value } = this;
    if (this.isDisabled || value === undefined) return null;
    const match = this.items.find((item, index) => !this.isSkipped(index) && item.value === value);
    return match ? match.value : null;
  }

  /** Reads the assigned radios and, once, resolves the initial value and the reset target. */
  private discoverItems(): void {
    const assigned = this.slotElement?.assignedElements({ flatten: true }) ?? [];
    this.items = assigned.filter((element) => element.localName === ITEM_TAG) as RadioItem[];

    if (!this.initialized && this.items.length > 0) {
      this.initialized = true;
      if (this.value === undefined) {
        const preChecked = this.items.find((item) => item.checked || item.hasAttribute('checked'));
        if (preChecked) this.value = preChecked.value;
      }
      this.initialValue = this.value;
      if (this.pendingRestore !== undefined) {
        this.value = this.pendingRestore;
        this.pendingRestore = undefined;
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
    const checkedIndex = this.checkedIndex();
    this.tabStopIndex = this.isDisabled
      ? -1
      : initialTabStop({
          count: items.length,
          selected: checkedIndex,
          isSkipped: (index) => this.isSkipped(index),
        });

    this.syncing = true;
    try {
      items.forEach((item, index) => {
        const checked = index === checkedIndex;
        this.knownChecked.set(item, checked);
        if (item.checked !== checked) item.checked = checked;
        setAttribute(item, 'aria-disabled', this.isSkipped(index) ? 'true' : null);
        const tabindex = this.isSkipped(index) ? null : index === this.tabStopIndex ? '0' : '-1';
        setAttribute(item, 'tabindex', tabindex);
      });
    } finally {
      this.syncing = false;
    }
  }

  private syncFormState(): void {
    const errorText = this.errorText;
    const formValue = this.formValue;
    const anchor = this.items[this.tabStopIndex];
    const { nativeInvalid } = this.formControl.sync({
      value: formValue,
      disabled: this.isDisabled,
      barred: false,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      computed: {
        flags: requiredSelectionFlags(this.required, formValue !== null),
        ...(anchor && { anchor }),
      },
    });
    if (nativeInvalid !== undefined) this.nativeInvalid = nativeInvalid;
  }

  /** Selects an item for the user: sets the value, then dispatches `input` and `change`. */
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

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const groupAttributes = omitUndefinedAttributes({
      'aria-labelledby': labelText ? this.labelId : undefined,
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-describedby': this.descriptionIds,
      'aria-required': this.required ? 'true' : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-disabled': this.isDisabled ? 'true' : undefined,
    });

    return (
      <Host
        class={{
          'radio-group-host--disabled': this.isDisabled,
          'radio-group-host--invalid': this.isInvalid,
        }}
      >
        <div
          part="base"
          class={{
            'radio-group': true,
            'radio-group--vertical': this.safeOrientation === RADIO_GROUP_ORIENTATIONS.vertical,
            'radio-group--horizontal': this.safeOrientation === RADIO_GROUP_ORIENTATIONS.horizontal,
            'radio-group--disabled': this.isDisabled,
            'radio-group--invalid': this.isInvalid,
          }}
        >
          {labelText ? (
            <span class="radio-group__label" part="label" id={this.labelId}>
              {labelText}
              {this.required ? (
                <span class="radio-group__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </span>
          ) : null}
          <div class="radio-group__items" part="group" role="radiogroup" {...groupAttributes}>
            <slot
              ref={(element) => {
                this.slotElement = element;
              }}
              onSlotchange={this.handleSlotChange}
            ></slot>
          </div>
          {hintText ? (
            <p class="radio-group__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="radio-group__error" id={this.errorId} part="error" aria-live="polite">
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
