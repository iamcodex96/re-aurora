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
  INPUT_SIZES,
  INPUT_TYPES,
  isInputMode,
  isInputSize,
  isInputType,
} from './au-input.constants';
import type { InputMode, InputSize, InputType } from './au-input.constants';

let inputSequence = 0;

function createInputId(): string {
  inputSequence += 1;
  return `aurora-input-${inputSequence}`;
}

type DefinedAttributes<T> = {
  [Key in keyof T]?: Exclude<T[Key], undefined>;
};

/**
 * Removes only `undefined` values from a native-attribute object before it is
 * spread into Stencil JSX. False, zero, empty strings, and null remain intact.
 */
function omitUndefinedAttributes<T extends Record<string, unknown>>(
  attributes: T,
): DefinedAttributes<T> {
  const defined: Partial<Record<keyof T, unknown>> = {};

  for (const key of Object.keys(attributes) as Array<keyof T>) {
    const value = attributes[key];
    if (value !== undefined) defined[key] = value;
  }

  return defined as DefinedAttributes<T>;
}

@Component({
  tag: 'au-input',
  styleUrl: 'au-input.scss',
  shadow: true,
  formAssociated: true,
})
export class AuInput {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Native input type. Unknown values fall back to `text`. */
  @Prop({ reflect: true }) type: InputType = INPUT_TYPES.text;

  /** Control density. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: InputSize = INPUT_SIZES.medium;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Visible label associated with the native input inside this component's Shadow DOM. */
  @Prop() label?: string;

  /** Current value. This property is mutable so native input edits remain observable to consumers. */
  @Prop({ mutable: true }) value = '';

  /** Initial value used when `value` is not supplied and when the owning form resets. */
  @Prop({ attribute: 'default-value' }) defaultValue?: string;

  /** Placeholder shown while the value is empty. */
  @Prop() placeholder?: string;

  /** Marks the field as required and participates in native constraint validation. */
  @Prop({ reflect: true }) required = false;

  /** Disables the control and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Prevents editing while keeping the value available to form submission. */
  @Prop({ attribute: 'readonly', reflect: true }) readOnly = false;

  /** Exposes an invalid state even when the native input has no constraint violation. */
  @Prop({ reflect: true }) invalid = false;

  /** Supporting text displayed below the control. */
  @Prop() hint?: string;

  /** Error text displayed below the control and exposed to assistive technology. */
  @Prop() error?: string;

  /** Native autocomplete token or token list. */
  @Prop({ attribute: 'autocomplete' }) autocomplete?: string;

  /** Native autocapitalize hint. */
  @Prop({ attribute: 'autocapitalize' }) autocapitalize?: string;

  /** Native virtual-keyboard hint. Unsupported values are omitted. */
  @Prop({ attribute: 'inputmode' }) inputMode?: InputMode;

  /** Enables or disables native spell checking. */
  @Prop() spellcheck?: boolean;

  /** Native minimum value for number/date-like input types. */
  @Prop() min?: number | string;

  /** Native maximum value for number/date-like input types. */
  @Prop() max?: number | string;

  /** Native step constraint for number/date-like input types. */
  @Prop() step?: number | string;

  /** Native minimum text length. */
  @Prop({ attribute: 'minlength' }) minLength?: number;

  /** Native maximum text length. */
  @Prop({ attribute: 'maxlength' }) maxLength?: number;

  /** Native regular-expression constraint. */
  @Prop() pattern?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Accessible name used when no visible label is provided. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  @State() private formDisabled = false;
  @State() private focused = false;
  @State() private nativeInvalid = false;
  @State() private hasInteracted = false;
  @State() private hasPrefix = false;
  @State() private hasSuffix = false;

  private readonly inputId = createInputId();
  private readonly hintId = `${this.inputId}-hint`;
  private readonly errorId = `${this.inputId}-error`;
  private initialValue = '';
  private inputElement: HTMLInputElement | undefined;

  componentWillLoad(): void {
    if (!this.host.hasAttribute('value') && !this.value && this.defaultValue !== undefined) {
      this.value = this.defaultValue;
    }
    this.initialValue = this.value;
  }

  componentDidLoad(): void {
    this.refreshSlotPresence();
  }

  componentDidRender(): void {
    this.syncSpellcheckAttribute();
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
    this.syncFormState();
  }

  /** Restores a value supplied by browser form-state restoration or autofill. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    if (typeof state !== 'string') return;
    this.hasInteracted = false;
    this.value = state;
    this.syncFormState();
  }

  /** Focuses the native input without exposing its Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.inputElement?.focus(options);
  }

  private get safeType(): InputType {
    return isInputType(this.type) ? this.type : INPUT_TYPES.text;
  }

  private get safeSize(): InputSize {
    return isInputSize(this.size) ? this.size : INPUT_SIZES.medium;
  }

  private get safeInputMode(): InputMode | undefined {
    return this.inputMode && isInputMode(this.inputMode) ? this.inputMode : undefined;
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
      !this.isDisabled &&
      !this.readOnly &&
      (this.hasCustomInvalidState || (this.nativeInvalid && this.hasInteracted))
    );
  }

  private get descriptionIds(): string | undefined {
    const ids = [
      this.hintText ? this.hintId : undefined,
      this.errorText ? this.errorId : undefined,
    ].filter((id): id is string => Boolean(id));
    return ids.length > 0 ? ids.join(' ') : undefined;
  }

  @Watch('value')
  private handleValueChange(value: string): void {
    const input = this.inputElement;
    if (input && input.value !== value) input.value = value;
    this.syncFormState(input);
  }

  @Listen('invalid')
  private handleInvalidEvent(): void {
    this.hasInteracted = true;
  }

  private handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    this.hasInteracted = true;
    this.value = input.value;
    this.syncFormState(input);
  };

  private handleChange = (): void => {
    // Derive the constructor from the owning document rather than defaultView.
    // This keeps the event in the same DOM implementation/realm as the host,
    // including when the element is adopted into another document.
    const EventConstructor = this.host.ownerDocument.createEvent('Event').constructor as {
      new (type: string, eventInitDict?: EventInit): Event;
    };
    this.host.dispatchEvent(new EventConstructor('change', { bubbles: true, composed: true }));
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

  private handlePrefixSlotChange = (event: Event): void => {
    this.hasPrefix = this.hasAssignedContent(event.currentTarget as HTMLSlotElement);
  };

  private handleSuffixSlotChange = (event: Event): void => {
    this.hasSuffix = this.hasAssignedContent(event.currentTarget as HTMLSlotElement);
  };

  private hasAssignedContent(slot: HTMLSlotElement): boolean {
    if (slot.assignedElements({ flatten: true }).length > 0) return true;
    return slot
      .assignedNodes({ flatten: true })
      .some((node) => node.nodeType === 3 && Boolean(node.textContent?.trim()));
  }

  private refreshSlotPresence(): void {
    const root = this.host.shadowRoot;
    const prefix = root?.querySelector<HTMLSlotElement>('slot[name="prefix"]');
    const suffix = root?.querySelector<HTMLSlotElement>('slot[name="suffix"]');
    if (prefix) this.hasPrefix = this.hasAssignedContent(prefix);
    if (suffix) this.hasSuffix = this.hasAssignedContent(suffix);
  }

  /** Keeps the enumerated HTML spellcheck attribute explicit for both boolean values. */
  private syncSpellcheckAttribute(): void {
    const input = this.inputElement;
    if (!input) return;

    if (this.spellcheck === undefined) {
      input.removeAttribute('spellcheck');
      return;
    }

    // Stencil treats false as a removable boolean JSX attribute, but spellcheck
    // is an enumerated HTML attribute and requires the literal string "false".
    input.setAttribute('spellcheck', this.spellcheck ? 'true' : 'false');
  }

  private syncFormState(input = this.inputElement): void {
    if (!this.internals) return;

    this.internals.setFormValue(this.isDisabled ? null : this.value);
    if (!input || typeof this.internals.setValidity !== 'function') return;

    // Disabled and read-only native inputs do not participate in constraint validation.
    if (this.isDisabled || this.readOnly) {
      this.nativeInvalid = false;
      this.internals.setValidity({});
      return;
    }

    if (this.hasCustomInvalidState) {
      this.nativeInvalid = false;
      const validity = input.validity;
      this.internals.setValidity(
        {
          badInput: validity.badInput,
          customError: true,
          patternMismatch: validity.patternMismatch,
          rangeOverflow: validity.rangeOverflow,
          rangeUnderflow: validity.rangeUnderflow,
          stepMismatch: validity.stepMismatch,
          tooLong: validity.tooLong,
          tooShort: validity.tooShort,
          typeMismatch: validity.typeMismatch,
          valueMissing: validity.valueMissing,
        },
        this.errorText || input.validationMessage || 'Please check this field.',
        input,
      );
      return;
    }

    if (input.validity.valid) {
      this.nativeInvalid = false;
      this.internals.setValidity({});
      return;
    }

    this.nativeInvalid = true;
    this.internals.setValidity(input.validity, input.validationMessage, input);
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const inputDisabled = this.isDisabled;
    const nativeInputAttributes = omitUndefinedAttributes({
      placeholder: this.placeholder,
      autoComplete: this.autocomplete,
      autoCapitalize: this.autocapitalize,
      inputMode: this.safeInputMode,
      min: this.min,
      max: this.max,
      step: this.step,
      minLength: this.minLength,
      maxLength: this.maxLength,
      pattern: this.pattern,
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
    });

    return (
      <Host
        class={{
          'input-host--disabled': inputDisabled,
          'input-host--invalid': this.isInvalid,
          'input-host--readonly': this.readOnly,
        }}
      >
        <div
          class={{
            input: true,
            [`input--${this.safeSize}`]: true,
            'input--disabled': inputDisabled,
            'input--focused': this.focused,
            'input--invalid': this.isInvalid,
            'input--readonly': this.readOnly,
          }}
        >
          {labelText ? (
            <label class="input__label" part="label" htmlFor={this.inputId}>
              <span>{labelText}</span>
              {this.required ? (
                <span class="input__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </label>
          ) : null}

          <div class="input__control-wrap" part="control-wrap">
            <span
              class={{
                input__adornment: true,
                'input__adornment--prefix': true,
                'input__adornment--empty': !this.hasPrefix,
              }}
              part="prefix"
            >
              <slot name="prefix" onSlotchange={this.handlePrefixSlotChange} />
            </span>
            <input
              ref={(element) => {
                this.inputElement = element;
                if (!element) return;
                if (element.value !== this.value) element.value = this.value;
              }}
              id={this.inputId}
              class="input__control"
              part="control"
              type={this.safeType}
              required={this.required}
              disabled={inputDisabled}
              readOnly={this.readOnly}
              {...nativeInputAttributes}
              onInput={this.handleInput}
              onChange={this.handleChange}
              onFocus={this.handleFocus}
              onBlur={this.handleBlur}
            />
            <span
              class={{
                input__adornment: true,
                'input__adornment--suffix': true,
                'input__adornment--empty': !this.hasSuffix,
              }}
              part="suffix"
            >
              <slot name="suffix" onSlotchange={this.handleSuffixSlotChange} />
            </span>
          </div>

          {hintText ? (
            <p class="input__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="input__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
