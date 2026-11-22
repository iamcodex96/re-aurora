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
import { CHECKBOX_DEFAULT_VALUE } from './au-checkbox.constants';
import {
  FormControlController,
  checkableFormValue,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  joinIdRefs,
  omitUndefinedAttributes,
  restoredChecked,
} from '../../../shared/form-control';

@Component({
  tag: 'au-checkbox',
  styleUrl: 'au-checkbox.scss',
  shadow: true,
  formAssociated: true,
})
export class AuCheckbox {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Whether the checkbox is checked. Updated when the user toggles the control. */
  @Prop({ mutable: true, reflect: true }) checked = false;

  /** Mixed state: a visual dash plus the native mixed state. It never changes `checked`. */
  @Prop({ mutable: true, reflect: true }) indeterminate = false;

  /** Form value submitted while checked. An empty string is submitted as `''`. */
  @Prop() value: string = CHECKBOX_DEFAULT_VALUE;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Label text, used when the default slot has no content. */
  @Prop() label?: string;

  /** Makes an unchecked checkbox invalid through native constraint validation. */
  @Prop({ reflect: true }) required = false;

  /** Disables the control and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Exposes an invalid state even when the native checkbox has no constraint violation. */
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

  /** Accessible name used when there is neither a label nor slotted label content. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  @State() private formDisabled = false;
  @State() private hasInteracted = false;
  @State() private nativeInvalid = false;

  private readonly checkboxId = createControlId('checkbox');
  private readonly hintId = controlDescriptionIds(this.checkboxId).hint;
  private readonly errorId = controlDescriptionIds(this.checkboxId).error;
  private readonly formControl = new FormControlController(() => this.internals);
  private initialChecked = false;
  private inputElement: HTMLInputElement | undefined;

  componentWillLoad(): void {
    this.initialChecked = this.checked;
  }

  componentDidRender(): void {
    const input = this.inputElement;
    if (input) input.indeterminate = this.indeterminate;
    this.syncFormState();
  }

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncFormState();
  }

  /** Restores the initial checked state when the containing form is reset. Indeterminate is untouched. */
  formResetCallback(): void {
    this.hasInteracted = false;
    this.checked = this.initialChecked;
    this.syncFormState();
  }

  /** Restores the checked state supplied by browser form-state restoration. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    const restored = restoredChecked(state);
    if (restored === undefined) return;
    this.hasInteracted = false;
    this.checked = restored;
    this.syncFormState();
  }

  /** Focuses the native checkbox without exposing its Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.inputElement?.focus(options);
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

  @Watch('checked')
  private handleCheckedChange(checked: boolean): void {
    const input = this.inputElement;
    if (input && input.checked !== checked) input.checked = checked;
    this.syncFormState(input);
  }

  private handleInput = (event: Event): void => {
    this.hasInteracted = true;
    // Toggling by the user clears the mixed state natively; keep the prop in step.
    this.indeterminate = false;
    this.checked = (event.currentTarget as HTMLInputElement).checked;
  };

  private handleChange = (event: Event): void => {
    this.hasInteracted = true;
    this.indeterminate = false;
    this.checked = (event.currentTarget as HTMLInputElement).checked;
    dispatchHostChange(this.host);
  };

  private syncFormState(input = this.inputElement): void {
    const errorText = this.errorText;
    const { value, state } = checkableFormValue(this.checked, this.value);
    const { nativeInvalid } = this.formControl.sync({
      value,
      state,
      disabled: this.isDisabled,
      barred: false,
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
    const nativeAttributes = omitUndefinedAttributes({
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
    });

    return (
      <Host
        class={{
          'checkbox-host--disabled': this.isDisabled,
          'checkbox-host--invalid': this.isInvalid,
        }}
      >
        <div
          class={{
            checkbox: true,
            'checkbox--checked': this.checked,
            'checkbox--indeterminate': this.indeterminate,
            'checkbox--disabled': this.isDisabled,
            'checkbox--invalid': this.isInvalid,
          }}
        >
          <label class="checkbox__label" part="label">
            <input
              ref={(element) => {
                this.inputElement = element;
                if (element && element.checked !== this.checked) element.checked = this.checked;
              }}
              id={this.checkboxId}
              class="checkbox__control"
              part="control"
              type="checkbox"
              checked={this.checked}
              required={this.required}
              disabled={this.isDisabled}
              {...nativeAttributes}
              onInput={this.handleInput}
              onChange={this.handleChange}
            />
            <span class="checkbox__indicator" part="indicator" aria-hidden="true"></span>
            <span class="checkbox__text" part="text">
              <slot>{labelText}</slot>
            </span>
            {this.required ? (
              <span class="checkbox__required" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>

          {hintText ? (
            <p class="checkbox__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="checkbox__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
