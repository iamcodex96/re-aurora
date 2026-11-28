import { Component, Element, Host, Prop, h } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  PROGRESS_DEFAULT_MAX,
  PROGRESS_SIZE,
  formatProgressPercent,
  isProgressSize,
  resolveProgress,
  type ProgressSize,
} from './au-progress.constants';

/**
 * A linear progress bar that wraps a native `<progress>` in its shadow root, so the role, the value
 * and the indeterminate mode come from the platform. The component adds a required name (a visible
 * label or a hidden one), a readout tied to the value, one owner of `aria-valuetext`, themed
 * cross-engine styling, and the reduced-motion and forced-colors rules. It never announces: use
 * `announce()` for milestones (start, done, failure).
 */
@Component({
  tag: 'au-progress',
  styleUrl: 'au-progress.scss',
  shadow: true,
})
export class AuProgress {
  @Element() host!: HTMLElement;

  /** The accessible name (required). Shown above the bar, or kept as the bar's `aria-label` with `hide-label`. A host `aria-label` is not forwarded. */
  @Prop() label?: string;

  /** Hides the visible label; the name stays on the bar as `aria-label`. */
  @Prop({ reflect: true }) hideLabel: boolean = false;

  /** The current value, clamped to `[0, max]`. Unset, empty or not a finite number is indeterminate (no value). */
  @Prop() value?: number | undefined;

  /** The maximum, 100 by default. A value that is not a number above zero renders 100 and warns once. */
  @Prop() max?: number = 100;

  /** Text for `aria-valuetext` and for the visible readout (for example `2 of 5 steps`). Blank means none. */
  @Prop() valueText?: string;

  /** Shows a visible, `aria-hidden` readout: `value-text` when set, else the localized percent. */
  @Prop({ reflect: true }) showValue: boolean = false;

  /** `small` (0.25rem) or `medium` (0.5rem); any other thickness is `--aurora-progress-block-size`. */
  @Prop({ reflect: true }) size: ProgressSize = PROGRESS_SIZE.medium;

  componentWillRender(): void {
    this.warnAboutProperties();
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-progress:${key}`, `[au-progress] ${message}`);
  }

  private warnAboutProperties(): void {
    if ((this.label ?? '').trim() === '') {
      this.warn(
        'missing-label',
        'A progress bar needs an accessible name. Set the "label" attribute (add "hide-label" to keep it invisible); a host aria-label is not forwarded.',
      );
    }
    if (!isProgressSize(this.size)) {
      this.warn(
        'size',
        `Unsupported size ${JSON.stringify(this.size)}; it renders as "medium". Use "small" or "medium".`,
      );
    }
    if (resolveProgress(this.value, this.max).invalidMax) {
      this.warn(
        'max',
        `Unsupported max ${JSON.stringify(this.max)}; it renders as ${PROGRESS_DEFAULT_MAX}. Use a number above zero.`,
      );
    }
  }

  private get safeSize(): ProgressSize {
    return isProgressSize(this.size) ? this.size : PROGRESS_SIZE.medium;
  }

  /** The `lang` of the nearest ancestor that has one, else the runtime default. */
  private get locale(): string | undefined {
    return this.host.closest('[lang]')?.getAttribute('lang') || undefined;
  }

  render() {
    const state = resolveProgress(this.value, this.max);
    const label = (this.label ?? '').trim();
    const valueText = (this.valueText ?? '').trim();
    const visibleLabel = !this.hideLabel && label !== '';

    let readout = '';
    if (this.showValue) {
      if (valueText !== '') readout = valueText;
      else if (state.ratio !== null) readout = formatProgressPercent(state.ratio, this.locale);
    }

    return (
      <Host>
        <span
          part="base"
          class={`progress progress--${this.safeSize}${state.indeterminate ? ' progress--indeterminate' : ''}`}
        >
          {(visibleLabel || readout !== '') && (
            <span part="header" class="progress__header">
              {visibleLabel && (
                <label part="label" class="progress__label" htmlFor="progress">
                  {label}
                </label>
              )}
              {readout !== '' && (
                <span part="value" class="progress__value" aria-hidden="true">
                  {readout}
                </span>
              )}
            </span>
          )}
          <progress
            part="progress"
            id="progress"
            max={state.max}
            {...(state.value !== null ? { value: state.value } : {})}
            {...(this.hideLabel && label !== '' ? { 'aria-label': label } : {})}
            {...(valueText !== '' ? { 'aria-valuetext': valueText } : {})}
          ></progress>
        </span>
      </Host>
    );
  }
}
