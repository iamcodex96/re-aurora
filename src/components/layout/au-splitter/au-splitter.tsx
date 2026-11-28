import { Component, Element, Event, Host, Prop, State, h } from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { splitterKeyValue } from '../internal/splitter';
import {
  SPLITTER_DEFAULT_LABEL,
  SPLITTER_ORIENTATION,
  isSplitterOrientation,
} from './au-splitter.constants';
import type { SplitterOrientation } from './au-splitter.constants';
import type { AuSplitterChangeDetail } from './au-splitter.types';

const START_ID = 'start';
const DEFAULT_VALUE = 50;
const DEFAULT_STEP = 5;

const isFinite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

interface Bounds {
  min: number;
  max: number;
  swapped: boolean;
}

@Component({
  tag: 'au-splitter',
  styleUrl: 'au-splitter.scss',
  shadow: true,
})
export class AuSplitter {
  @Element() host!: HTMLElement;

  /**
   * Layout of the panes: `horizontal` puts them side by side (the separator is a vertical bar),
   * `vertical` stacks them. Unsupported values render `horizontal` and warn once.
   */
  @Prop({ reflect: true }) orientation: SplitterOrientation = SPLITTER_ORIENTATION.horizontal;

  /**
   * The start pane's share of the container's main size, in percent, clamped to `[min, max]`.
   * The component writes it while the user resizes.
   */
  @Prop({ mutable: true }) value = DEFAULT_VALUE;

  /** Lowest `value`. A non-finite value means `0`. */
  @Prop() min = 0;

  /** Highest `value`. A non-finite value means `100`. `min` above `max` swaps the two and warns once. */
  @Prop() max = 100;

  /** Change of one arrow key, in percent. Anything but a positive number means `5`. */
  @Prop() step = DEFAULT_STEP;

  /** Accessible name of the separator. Blank falls back to `Resize panes`. */
  @Prop() label = SPLITTER_DEFAULT_LABEL;

  /** The separator is not focusable and ignores keys and pointer. */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Dispatched once per handled key that changed `value`, and once at `pointerup` when a drag
   * changed it. Never per `pointermove` and never for a programmatic write. Not cancelable.
   */
  @Event({ eventName: 'au-splitter-change', bubbles: true, composed: true, cancelable: false })
  auSplitterChange!: EventEmitter<AuSplitterChangeDetail>;

  /** True while a pointer drag is in progress (the base's `data-dragging`). */
  @State() private dragging = false;

  private baseElement: HTMLElement | undefined;
  private dragStartValue = 0;
  private dragPointerId: number | undefined;
  /** The value before an Enter collapse, while the start pane is collapsed by Enter. */
  private collapsedFrom: number | null = null;

  componentWillRender(): void {
    if (!isSplitterOrientation(this.orientation)) {
      this.warn(
        'orientation',
        `Unsupported orientation ${JSON.stringify(this.orientation)}; it renders "horizontal". Use "horizontal" or "vertical".`,
      );
    }
    if (this.bounds().swapped) {
      this.warn(
        'bounds',
        `min (${String(this.min)}) is above max (${String(this.max)}); the bounds are swapped.`,
      );
    }
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-splitter:${key}`, `[au-splitter] ${message}`);
  }

  private get safeOrientation(): SplitterOrientation {
    return isSplitterOrientation(this.orientation)
      ? this.orientation
      : SPLITTER_ORIENTATION.horizontal;
  }

  private bounds(): Bounds {
    const min = isFinite(this.min) ? this.min : 0;
    const max = isFinite(this.max) ? this.max : 100;
    return min > max ? { min: max, max: min, swapped: true } : { min, max, swapped: false };
  }

  private effectiveStep(): number {
    return isFinite(this.step) && this.step > 0 ? this.step : DEFAULT_STEP;
  }

  /** The value as rendered: finite and inside the bounds. */
  private effectiveValue(): number {
    const { min, max } = this.bounds();
    return clamp(isFinite(this.value) ? this.value : DEFAULT_VALUE, min, max);
  }

  private isRtl(): boolean {
    return getComputedStyle(this.host).direction === 'rtl';
  }

  /** Writes `next` for the user and dispatches the event, when it changes the rendered value. */
  private commit(next: number): boolean {
    if (next === this.effectiveValue()) return false;
    this.value = next;
    this.auSplitterChange.emit({ value: next });
    return true;
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const { min, max } = this.bounds();
    if (event.key === 'Enter') {
      event.preventDefault();
      const current = this.effectiveValue();
      if (this.collapsedFrom !== null && current === min) {
        const restore = clamp(this.collapsedFrom, min, max);
        this.collapsedFrom = null;
        this.commit(restore);
      } else if (current !== min) {
        this.collapsedFrom = current;
        this.commit(min);
      }
      return;
    }
    const next = splitterKeyValue({
      key: event.key,
      value: this.effectiveValue(),
      min,
      max,
      step: this.effectiveStep(),
      orientation: this.safeOrientation,
      rtl: this.isRtl(),
    });
    if (next === null) return;
    event.preventDefault();
    this.collapsedFrom = null;
    this.commit(next);
  };

  private handlePointerDown = (event: PointerEvent): void => {
    if (this.disabled || event.button !== 0 || this.dragging) return;
    const separator = event.currentTarget as HTMLElement;
    try {
      separator.setPointerCapture(event.pointerId);
    } catch {
      // A synthetic or already released pointer cannot be captured; the drag still follows moves.
    }
    separator.focus();
    this.dragPointerId = event.pointerId;
    this.dragStartValue = this.effectiveValue();
    this.collapsedFrom = null;
    this.dragging = true;
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (!this.dragging || event.pointerId !== this.dragPointerId || !this.baseElement) return;
    const rect = this.baseElement.getBoundingClientRect();
    const horizontal = this.safeOrientation === SPLITTER_ORIENTATION.horizontal;
    const size = horizontal ? rect.width : rect.height;
    if (!(size > 0)) return;
    let offset: number;
    if (horizontal) offset = this.isRtl() ? rect.right - event.clientX : event.clientX - rect.left;
    else offset = event.clientY - rect.top;
    const { min, max } = this.bounds();
    // Not snapped to `step`: rounded to a tenth of a percent.
    this.value = clamp(Math.round((offset / size) * 1000) / 10, min, max);
  };

  private endDrag = (event: PointerEvent): void => {
    if (!this.dragging || event.pointerId !== this.dragPointerId) return;
    const separator = event.currentTarget as HTMLElement;
    try {
      separator.releasePointerCapture(event.pointerId);
    } catch {
      // Already released.
    }
    this.dragging = false;
    this.dragPointerId = undefined;
    const value = this.effectiveValue();
    if (event.type === 'pointerup' && value !== this.dragStartValue) {
      this.auSplitterChange.emit({ value });
    } else if (event.type === 'pointercancel') {
      this.value = this.dragStartValue;
    }
  };

  render() {
    const orientation = this.safeOrientation;
    const { min, max } = this.bounds();
    const value = this.effectiveValue();
    const label = typeof this.label === 'string' ? this.label.trim() : '';
    const separatorAttributes: Record<string, string> = this.disabled
      ? { 'aria-disabled': 'true' }
      : { tabindex: '0' };

    return (
      <Host>
        <div
          part="base"
          class="base"
          data-dragging={this.dragging ? '' : undefined}
          style={{ '--_aurora-splitter-start': `${value}%` }}
          ref={(element) => {
            this.baseElement = element;
          }}
        >
          <div part="start" class="pane pane--start" id={START_ID}>
            <slot name="start" />
          </div>
          <div
            part="separator"
            class="separator"
            role="separator"
            aria-orientation={
              orientation === SPLITTER_ORIENTATION.horizontal ? 'vertical' : 'horizontal'
            }
            aria-valuenow={String(Math.round(value))}
            aria-valuemin={String(min)}
            aria-valuemax={String(max)}
            aria-controls={START_ID}
            aria-label={label === '' ? SPLITTER_DEFAULT_LABEL : label}
            {...separatorAttributes}
            onKeyDown={this.handleKeyDown}
            onPointerDown={this.handlePointerDown}
            onPointerMove={this.handlePointerMove}
            onPointerUp={this.endDrag}
            onPointerCancel={this.endDrag}
          ></div>
          <div part="end" class="pane pane--end">
            <slot name="end" />
          </div>
        </div>
      </Host>
    );
  }
}
