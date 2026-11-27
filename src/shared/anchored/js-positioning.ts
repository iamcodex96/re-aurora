import {
  computeAnchorPosition,
  type AnchorDirection,
  type AnchorPlacement,
} from './anchor-position';

/**
 * Positions an open overlay host by script (spec C14, and the unanchored centering of C5).
 *
 * It writes three private custom properties on the host's inline style, which the component
 * stylesheet consumes: `--_au-top` and `--_au-left` (pixels, and their presence also switches the
 * CSS `position-area` off) and `--_au-offset-scale` (`0`, which zeroes the CSS offset margin
 * because the computed position already includes the offset). While it runs it recomputes on
 * `scroll` (capture, passive) and `resize`, and when the box changes size, throttled with
 * `requestAnimationFrame`.
 */

export interface JsPositionerOptions {
  /** The placement to use. Read at every update. */
  placement: () => AnchorPlacement;
  /** The custom property that holds the offset, for example `--aurora-popover-offset`. */
  offsetProperty: string;
  /** The offset used when the property is unset. */
  defaultOffset: string;
}

const TOP = '--_au-top';
const LEFT = '--_au-left';
const SCALE = '--_au-offset-scale';

/** Resolve a CSS length (rem, em, calc, var) to pixels with the browser, through a computed length. */
export function resolveLengthPx(host: HTMLElement, value: string): number {
  const view = host.ownerDocument.defaultView;
  if (!view) return 0;
  const previous = host.style.outlineOffset;
  host.style.outlineOffset = value;
  const resolved = Number.parseFloat(view.getComputedStyle(host).outlineOffset);
  host.style.outlineOffset = previous;
  return Number.isFinite(resolved) ? resolved : 0;
}

export class JsPositioner {
  private source: Element | undefined;
  private running = false;
  private frame: number | undefined;
  private resizeObserver: ResizeObserver | undefined;

  constructor(
    private readonly host: HTMLElement,
    private readonly options: JsPositionerOptions,
  ) {}

  /** Start positioning next to `source`, or centered in the viewport when there is none. */
  start(source: Element | undefined): void {
    this.source = source;
    const view = this.host.ownerDocument.defaultView;
    if (!view) return;
    if (!this.running) {
      this.running = true;
      view.addEventListener('scroll', this.schedule, { capture: true, passive: true });
      view.addEventListener('resize', this.schedule);
      // The box can change size after it is shown (a web font arrives, the content changes).
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(this.schedule);
        this.resizeObserver.observe(this.host);
      }
    }
    this.update();
  }

  /** Stop, remove the listeners and the inline properties. */
  stop(): void {
    const view = this.host.ownerDocument.defaultView;
    if (this.running && view) {
      view.removeEventListener('scroll', this.schedule, { capture: true });
      view.removeEventListener('resize', this.schedule);
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    if (this.frame !== undefined && view) view.cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.running = false;
    this.source = undefined;
    for (const property of [TOP, LEFT, SCALE]) this.host.style.removeProperty(property);
  }

  private schedule = (): void => {
    const view = this.host.ownerDocument.defaultView;
    if (!view || this.frame !== undefined) return;
    this.frame = view.requestAnimationFrame(() => {
      this.frame = undefined;
      if (this.running) this.update();
    });
  };

  private update(): void {
    const { host } = this;
    const doc = host.ownerDocument;
    const view = doc.defaultView;
    if (!view) return;
    // Switch to script positioning before measuring. While `position-area` still applies, the box
    // is laid out inside the anchor's area, which can wrap its text, so its size would be wrong.
    if (!host.style.getPropertyValue(TOP)) {
      host.style.setProperty(TOP, '0px');
      host.style.setProperty(LEFT, '0px');
      host.style.setProperty(SCALE, '0');
    }
    const floating = host.getBoundingClientRect();
    const viewport = {
      width: doc.documentElement.clientWidth,
      height: doc.documentElement.clientHeight,
    };
    let top: number;
    let left: number;
    if (this.source && this.source.isConnected) {
      const rect = this.source.getBoundingClientRect();
      const offset = resolveLengthPx(
        host,
        `var(${this.options.offsetProperty}, ${this.options.defaultOffset})`,
      );
      const direction: AnchorDirection =
        view.getComputedStyle(host).direction === 'rtl' ? 'rtl' : 'ltr';
      ({ top, left } = computeAnchorPosition({
        anchor: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
        floating: { width: floating.width, height: floating.height },
        viewport,
        placement: this.options.placement(),
        offset,
        direction,
      }));
    } else {
      top = Math.max(0, (viewport.height - floating.height) / 2);
      left = Math.max(0, (viewport.width - floating.width) / 2);
    }
    host.style.setProperty(TOP, `${top}px`);
    host.style.setProperty(LEFT, `${left}px`);
    host.style.setProperty(SCALE, '0');
  }
}
