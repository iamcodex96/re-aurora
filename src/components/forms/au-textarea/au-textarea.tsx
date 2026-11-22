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
  TEXTAREA_DEFAULT_ROWS,
  TEXTAREA_RESIZE,
  TEXTAREA_SIZES,
  isTextareaResize,
  isTextareaSize,
} from './au-textarea.constants';
import type { TextareaResize, TextareaSize } from './au-textarea.constants';
import {
  FormControlController,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  joinIdRefs,
  omitUndefinedAttributes,
  resolveInitialValue,
  restoredText,
  syncSpellcheckAttribute,
} from '../../../shared/form-control';

@Component({
  tag: 'au-textarea',
  styleUrl: 'au-textarea.scss',
  shadow: true,
  formAssociated: true,
})
export class AuTextarea {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Visible label associated with the native textarea inside this component's Shadow DOM. */
  @Prop() label?: string;

  /** Current value. This property is mutable so native edits remain observable to consumers. */
  @Prop({ mutable: true }) value = '';

  /** Initial value used when `value` is not supplied and when the owning form resets. */
  @Prop({ attribute: 'default-value' }) defaultValue?: string;

  /** Placeholder shown while the value is empty. */
  @Prop() placeholder?: string;

  /** Visible text rows. A value that is not a positive integer falls back to 3. */
  @Prop() rows: number = TEXTAREA_DEFAULT_ROWS;

  /** CSS resize behavior of the control. Unknown values fall back to `vertical`. */
  @Prop({ reflect: true }) resize: TextareaResize = TEXTAREA_RESIZE.vertical;

  /** Control density. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: TextareaSize = TEXTAREA_SIZES.medium;

  /** Marks the field as required and participates in native constraint validation. */
  @Prop({ reflect: true }) required = false;

  /** Disables the control and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Exposes an invalid state even when the native textarea has no constraint violation. */
  @Prop({ reflect: true }) invalid = false;

  /** Prevents editing while keeping the value available to form submission. */
  @Prop({ attribute: 'readonly', reflect: true }) readOnly = false;

  /** Native minimum text length. */
  @Prop({ attribute: 'minlength' }) minLength?: number;

  /** Native maximum text length. */
  @Prop({ attribute: 'maxlength' }) maxLength?: number;

  /** Native autocomplete token or token list. */
  @Prop({ attribute: 'autocomplete' }) autocomplete?: string;

  /** Enables or disables native spell checking. */
  @Prop() spellcheck?: boolean;

  /** Supporting text displayed below the control. */
  @Prop() hint?: string;

  /** Error text displayed below the control and exposed to assistive technology. */
  @Prop() error?: string;

  /**
   * Fallback message for the custom invalid state, exposed through constraint validation only.
   * It is not rendered; use `error` for visible text. Use it to localize the default message.
   */
  @Prop({ attribute: 'invalid-message' }) invalidMessage?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Accessible name used when no visible label is provided. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  @State() private formDisabled = false;
  @State() private focused = false;
  @State() private nativeInvalid = false;
  @State() private hasInteracted = false;

  private readonly textareaId = createControlId('textarea');
  private readonly hintId = controlDescriptionIds(this.textareaId).hint;
  private readonly errorId = controlDescriptionIds(this.textareaId).error;
  private readonly formControl = new FormControlController(() => this.internals);
  private initialValue = '';
  private textareaElement: HTMLTextAreaElement | undefined;

  componentWillLoad(): void {
    this.value = resolveInitialValue(this.host, this.value, this.defaultValue);
    this.initialValue = this.value;
  }

  componentDidRender(): void {
    syncSpellcheckAttribute(this.textareaElement, this.spellcheck);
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
    const restored = restoredText(state);
    if (restored === undefined) return;
    this.hasInteracted = false;
    this.value = restored;
    this.syncFormState();
  }

  /** Focuses the native textarea without exposing its Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.textareaElement?.focus(options);
  }

  private get safeRows(): number {
    const rows = Number(this.rows);
    return Number.isInteger(rows) && rows > 0 ? rows : TEXTAREA_DEFAULT_ROWS;
  }

  private get safeResize(): TextareaResize {
    return isTextareaResize(this.resize) ? this.resize : TEXTAREA_RESIZE.vertical;
  }

  private get safeSize(): TextareaSize {
    return isTextareaSize(this.size) ? this.size : TEXTAREA_SIZES.medium;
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

  @Watch('value')
  private handleValueChange(value: string): void {
    const textarea = this.textareaElement;
    if (textarea && textarea.value !== value) textarea.value = value;
    this.syncFormState(textarea);
  }

  @Listen('invalid')
  private handleInvalidEvent(): void {
    this.hasInteracted = true;
  }

  private handleInput = (event: Event): void => {
    const textarea = event.currentTarget as HTMLTextAreaElement;
    this.hasInteracted = true;
    this.value = textarea.value;
    this.syncFormState(textarea);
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

  private syncFormState(textarea = this.textareaElement): void {
    const errorText = this.errorText;
    const { nativeInvalid } = this.formControl.sync({
      value: this.value,
      disabled: this.isDisabled,
      barred: this.readOnly,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      ...(textarea && { target: textarea }),
    });
    if (nativeInvalid !== undefined) this.nativeInvalid = nativeInvalid;
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const textareaDisabled = this.isDisabled;
    const nativeTextareaAttributes = omitUndefinedAttributes({
      placeholder: this.placeholder,
      autoComplete: this.autocomplete,
      minLength: this.minLength,
      maxLength: this.maxLength,
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
    });

    return (
      <Host
        class={{
          'textarea-host--disabled': textareaDisabled,
          'textarea-host--invalid': this.isInvalid,
          'textarea-host--readonly': this.readOnly,
        }}
      >
        <div
          class={{
            textarea: true,
            [`textarea--${this.safeSize}`]: true,
            'textarea--disabled': textareaDisabled,
            'textarea--focused': this.focused,
            'textarea--invalid': this.isInvalid,
            'textarea--readonly': this.readOnly,
          }}
        >
          {labelText ? (
            <label class="textarea__label" part="label" htmlFor={this.textareaId}>
              <span>{labelText}</span>
              {this.required ? (
                <span class="textarea__required" aria-hidden="true">
                  *
                </span>
              ) : null}
            </label>
          ) : null}

          <textarea
            ref={(element) => {
              this.textareaElement = element;
              if (!element) return;
              if (element.value !== this.value) element.value = this.value;
            }}
            id={this.textareaId}
            class={{
              textarea__control: true,
              [`textarea__control--resize-${this.safeResize}`]: true,
            }}
            part="control"
            rows={this.safeRows}
            required={this.required}
            disabled={textareaDisabled}
            readOnly={this.readOnly}
            {...nativeTextareaAttributes}
            onInput={this.handleInput}
            onChange={this.handleChange}
            onFocus={this.handleFocus}
            onBlur={this.handleBlur}
          />

          {hintText ? (
            <p class="textarea__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="textarea__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
