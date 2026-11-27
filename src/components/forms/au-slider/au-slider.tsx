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
import { SLIDER_ORIENTATION, isSliderOrientation } from './au-slider.constants';
import type { SliderOrientation } from './au-slider.constants';
import type { SliderFormatter, SliderMark } from './au-slider.types';
import {
  FormControlController,
  controlDescriptionIds,
  createControlId,
  dispatchHostChange,
  joinIdRefs,
  omitUndefinedAttributes,
  restoredText,
} from '../../../shared/form-control';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  decimalPlaces,
  markPositions,
  resolveBounds,
  resolveStep,
  sanitizeRangeValue,
} from '../internal/slider';

/** A number from a number, or a numeric string (the attribute of a mixed-type prop). Else NaN. */
const toNumber = (raw: unknown): number => {
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string' && raw.trim() !== '') return Number(raw);
  return Number.NaN;
};

const trimPercent = (percent: number): string => `${Number(percent.toFixed(4))}%`;

@Component({
  tag: 'au-slider',
  styleUrl: 'au-slider.scss',
  shadow: true,
  formAssociated: true,
})
export class AuSlider {
  @Element() host!: HTMLElement;

  @AttachInternals() internals!: ElementInternals;

  /** Form field name. The host participates in the surrounding form. */
  @Prop({ reflect: true }) name?: string;

  /** Associates this form control with a form by ID when it is not nested inside that form. */
  @Prop({ reflect: true }) form?: string;

  /** Visible label, a native `<label for>` in this component's Shadow DOM. */
  @Prop() label?: string;

  /** Current value, sanitized to the range and step. Mutable so user changes stay observable. */
  @Prop({ mutable: true }) value?: number;

  /** Reset target. Without it the form resets to the initial value. */
  @Prop({ attribute: 'default-value' }) defaultValue?: number;

  /** Lower bound. A non-finite value falls back to `0`. */
  @Prop() min: number = 0;

  /** Upper bound. A non-finite value falls back to `100`. */
  @Prop() max: number = 100;

  /** A positive step, or `'any'` for no snapping. Anything else means `1`. */
  @Prop() step: number | 'any' = 1;

  /** Layout. Unsupported values render `horizontal`. */
  @Prop({ reflect: true }) orientation: SliderOrientation = SLIDER_ORIENTATION.horizontal;

  /** Shows the visual value readout (hidden from assistive technology). */
  @Prop({ reflect: true, attribute: 'show-value' }) showValue = false;

  /** JS only. Formats the readout and the input's `aria-valuetext`. */
  @Prop() formatter?: SliderFormatter;

  /** JS only. Decorative marks along the track. */
  @Prop() marks: SliderMark[] = [];

  /** Disables the control and excludes it from form submission. */
  @Prop({ reflect: true }) disabled = false;

  /** Exposes an invalid state even though a range input has no native constraint failure. */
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

  @State() private formDisabled = false;

  private readonly inputId = createControlId('slider');
  private readonly hintId = controlDescriptionIds(this.inputId).hint;
  private readonly errorId = controlDescriptionIds(this.inputId).error;
  private readonly formControl = new FormControlController(() => this.internals);
  private resetValue = 50;
  private inputElement: HTMLInputElement | undefined;

  componentWillLoad(): void {
    const explicit = Number.isFinite(toNumber(this.value));
    const fallback = toNumber(this.defaultValue);
    const initial = this.sanitize(explicit ? toNumber(this.value) : fallback);
    this.value = initial;
    this.resetValue = Number.isFinite(fallback) ? this.sanitize(fallback) : initial;
  }

  componentDidRender(): void {
    this.syncFormState();
  }

  /** Native form-associated custom element callback. */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
    this.syncFormState();
  }

  /** Restores the reset value when the containing form is reset. Dispatches nothing. */
  formResetCallback(): void {
    this.value = this.resetValue;
    this.syncFormState();
  }

  /** Restores a value supplied by browser form-state restoration. Dispatches nothing. */
  formStateRestoreCallback(
    state: string | File | FormData | null,
    _mode: 'restore' | 'autocomplete',
  ): void {
    const restored = restoredText(state);
    if (restored === undefined || restored.trim() === '') return;
    const number = Number(restored);
    if (!Number.isFinite(number)) return;
    this.value = number;
    this.syncFormState();
  }

  /** Focuses the native range input without exposing its Shadow DOM implementation. */
  @Method()
  async setFocus(options?: FocusOptions): Promise<void> {
    this.inputElement?.focus(options);
  }

  private get isDisabled(): boolean {
    return this.disabled || this.formDisabled;
  }

  private get safeOrientation(): SliderOrientation {
    return isSliderOrientation(this.orientation) ? this.orientation : SLIDER_ORIENTATION.horizontal;
  }

  private get bounds(): { min: number; max: number } {
    return resolveBounds({ min: toNumber(this.min), max: toNumber(this.max) });
  }

  private get safeStep(): number | 'any' {
    const raw: unknown = this.step;
    return resolveStep(
      typeof raw === 'string' && raw.trim().toLowerCase() !== 'any' ? Number(raw) : raw,
    );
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
    return !this.isDisabled && this.hasCustomInvalidState;
  }

  private get descriptionIds(): string | undefined {
    return joinIdRefs(
      this.hintText ? this.hintId : undefined,
      this.errorText ? this.errorId : undefined,
    );
  }

  private get currentValue(): number {
    return this.sanitize(toNumber(this.value));
  }

  private sanitize(value: number): number {
    const { min, max } = this.bounds;
    return sanitizeRangeValue({ value, min, max, step: this.safeStep });
  }

  /** The fill position, 0 to 100, of the current value along the track. */
  private get fillPercent(): number {
    const { min, max } = this.bounds;
    const span = max - min;
    return span > 0 ? ((this.currentValue - min) / span) * 100 : 0;
  }

  /** The formatter's trimmed text, or `undefined` when there is no formatter or it threw. */
  private get formattedText(): string | undefined {
    if (typeof this.formatter !== 'function') return undefined;
    try {
      return String(this.formatter(this.currentValue)).trim();
    } catch {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-slider:formatter',
        '[au-slider] The `formatter` property threw an error. The default value text is used instead.',
      );
      return undefined;
    }
  }

  private defaultText(): string {
    const step = this.safeStep;
    const digits = step === 'any' ? 3 : decimalPlaces(step);
    const language = this.host.closest('[lang]')?.getAttribute('lang') || undefined;
    try {
      return new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(
        this.currentValue,
      );
    } catch {
      return String(this.currentValue);
    }
  }

  @Watch('value')
  @Watch('min')
  @Watch('max')
  @Watch('step')
  protected handleRangeChange(): void {
    // Re-sanitize silently. Assigning only on a difference ends the watcher loop.
    const sanitized = this.currentValue;
    if (this.value !== sanitized) this.value = sanitized;
    const input = this.inputElement;
    if (input && input.value !== String(sanitized)) input.value = String(sanitized);
    this.syncFormState(input);
  }

  private handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    const sanitized = this.sanitize(Number(input.value));
    // Set before the event reaches a host listener (SL-D4).
    this.value = sanitized;
    if (input.value !== String(sanitized)) input.value = String(sanitized);
    this.syncFormState(input);
  };

  private handleChange = (): void => {
    dispatchHostChange(this.host);
  };

  private syncFormState(input = this.inputElement): void {
    const errorText = this.errorText;
    this.formControl.sync({
      value: String(this.currentValue),
      disabled: this.isDisabled,
      barred: false,
      customInvalid: this.hasCustomInvalidState,
      ...(errorText !== undefined && { error: errorText }),
      ...(this.invalidMessage !== undefined && { invalidMessage: this.invalidMessage }),
      ...(input && { target: input }),
    });
  }

  private renderMarks() {
    const { min, max } = this.bounds;
    const positions = markPositions({ marks: this.marks ?? [], min, max });
    if (positions.length === 0) return null;
    return (
      <div class="slider__marks" part="marks" aria-hidden="true">
        {positions.map((mark) => (
          <span
            class="slider__mark"
            part="mark"
            style={{ '--_aurora-slider-mark-position': trimPercent(mark.percent) }}
          >
            {mark.label !== undefined ? (
              <span class="slider__mark-label" part="mark-label">
                {mark.label}
              </span>
            ) : null}
          </span>
        ))}
      </div>
    );
  }

  render() {
    const labelText = this.label?.trim();
    const hintText = this.hintText;
    const errorText = this.errorText;
    const orientation = this.safeOrientation;
    const formatted = this.formattedText;
    const valueText = formatted ?? this.defaultText();
    const { min, max } = this.bounds;
    const step = this.safeStep;
    const disabled = this.isDisabled;
    const nativeAttributes = omitUndefinedAttributes({
      'aria-label': !labelText ? this.ariaLabel?.trim() || undefined : undefined,
      'aria-invalid': this.isInvalid ? 'true' : undefined,
      'aria-describedby': this.descriptionIds,
      'aria-valuetext': formatted ? formatted : undefined,
    });

    return (
      <Host
        class={{
          'slider-host--disabled': disabled,
          'slider-host--invalid': this.isInvalid,
        }}
      >
        <div
          class={{
            slider: true,
            [`slider--${orientation}`]: true,
            'slider--disabled': disabled,
            'slider--invalid': this.isInvalid,
          }}
        >
          {labelText || this.showValue ? (
            <div class="slider__header">
              {labelText ? (
                <label class="slider__label" part="label" htmlFor={this.inputId}>
                  {labelText}
                </label>
              ) : null}
              {this.showValue ? (
                <span class="slider__value" part="value" aria-hidden="true">
                  {valueText}
                </span>
              ) : null}
            </div>
          ) : null}

          <div class="slider__track-wrap">
            <input
              ref={(element) => {
                this.inputElement = element;
                if (!element) return;
                const value = String(this.currentValue);
                if (element.value !== value) element.value = value;
              }}
              id={this.inputId}
              class={{
                slider__control: true,
                [`slider__control--${orientation}`]: true,
              }}
              part="control"
              type="range"
              min={String(min)}
              max={String(max)}
              step={step === 'any' ? 'any' : String(step)}
              disabled={disabled}
              style={{ '--_aurora-slider-fill': trimPercent(this.fillPercent) }}
              {...nativeAttributes}
              onInput={this.handleInput}
              onChange={this.handleChange}
            />
            {this.renderMarks()}
          </div>

          {hintText ? (
            <p class="slider__hint" id={this.hintId} part="hint">
              {hintText}
            </p>
          ) : null}
          {errorText ? (
            <p class="slider__error" id={this.errorId} part="error" aria-live="polite">
              {errorText}
            </p>
          ) : null}
        </div>
      </Host>
    );
  }
}
