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
import { SELECT_SIZES, isSelectSize } from './au-select.constants';
import type { SelectSize } from './au-select.constants';
import { flattenSelectOptions, readSelectOptions } from './internal/read-select-options';
import type { SelectOptionNode } from './internal/read-select-options';
import {
  FormControlController,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  joinIdRefs,
  omitUndefinedAttributes,
  restoredText,
} from '../../../shared/form-control';

/** Light-DOM changes that can alter the rendered options. Host attributes are excluded separately. */
const OPTION_ATTRIBUTES = ['value', 'label', 'disabled', 'selected'];

@Component({
  tag: 'au-select',
  styleUrl: 'au-select.scss',
  shadow: true,
  formAssociated: true,
})
export class AuSelect {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Visible label associated with the native select inside this component's Shadow DOM. */
  @Prop() label?: string;

  /** Current value. Normalized to the value of one of the options, else `''`. */
  @Prop({ mutable: true }) value = '';

  /** Control density (not the native `size` attribute). Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: SelectSize = SELECT_SIZES.medium;

  /** Marks the field as required and participates in native constraint validation. */
  @Prop({ reflect: true }) required = false;

  /** Disables the control and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Exposes an invalid state even when the native select has no constraint violation. */
  @Prop({ reflect: true }) invalid = false;

  /** Supporting text displayed below the control. */
  @Prop() hint?: string;

  /** Error text displayed below the control and exposed to assistive technology. */
  @Prop() error?: string;

  /**
   * Fallback message for the custom invalid state, exposed through constraint validation only.
   * It is not rendered; use `error` for visible text. Use it to localize the default message.
   */
  @Prop({ attribute: 'invalid-message' }) invalidMessage?: string;

  /** Native autocomplete token or token list. */
  @Prop({ attribute: 'autocomplete' }) autocomplete?: string;

  /** Accessible name used when no visible label is provided. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  @State() private options: SelectOptionNode[] = [];
  @State() private formDisabled = false;
  @State() private focused = false;
  @State() private nativeInvalid = false;
  @State() private hasInteracted = false;

  private readonly selectId = createControlId('select');
  private readonly hintId = controlDescriptionIds(this.selectId).hint;
  private readonly errorId = controlDescriptionIds(this.selectId).error;
  private readonly formControl = new FormControlController(() => this.internals);
  private initialValue = '';
  private initialValueCaptured = false;
  private hasLoaded = false;
  private selectElement: HTMLSelectElement | undefined;
  private optionObserver: MutationObserver | undefined;

  connectedCallback(): void {
    this.observeOptions();
    // Options may have changed while the host was detached.
    if (this.hasLoaded) this.refreshOptions();
  }

  disconnectedCallback(): void {
    this.optionObserver?.disconnect();
    this.optionObserver = undefined;
  }

  componentWillLoad(): void {
    this.refreshOptions();
  }

  componentDidLoad(): void {
    this.hasLoaded = true;
  }

  componentDidRender(): void {
    this.applyValueToSelect();
    this.syncFormState();
  }

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncFormState();
  }

  /** Restores the initial value when the containing form is reset. */
  formResetCallback(): void {
    this.hasInteracted = false;
    this.focused = false;
    this.value = this.initialValue;
    this.applyValueToSelect();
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
    this.applyValueToSelect();
    this.syncFormState();
  }

  /** Focuses the native select without exposing its Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.selectElement?.focus(options);
  }

  private get safeSize(): SelectSize {
    return isSelectSize(this.size) ? this.size : SELECT_SIZES.medium;
  }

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

  /** Reads the light-DOM options and reconciles `value` with them. */
  private refreshOptions(): void {
    this.options = readSelectOptions(this.host);
    this.reconcileValue();
  }

  /**
   * Computed from the descriptors, never read back from the native select: the value is kept when
   * any option (disabled or not) has it, else it becomes `''`. While no option is known the value
   * is left alone, so a `value` set before the options arrive is not lost.
   */
  private normalizedValue(value: string): string {
    const known = flattenSelectOptions(this.options);
    if (known.length === 0) return value;
    return known.some((option) => option.value === value) ? value : '';
  }

  private reconcileValue(): void {
    const known = flattenSelectOptions(this.options);
    if (known.length === 0) return;

    if (!this.initialValueCaptured) {
      // The reset target is captured once, when the options are first known.
      this.initialValueCaptured = true;
      const explicit = this.host.hasAttribute('value') || this.value !== '';
      const fallback =
        known.find((option) => option.defaultSelected) ?? known.find((option) => !option.disabled);
      this.value = explicit ? this.normalizedValue(this.value) : (fallback?.value ?? '');
      this.initialValue = this.value;
      return;
    }

    this.value = this.normalizedValue(this.value);
  }

  /** The submitted value: the selected option's value, or nothing when no option is selected. */
  private get formValue(): string | null {
    return flattenSelectOptions(this.options).some((option) => option.value === this.value)
      ? this.value
      : null;
  }

  private observeOptions(): void {
    this.optionObserver?.disconnect();
    this.optionObserver = new MutationObserver((records) => {
      // Reflected props and Stencil's own host classes mutate host attributes: not options.
      const optionsChanged = records.some(
        (record) => record.type !== 'attributes' || record.target !== this.host,
      );
      if (optionsChanged) this.refreshOptions();
    });
    this.optionObserver.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: OPTION_ATTRIBUTES,
    });
  }

  /** Re-applies the value to the native select, which Stencil's option diffing can disturb. */
  private applyValueToSelect(): void {
    const select = this.selectElement;
    if (select && select.value !== this.value) select.value = this.value;
  }

  @Watch('value')
  private handleValueChange(): void {
    const normalized = this.normalizedValue(this.value);
    if (normalized !== this.value) {
      // Assigning re-enters this watcher with a value that is already normalized.
      this.value = normalized;
      return;
    }
    this.applyValueToSelect();
    this.syncFormState();
  }

  @Listen('invalid')
  private handleInvalidEvent(): void {
    this.hasInteracted = true;
  }

  private handleInput = (event: Event): void => {
    const select = event.currentTarget as HTMLSelectElement;
    this.hasInteracted = true;
    this.value = select.value;
    this.syncFormState(select);
  };

  private handleChange = (event: Event): void => {
    const select = event.currentTarget as HTMLSelectElement;
    this.value = select.value;
    this.syncFormState(select);
    dispatchHostChange(this.host);
  };

  private handleFocus = (): void => {
    this.focused = true;
    this.hasInteracted = true;
  };

  private handleBlur = (): void => {
    this.focused = false;
    this.hasInteracted = true;
    this.syncFormState();
  };

  private syncFormState(select = this.selectElement): void {
    const errorText = this.errorText;
    const { nativeInvalid } = this.formControl.sync({
      value: this.formValue,
      disabled: this.isDisabled,
      barred: false,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      ...(select && { target: select }),
    });
    if (nativeInvalid !== undefined) this.nativeInvalid = nativeInvalid;
  }

  private renderOption(node: SelectOptionNode, index: number) {
    if (node.kind === 'optgroup') {
      return (
        <optgroup key={`group-${index}`} label={node.label} disabled={node.disabled}>
          {node.options.map((option, optionIndex) => this.renderOption(option, optionIndex))}
        </optgroup>
      );
    }
    return (
      <option key={`option-${index}`} value={node.value} disabled={node.disabled}>
        {node.label}
      </option>
    );
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const selectDisabled = this.isDisabled;
    const nativeSelectAttributes = omitUndefinedAttributes({
      autoComplete: this.autocomplete,
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
    });

    return (
      <Host
        class={{
          'select-host--disabled': selectDisabled,
          'select-host--invalid': this.isInvalid,
        }}
      >
        <div
          class={{
            select: true,
            [`select--${this.safeSize}`]: true,
            'select--disabled': selectDisabled,
            'select--focused': this.focused,
            'select--invalid': this.isInvalid,
          }}
        >
          {labelText ? (
            <label class="select__label" part="label" htmlFor={this.selectId}>
              <span>{labelText}</span>
              {this.required ? (
                <span class="select__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </label>
          ) : null}

          <div class="select__field">
            <select
              ref={(element) => {
                this.selectElement = element;
              }}
              id={this.selectId}
              class="select__control"
              part="control"
              required={this.required}
              disabled={selectDisabled}
              {...nativeSelectAttributes}
              onInput={this.handleInput}
              onChange={this.handleChange}
              onFocus={this.handleFocus}
              onBlur={this.handleBlur}
            >
              {this.options.map((node, index) => this.renderOption(node, index))}
            </select>
            <span class="select__chevron" part="chevron" aria-hidden="true"></span>
          </div>

          {hintText ? (
            <p class="select__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="select__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
