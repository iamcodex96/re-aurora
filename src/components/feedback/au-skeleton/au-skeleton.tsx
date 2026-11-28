import { Component, Element, Prop, h } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  SKELETON_ANIMATION,
  SKELETON_SHAPE,
  isSkeletonAnimation,
  isSkeletonShape,
  normalizeSkeletonLines,
  type SkeletonAnimation,
  type SkeletonShape,
} from './au-skeleton.constants';

/**
 * A decorative placeholder for content that is still loading: text bars (`lines`), a circle or a
 * rectangle, with a shimmer that is static under reduced motion. It is hidden from assistive
 * technology (the host always carries `aria-hidden="true"`, and never a role): the loading
 * semantics belong to the consumer's region (`aria-busy`) and to a message through `announce()`.
 */
@Component({
  tag: 'au-skeleton',
  styleUrl: 'au-skeleton.scss',
  shadow: true,
})
export class AuSkeleton {
  @Element() host!: HTMLElement;

  /** What the placeholder stands in for: `text` (lines), `circle` (an avatar) or `rect` (media or a card block). An unsupported value renders `text` and warns once. */
  @Prop({ reflect: true }) shape: SkeletonShape = SKELETON_SHAPE.text;

  /** The number of lines of a `text` skeleton, from 1 to 20; the last of several is shorter. Ignored for `circle` and `rect`. An invalid value renders one line (or twenty when too large) and warns once. */
  @Prop() lines: number = 1;

  /** `shimmer` moves a highlight across the bars; `none` is static. Reduced motion is always static. An unsupported value renders `shimmer` and warns once. */
  @Prop({ reflect: true }) animation: SkeletonAnimation = SKELETON_ANIMATION.shimmer;

  componentWillLoad(): void {
    this.syncHidden();
  }

  componentWillRender(): void {
    this.warnAboutProperties();
  }

  /**
   * The host is always decorative (SK-D2). Stencil diffs against the previous vnode, not the live
   * DOM, so `<Host aria-hidden>` would not undo a later consumer write; the attribute is written
   * imperatively after every render instead.
   */
  componentDidRender(): void {
    this.syncHidden();
  }

  private syncHidden(): void {
    this.host.setAttribute('aria-hidden', 'true');
  }

  private get safeShape(): SkeletonShape {
    return isSkeletonShape(this.shape) ? this.shape : SKELETON_SHAPE.text;
  }

  private get safeAnimation(): SkeletonAnimation {
    return isSkeletonAnimation(this.animation) ? this.animation : SKELETON_ANIMATION.shimmer;
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-skeleton:${key}`, `[au-skeleton] ${message}`);
  }

  private warnAboutProperties(): void {
    if (!isSkeletonShape(this.shape)) {
      this.warn(
        'shape',
        `Unsupported shape ${JSON.stringify(this.shape)}; it renders as "text". Use "text", "circle" or "rect".`,
      );
    }
    if (!isSkeletonAnimation(this.animation)) {
      this.warn(
        'animation',
        `Unsupported animation ${JSON.stringify(this.animation)}; it renders as "shimmer". Use "shimmer" or "none".`,
      );
    }
    // `lines` only means something for a text skeleton (SK-D4).
    if (this.safeShape === SKELETON_SHAPE.text && normalizeSkeletonLines(this.lines).invalid) {
      this.warn(
        'lines',
        `Unsupported lines ${JSON.stringify(this.lines)}; use an integer from 1 to 20. It renders as one line, or twenty when larger.`,
      );
    }
  }

  private renderLines() {
    const { lines } = normalizeSkeletonLines(this.lines);
    return Array.from({ length: lines }, (_, index) => {
      const last = lines > 1 && index === lines - 1;
      return (
        <span
          part={last ? 'line line-last' : 'line'}
          class={`skeleton__line${last ? ' skeleton__line--last' : ''}`}
        ></span>
      );
    });
  }

  render() {
    const shape = this.safeShape;
    const motion = this.safeAnimation === SKELETON_ANIMATION.none ? 'static' : 'shimmer';

    return (
      <span part="base" class={`skeleton skeleton--${shape} skeleton--${motion}`}>
        {shape === SKELETON_SHAPE.text && this.renderLines()}
      </span>
    );
  }
}
