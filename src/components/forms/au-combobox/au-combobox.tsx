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
  COMBOBOX_FILTER,
  COMBOBOX_SIZE,
  isComboboxFilter,
  isComboboxSize,
} from './au-combobox.constants';
import type { ComboboxFilter, ComboboxSize } from './au-combobox.constants';
import type { ComboboxOption } from './au-combobox.types';
import { JsPositioner } from '../../../shared/anchored/js-positioning';
import { getPopoverSupport, type PopoverSupport } from '../../../shared/anchored/popover-support';
import {
  FormControlController,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  joinIdRefs,
  omitUndefinedAttributes,
  requiredSelectionFlags,
  restoredText,
  syncSpellcheckAttribute,
} from '../../../shared/form-control';
import { announce } from '../../../shared/live-announcer';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { filterOptions, loadingText, normalizeOptions, resultsText } from '../internal/combobox';

type PopupHost = HTMLElement & {
  showPopover(options?: { source?: Element }): void;
  hidePopover(): void;
};

@Component({
  tag: 'au-combobox',
  styleUrl: 'au-combobox.scss',
  shadow: true,
  formAssociated: true,
})
export class AuCombobox {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Visible label, a native `<label for>` in this component's Shadow DOM. */
  @Prop() label?: string;

  /** Placeholder of the input. */
  @Prop() placeholder?: string;

  /** The `value` of the selected option. `''` means no selection. It is never normalized against `options`. */
  @Prop({ mutable: true }) value = '';

  /** The text in the input. */
  @Prop({ mutable: true }) query = '';

  /** JS only. The options to list. Set a new array to re-render (a mutated array is not observed). */
  @Prop() options: ComboboxOption[] = [];

  /** How `query` filters the options. An invalid value falls back to `contains`. */
  @Prop({ reflect: true }) filter: ComboboxFilter = COMBOBOX_FILTER.contains;

  /** Whether the popup is open. Setting it opens or closes the popup and dispatches nothing. */
  @Prop({ reflect: true, mutable: true }) open = false;

  /** Marks the listbox busy and shows the loading text. */
  @Prop({ reflect: true }) loading = false;

  /** A selection is required: an empty value is a constraint violation. */
  @Prop({ reflect: true }) required = false;

  /** Disables the control and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** The input cannot be edited and the popup never opens. */
  @Prop({ reflect: true }) readonly = false;

  /** Exposes an invalid state even when the selection is valid. */
  @Prop({ reflect: true }) invalid = false;

  /** Supporting text displayed below the control. */
  @Prop() hint?: string;

  /** Error text displayed below the control and exposed to assistive technology. */
  @Prop() error?: string;

  /**
   * Fallback message for the custom invalid state, exposed through constraint validation only.
   * It is not rendered; use `error` for visible text.
   */
  @Prop({ attribute: 'invalid-message' }) invalidMessage?: string;

  /** Accessible name used when no visible label is provided. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  /** Announced count for several results. `{count}` is replaced by the localized number. */
  @Prop({ attribute: 'results-label' }) resultsLabel?: string;

  /** Announced count for exactly one result. */
  @Prop({ attribute: 'one-result-label' }) oneResultLabel?: string;

  /** Shown and announced when no option matches. */
  @Prop({ attribute: 'no-results-label' }) noResultsLabel?: string;

  /** Shown and announced while `loading` is true. */
  @Prop({ attribute: 'loading-label' }) loadingLabel?: string;

  /** Control density. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: ComboboxSize = COMBOBOX_SIZE.medium;

  @State() private items: ComboboxOption[] = [];
  /** The `value` of the active option. `undefined` means the first enabled one. */
  @State() private activeValue: string | undefined;
  @State() private formDisabled = false;
  @State() private focused = false;
  @State() private nativeInvalid = false;
  @State() private hasInteracted = false;
  /** CX-D3: the user edited the text since the last commit, revert or programmatic write of `query`. */
  @State() private queryEdited = false;

  private readonly baseId = createControlId('combobox');
  private readonly inputId = this.baseId;
  private readonly labelId = `${this.baseId}-label`;
  private readonly listboxId = `${this.baseId}-listbox`;
  private readonly hintId = controlDescriptionIds(this.baseId).hint;
  private readonly errorId = controlDescriptionIds(this.baseId).error;
  private readonly formControl = new FormControlController(() => this.internals);
  private support: PopoverSupport = { popover: false, hint: false, anchor: false };
  private initialValue = '';
  private inputElement: HTMLInputElement | undefined;
  private fieldElement: HTMLElement | undefined;
  private popupElement: HTMLElement | undefined;
  private nativeOpen = false;
  private positioner: JsPositioner | undefined;
  private documentListening = false;
  /** The count (or `'loading'`) announced since the popup opened. */
  private announced: number | 'loading' | undefined;
  /** An ArrowUp open chose the active option, so the `open` watcher must not reset it. */
  private keepActive = false;
  /** The label of the last committed value, for a value whose option is not loaded. */
  private rememberedValue: string | undefined;
  private rememberedLabel = '';
  private textAtFocus = '';
  /** True only while `handleInput` writes `query`, so the `query` watcher can tell a user edit apart. */
  private writingFromInput = false;
  private lastActive: string | undefined;
  private loaded = false;

  connectedCallback(): void {
    if (this.loaded) {
      // A reconnected host lost its top-layer state with the removal.
      this.nativeOpen = false;
      this.syncPopup();
    }
  }

  disconnectedCallback(): void {
    this.removeDocumentListener();
    this.positioner?.stop();
    this.nativeOpen = false;
  }

  componentWillLoad(): void {
    this.support = getPopoverSupport(this.host.ownerDocument);
    if (!this.support.popover) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-combobox:popover',
        '[au-combobox] The Popover API is not available in this browser. The options list renders in normal flow under the field.',
      );
    }
    this.refreshItems();
    this.initialValue = this.value;
    this.syncQueryFromValue();
    if (this.open && !this.canOpen) this.open = false;
  }

  componentDidLoad(): void {
    this.loaded = true;
  }

  componentDidRender(): void {
    this.syncInputValue();
    this.syncFormState();
    this.syncPopup();
    this.syncDocumentListener();
    this.announceState();
    this.revealActive();
  }

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    if (disabled) this.open = false;
    this.syncFormState();
  }

  /** Restores the initial value (and its label) when the containing form is reset. */
  formResetCallback(): void {
    this.hasInteracted = false;
    this.focused = false;
    this.value = this.initialValue;
    this.queryEdited = false;
    this.query = this.labelFor(this.value) ?? '';
    this.open = false;
    this.syncFormState();
  }

  /** Restores a value supplied by browser form-state restoration or autofill. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    const restored = restoredText(state);
    if (restored === undefined) return;
    this.hasInteracted = false;
    this.value = restored;
    this.syncQueryFromValue();
    this.syncFormState();
  }

  /** Focuses the input without exposing the Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.inputElement?.focus(options);
  }

  @Watch('options')
  private optionsChanged(): void {
    this.refreshItems();
    this.activeValue = undefined;
    this.syncQueryFromValue();
  }

  @Watch('value')
  private valueChanged(): void {
    this.syncQueryFromValue();
  }

  @Watch('query')
  @Watch('filter')
  private resultsChanged(): void {
    if (!this.writingFromInput) this.queryEdited = false;
    this.activeValue = undefined;
  }

  @Watch('open')
  private openChanged(open: boolean): void {
    if (open && !this.canOpen) {
      this.open = false;
      return;
    }
    if (!open) return;
    if (this.keepActive) {
      this.keepActive = false;
      return;
    }
    this.activeValue = this.value !== '' ? this.value : undefined;
  }

  @Listen('invalid')
  private handleInvalidEvent(): void {
    this.hasInteracted = true;
  }

  private get safeFilter(): ComboboxFilter {
    return isComboboxFilter(this.filter) ? this.filter : COMBOBOX_FILTER.contains;
  }

  private get safeSize(): ComboboxSize {
    return isComboboxSize(this.size) ? this.size : COMBOBOX_SIZE.medium;
  }

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get canOpen(): boolean {
    return !this.isDisabled && !this.readonly;
  }

  private get isOpen(): boolean {
    return this.open && this.canOpen;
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

  private get locale(): string | undefined {
    const doc = this.host.ownerDocument;
    const lang =
      this.host.closest('[lang]')?.getAttribute('lang') ?? doc.documentElement.getAttribute('lang');
    return lang?.trim() || undefined;
  }

  private get resultLabels() {
    return {
      results: this.resultsLabel,
      oneResult: this.oneResultLabel,
      noResults: this.noResultsLabel,
      loading: this.loadingLabel,
    };
  }

  /** The rendered options: the filter applied to the valid options. */
  private get visibleOptions(): ComboboxOption[] {
    return filterOptions(this.items, this.filterText, this.safeFilter, this.locale);
  }

  /**
   * CX-D3: the text the filter uses. While `query` is the selected option's label and the user has
   * not edited it, it is empty, so the popup lists every option (the selected one is active).
   */
  private get filterText(): string {
    if (this.queryEdited || this.value === '') return this.query;
    return this.query === this.labelFor(this.value) ? '' : this.query;
  }

  /** The active option of `visible`: the remembered one when it is still enabled, else the first enabled. */
  private activeOf(visible: readonly ComboboxOption[]): ComboboxOption | undefined {
    const enabled = visible.filter((option) => !option.disabled);
    return enabled.find((option) => option.value === this.activeValue) ?? enabled[0];
  }

  private optionId(index: number): string {
    return `${this.baseId}-option-${index}`;
  }

  private refreshItems(): void {
    const { options, dropped } = normalizeOptions(this.options);
    this.items = options;
    if (dropped > 0) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-combobox:option',
        `[au-combobox] ${dropped} entr${dropped === 1 ? 'y' : 'ies'} of "options" ${dropped === 1 ? 'was' : 'were'} ignored: each option needs a string "value" and a non-blank "label".`,
      );
    }
  }

  private labelFor(value: string): string | undefined {
    if (value === '') return undefined;
    const option = this.items.find((candidate) => candidate.value === value);
    if (option) return option.label;
    return this.rememberedValue === value ? this.rememberedLabel : undefined;
  }

  /** CX-D4: while the input is not focused, the text follows the selected option's label. */
  private syncQueryFromValue(): void {
    if (this.focused) return;
    const label = this.labelFor(this.value);
    if (label !== undefined && this.query !== label) this.query = label;
  }

  private openPopup(): void {
    if (!this.canOpen) return;
    this.open = true;
  }

  private closePopup(): void {
    if (this.open) this.open = false;
  }

  private commit(option: ComboboxOption): void {
    const changed = this.value !== option.value;
    this.rememberedValue = option.value;
    this.rememberedLabel = option.label;
    this.hasInteracted = true;
    this.value = option.value;
    this.queryEdited = false;
    this.query = option.label;
    this.closePopup();
    this.syncFormState();
    if (changed) dispatchHostChange(this.host);
  }

  private clearSelection(): void {
    this.queryEdited = false;
    this.query = '';
    if (this.value === '') return;
    this.value = '';
    this.syncFormState();
    dispatchHostChange(this.host);
  }

  /** CX-D5: an emptied input clears the value; any other text reverts to the selected label. */
  private settleText(): void {
    this.queryEdited = false;
    if (this.query.trim() === '') {
      this.clearSelection();
      return;
    }
    const label = this.labelFor(this.value);
    this.query = label ?? (this.value === '' ? '' : this.textAtFocus);
  }

  private moveActive(direction: 1 | -1): void {
    const enabled = this.visibleOptions.filter((option) => !option.disabled);
    if (enabled.length === 0) return;
    const current = enabled.findIndex(
      (option) => option.value === this.activeOf(this.visibleOptions)?.value,
    );
    const next =
      current === -1
        ? direction === 1
          ? 0
          : enabled.length - 1
        : (current + direction + enabled.length) % enabled.length;
    this.activeValue = enabled[next]?.value;
  }

  private handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    this.hasInteracted = true;
    this.writingFromInput = true;
    this.query = input.value;
    this.writingFromInput = false;
    this.queryEdited = true;
    this.openPopup();
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Tab') {
      this.closePopup();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;

    switch (event.key) {
      case 'ArrowDown': {
        if (!this.canOpen) return;
        event.preventDefault();
        if (!this.isOpen) this.openPopup();
        else if (!event.altKey) this.moveActive(1);
        return;
      }
      case 'ArrowUp': {
        if (!this.canOpen) return;
        event.preventDefault();
        if (event.altKey) {
          this.closePopup();
        } else if (!this.isOpen) {
          const enabled = this.visibleOptions.filter((option) => !option.disabled);
          this.activeValue = enabled.at(-1)?.value;
          this.keepActive = true;
          this.openPopup();
        } else {
          this.moveActive(-1);
        }
        return;
      }
      case 'Enter': {
        // An input the user emptied clears the selection, even while the popup lists every option.
        if (this.query.trim() === '' && this.value !== '') {
          if (this.isOpen) event.preventDefault();
          this.closePopup();
          this.clearSelection();
          return;
        }
        if (this.isOpen) {
          event.preventDefault();
          const active = this.activeOf(this.visibleOptions);
          if (active) this.commit(active);
          else this.closePopup();
        }
        return;
      }
      case 'Escape': {
        if (!this.isOpen) return;
        // Prevented so that an enclosing modal dialog keeps its own Escape for the next press.
        event.preventDefault();
        this.closePopup();
        return;
      }
      default:
    }
  };

  private handleFieldClick = (event: Event): void => {
    if (!this.canOpen) return;
    if (event.target !== this.inputElement) this.inputElement?.focus();
    this.openPopup();
  };

  private handleFocus = (): void => {
    this.focused = true;
    this.textAtFocus = this.query;
  };

  private handleBlur = (): void => {
    this.focused = false;
    this.hasInteracted = true;
    this.closePopup();
    this.settleText();
    this.syncFormState();
  };

  private handlePopupPointerDown = (event: Event): void => {
    // Keep the focus in the input, so a click on an option or the scrollbar does not blur it.
    event.preventDefault();
  };

  private handleDocumentPointerDown = (event: Event): void => {
    if (event.composedPath().includes(this.host)) return;
    this.closePopup();
  };

  private syncDocumentListener(): void {
    const doc = this.host.ownerDocument;
    if (this.isOpen && !this.documentListening) {
      doc.addEventListener('pointerdown', this.handleDocumentPointerDown, true);
      this.documentListening = true;
    } else if (!this.isOpen) {
      this.removeDocumentListener();
    }
  }

  private removeDocumentListener(): void {
    if (!this.documentListening) return;
    this.host.ownerDocument.removeEventListener(
      'pointerdown',
      this.handleDocumentPointerDown,
      true,
    );
    this.documentListening = false;
  }

  /**
   * The input text is `query`, but the vdom only writes it when its last rendered value differs. A
   * fast keystroke followed by a blur can change `query` back before a render ran, which would leave
   * the typed text on screen, so the native value is reconciled after every render.
   */
  private syncInputValue(): void {
    const input = this.inputElement;
    if (input && input.value !== this.query) input.value = this.query;
  }

  /** CX-D10: show and hide the manual popover, anchored to the field, with the script fallback. */
  private syncPopup(): void {
    const popup = this.popupElement;
    if (!popup || !this.support.popover) return;
    const shouldShow = this.isOpen && this.host.isConnected;
    if (shouldShow && !this.nativeOpen) {
      try {
        (popup as PopupHost).showPopover(this.fieldElement ? { source: this.fieldElement } : {});
      } catch {
        return;
      }
      this.nativeOpen = true;
      this.startPositioning();
    } else if (!shouldShow && this.nativeOpen) {
      this.nativeOpen = false;
      this.positioner?.stop();
      try {
        (popup as PopupHost).hidePopover();
      } catch {
        // Already closed by the platform.
      }
    }
  }

  private startPositioning(): void {
    const popup = this.popupElement;
    const field = this.fieldElement;
    if (!popup || !field || this.support.anchor) return;
    popup.style.setProperty('--_au-min-size', `${field.getBoundingClientRect().width}px`);
    this.positioner ??= new JsPositioner(popup, {
      placement: () => 'bottom-start',
      offsetProperty: '--aurora-combobox-popup-offset',
      defaultOffset: '0.25rem',
    });
    this.positioner.start(field);
  }

  /** CX-D11: polite counts while open, the loading text while loading, nothing while closed. */
  private announceState(): void {
    if (!this.isOpen) {
      this.announced = undefined;
      return;
    }
    const key = `au-combobox:${this.baseId}`;
    const doc = this.host.ownerDocument;
    if (this.loading) {
      if (this.announced === 'loading') return;
      this.announced = 'loading';
      announce(loadingText(this.resultLabels), { politeness: 'polite', key }, doc);
      return;
    }
    const count = this.visibleOptions.length;
    if (this.announced === count) return;
    this.announced = count;
    announce(
      resultsText({ count, labels: this.resultLabels, locale: this.locale }),
      { politeness: 'polite', key },
      doc,
    );
  }

  /** CX-D7: the active option stays in view. */
  private revealActive(): void {
    const active = this.activeOf(this.visibleOptions)?.value;
    if (!this.isOpen) {
      this.lastActive = undefined;
      return;
    }
    if (active === this.lastActive) return;
    this.lastActive = active;
    const id = this.inputElement?.getAttribute('aria-activedescendant');
    const element = id ? this.host.shadowRoot?.getElementById(id) : null;
    if (element && typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ block: 'nearest' });
    }
  }

  private syncFormState(): void {
    const errorText = this.errorText;
    const hasValue = this.value !== '';
    const { nativeInvalid } = this.formControl.sync({
      value: hasValue ? this.value : null,
      disabled: this.isDisabled,
      barred: this.readonly,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      computed: {
        flags: requiredSelectionFlags(this.required, hasValue),
        ...(this.inputElement && { anchor: this.inputElement }),
      },
    });
    if (nativeInvalid !== undefined) this.nativeInvalid = nativeInvalid;
  }

  private renderOption(option: ComboboxOption, index: number, active: ComboboxOption | undefined) {
    const isActive = active?.value === option.value;
    const isSelected = this.value !== '' && option.value === this.value;
    const parts = ['option', isActive && 'active', isSelected && 'selected']
      .filter(Boolean)
      .join(' ');
    return (
      <div
        key={option.value}
        id={this.optionId(index)}
        class={{
          combobox__option: true,
          'combobox__option--active': isActive,
          'combobox__option--selected': isSelected,
          'combobox__option--disabled': Boolean(option.disabled),
        }}
        part={parts}
        role="option"
        aria-selected={isSelected ? 'true' : 'false'}
        aria-disabled={option.disabled ? 'true' : undefined}
        data-active={isActive ? '' : undefined}
        onClick={() => {
          if (!option.disabled) this.commit(option);
        }}
      >
        <span class="combobox__option-label" part="option-label">
          {option.label}
        </span>
        {option.description ? (
          <span class="combobox__option-description" part="option-description">
            {option.description}
          </span>
        ) : null}
      </div>
    );
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const disabled = this.isDisabled;
    const isOpen = this.isOpen;
    const visible = this.visibleOptions;
    const active = isOpen ? this.activeOf(visible) : undefined;
    const activeIndex = active ? visible.findIndex((option) => option.value === active.value) : -1;
    const ariaName = !labelText ? this.ariaLabel?.trim() || undefined : undefined;
    const statusText = this.loading
      ? loadingText(this.resultLabels)
      : visible.length === 0
        ? resultsText({ count: 0, labels: this.resultLabels, locale: this.locale })
        : '';
    const inputAttributes = omitUndefinedAttributes({
      'aria-label': ariaName,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
      'aria-required': this.required ? 'true' : undefined,
      'aria-activedescendant': activeIndex >= 0 ? this.optionId(activeIndex) : undefined,
      placeholder: this.placeholder,
    });

    return (
      <Host
        class={{
          'combobox-host--disabled': disabled,
          'combobox-host--invalid': this.isInvalid,
        }}
      >
        <div
          class={{
            combobox: true,
            [`combobox--${this.safeSize}`]: true,
            'combobox--disabled': disabled,
            'combobox--focused': this.focused,
            'combobox--invalid': this.isInvalid,
            'combobox--open': isOpen,
          }}
        >
          {labelText ? (
            <label class="combobox__label" part="label" id={this.labelId} htmlFor={this.inputId}>
              <span>{labelText}</span>
              {this.required ? (
                <span class="combobox__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </label>
          ) : null}

          <div
            class="combobox__field"
            part="field"
            ref={(element) => {
              this.fieldElement = element;
            }}
            onClick={this.handleFieldClick}
          >
            <input
              ref={(element) => {
                this.inputElement = element;
                syncSpellcheckAttribute(element, false);
              }}
              id={this.inputId}
              class="combobox__input"
              part="input"
              type="text"
              role="combobox"
              aria-expanded={isOpen ? 'true' : 'false'}
              aria-controls={this.listboxId}
              aria-autocomplete="list"
              autocomplete="off"
              disabled={disabled}
              readOnly={this.readonly}
              value={this.query}
              {...inputAttributes}
              onInput={this.handleInput}
              onKeyDown={this.handleKeyDown}
              onFocus={this.handleFocus}
              onBlur={this.handleBlur}
            />
            <span class="combobox__chevron" part="chevron" aria-hidden="true"></span>
          </div>

          <div
            class="combobox__popup"
            part="popup"
            popover="manual"
            hidden={!this.support.popover && !isOpen}
            ref={(element) => {
              this.popupElement = element;
            }}
            onPointerDown={this.handlePopupPointerDown}
          >
            <div
              class="combobox__listbox"
              part="listbox"
              id={this.listboxId}
              role="listbox"
              aria-labelledby={labelText ? this.labelId : undefined}
              aria-label={ariaName}
              aria-busy={this.loading ? 'true' : undefined}
            >
              {visible.map((option, index) => this.renderOption(option, index, active))}
            </div>
            <div class="combobox__status" part="status">
              {statusText}
            </div>
          </div>

          {hintText ? (
            <p class="combobox__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="combobox__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
