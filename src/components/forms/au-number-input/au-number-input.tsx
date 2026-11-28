import {
  AttachInternals,
  Component,
  Element,
  Host,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import type { BuiltInIconName } from '../../../foundations/icons/icon.constants';
import {
  NUMBER_INPUT_DECREMENT_LABEL,
  NUMBER_INPUT_INCREMENT_LABEL,
  NUMBER_INPUT_SIZE,
  isNumberInputSize,
} from './au-number-input.constants';
import type { NumberInputSize } from './au-number-input.constants';
import {
  FormControlController,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  dispatchHostInput,
  joinIdRefs,
  omitUndefinedAttributes,
  resolveInitialValue,
  restoredText,
} from '../../../shared/form-control';
import { stepNumber } from '../internal/number-input';
import type { StepDirection } from '../internal/number-input';

const DECREMENT_ICON = 'minus' satisfies BuiltInIconName;
const INCREMENT_ICON = 'plus' satisfies BuiltInIconName;

/** A finite number from a number or a numeric string, else `undefined`. */
const toFinite = (raw: unknown): number | undefined => {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const number = Number(raw);
    return Number.isFinite(number) ? number : undefined;
  }
  return undefined;
};

@Component({
  tag: 'au-number-input',
  styleUrl: 'au-number-input.scss',
  shadow: true,
  formAssociated: true,
})
export class AuNumberInput {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Visible label, a native `<label for>` in this component's Shadow DOM. */
  @Prop() label?: string;

  /** Current value as the native number string; `''` when empty. Mutable so user changes stay observable. */
  @Prop({ mutable: true }) value = '';

  /** Initial value used when `value` is not supplied and when the owning form resets. */
  @Prop({ attribute: 'default-value' }) defaultValue?: string;

  /** Native lower limit. */
  @Prop() min?: number | string;

  /** Native upper limit. */
  @Prop() max?: number | string;

  /** Native step, or `'any'` (the stepper buttons then step by 1). */
  @Prop() step?: number | string;

  /** Placeholder shown while the value is empty. */
  @Prop() placeholder?: string;

  /** Marks the field as required and participates in native constraint validation. */
  @Prop({ reflect: true }) required = false;

  /** Disables the field and the steppers and excludes the control from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Prevents editing and stepping while keeping the value available to form submission. */
  @Prop({ attribute: 'readonly', reflect: true }) readOnly = false;

  /** Exposes an invalid state even when the native input has no constraint violation. */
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

  /** Control density. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: NumberInputSize = NUMBER_INPUT_SIZE.medium;

  /** Accessible name of the decrement button. */
  @Prop({ attribute: 'decrement-label' }) decrementLabel: string = NUMBER_INPUT_DECREMENT_LABEL;

  /** Accessible name of the increment button. */
  @Prop({ attribute: 'increment-label' }) incrementLabel: string = NUMBER_INPUT_INCREMENT_LABEL;

  /** Accessible name used when no visible label is provided. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  @State() private formDisabled = false;
  @State() private focused = false;
  @State() private nativeInvalid = false;
  @State() private hasInteracted = false;

  private readonly inputId = createControlId('number-input');
  private readonly hintId = controlDescriptionIds(this.inputId).hint;
  private readonly errorId = controlDescriptionIds(this.inputId).error;
  private readonly formControl = new FormControlController(() => this.internals);
  private initialValue = '';
  private inputElement: HTMLInputElement | undefined;

  componentWillLoad(): void {
    this.value = resolveInitialValue(this.host, this.currentText, this.defaultValue);
    this.initialValue = this.value;
  }

  componentDidRender(): void {
    this.syncFormState();
  }

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncFormState();
  }

  /** Restores the initial value when the containing form is reset. Dispatches nothing. */
  formResetCallback(): void {
    this.hasInteracted = false;
    this.focused = false;
    this.value = this.initialValue;
    this.syncFormState();
  }

  /** Restores a value supplied by browser form-state restoration. Dispatches nothing. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    const restored = restoredText(state);
    if (restored === undefined) return;
    this.hasInteracted = false;
    this.value = restored;
    this.syncFormState();
  }

  /** Focuses the native input without exposing its Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.inputElement?.focus(options);
  }

  private get currentText(): string {
    return this.value === undefined || this.value === null ? '' : String(this.value);
  }

  private get safeSize(): NumberInputSize {
    return isNumberInputSize(this.size) ? this.size : NUMBER_INPUT_SIZE.medium;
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
    return joinIdRefs(
      this.hintText ? this.hintId : undefined,
      this.errorText ? this.errorId : undefined,
    );
  }

  /** The numeric value, or `undefined` when the field is empty or does not hold a number. */
  private get numericValue(): number | undefined {
    return toFinite(this.currentText);
  }

  private get atMin(): boolean {
    const value = this.numericValue;
    const min = toFinite(this.min);
    return value !== undefined && min !== undefined && value <= min;
  }

  private get atMax(): boolean {
    const value = this.numericValue;
    const max = toFinite(this.max);
    return value !== undefined && max !== undefined && value >= max;
  }

  private get steppersLocked(): boolean {
    return this.isDisabled || this.readOnly;
  }

  @Watch('value')
  private handleValueChange(): void {
    const input = this.inputElement;
    const text = this.currentText;
    if (input && input.value !== text) input.value = text;
    this.syncFormState(input);
  }

  private handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    this.hasInteracted = true;
    this.value = input.value;
    this.syncFormState(input);
  };

  private handleChange = (): void => {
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

  /** A press on a stepper must not take focus from where it is (NI-D2). */
  private handleStepperPointerDown = (event: Event): void => {
    event.preventDefault();
  };

  private stepBy(direction: StepDirection): void {
    if (this.steppersLocked) return;
    const next = stepNumber({
      value: this.currentText,
      min: this.min,
      max: this.max,
      step: this.step,
      direction,
    });
    const text = String(next);
    // A step that lands on the same number (a value already past its limit) is not a change.
    if (this.numericValue === next && this.currentText === text) return;
    const input = this.inputElement;
    this.value = text;
    if (input && input.value !== text) input.value = text;
    this.hasInteracted = true;
    this.syncFormState(input);
    if (input && this.host.shadowRoot?.activeElement !== input) input.focus();
    dispatchHostInput(this.host);
    dispatchHostChange(this.host);
  }

  private handleDecrement = (): void => this.stepBy('down');

  private handleIncrement = (): void => this.stepBy('up');

  private syncFormState(input = this.inputElement): void {
    const errorText = this.errorText;
    const { nativeInvalid } = this.formControl.sync({
      value: this.currentText,
      disabled: this.isDisabled,
      barred: this.readOnly,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      ...(input && { target: input }),
    });
    if (nativeInvalid !== undefined) this.nativeInvalid = nativeInvalid;
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const disabled = this.isDisabled;
    const locked = this.steppersLocked;
    const decrementName = this.decrementLabel?.trim() || NUMBER_INPUT_DECREMENT_LABEL;
    const incrementName = this.incrementLabel?.trim() || NUMBER_INPUT_INCREMENT_LABEL;
    const nativeAttributes = omitUndefinedAttributes({
      placeholder: this.placeholder,
      min: this.min,
      max: this.max,
      step: this.step,
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
    });

    return (
      <Host
        class={{
          'number-input-host--disabled': disabled,
          'number-input-host--invalid': this.isInvalid,
          'number-input-host--readonly': this.readOnly,
        }}
      >
        <div
          class={{
            'number-input': true,
            [`number-input--${this.safeSize}`]: true,
            'number-input--disabled': disabled,
            'number-input--focused': this.focused,
            'number-input--invalid': this.isInvalid,
            'number-input--readonly': this.readOnly,
          }}
        >
          {labelText ? (
            <label class="number-input__label" part="label" htmlFor={this.inputId}>
              <span>{labelText}</span>
              {this.required ? (
                <span class="number-input__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </label>
          ) : null}

          <div class="number-input__field" part="field">
            <button
              class="number-input__stepper number-input__stepper--decrement"
              part="decrement"
              type="button"
              tabindex="-1"
              aria-label={decrementName}
              disabled={locked || this.atMin}
              onPointerDown={this.handleStepperPointerDown}
              onClick={this.handleDecrement}
            >
              <au-icon icon={DECREMENT_ICON} decorative />
            </button>
            <input
              ref={(element) => {
                this.inputElement = element;
                if (!element) return;
                if (element.value !== this.currentText) element.value = this.currentText;
              }}
              id={this.inputId}
              class="number-input__control"
              part="control"
              type="number"
              inputMode="decimal"
              required={this.required}
              disabled={disabled}
              readOnly={this.readOnly}
              {...nativeAttributes}
              onInput={this.handleInput}
              onChange={this.handleChange}
              onFocus={this.handleFocus}
              onBlur={this.handleBlur}
            />
            <button
              class="number-input__stepper number-input__stepper--increment"
              part="increment"
              type="button"
              tabindex="-1"
              aria-label={incrementName}
              disabled={locked || this.atMax}
              onPointerDown={this.handleStepperPointerDown}
              onClick={this.handleIncrement}
            >
              <au-icon icon={INCREMENT_ICON} decorative />
            </button>
          </div>

          {hintText ? (
            <p class="number-input__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="number-input__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
