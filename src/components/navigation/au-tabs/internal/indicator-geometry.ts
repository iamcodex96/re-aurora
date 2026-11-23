export interface GeometryRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface IndicatorGeometryInput {
  /** `getBoundingClientRect()` of the scroll container (`[part=nav]`). */
  container: GeometryRect;
  /** `scrollLeft` and `scrollTop` of the container (negative `scrollLeft` in Chromium RTL). */
  scroll: { left: number; top: number };
  rtl: boolean;
  /** `getBoundingClientRect()` of the selected tab. */
  tab: GeometryRect;
}

export interface IndicatorGeometry {
  inlineStart: number;
  blockStart: number;
  inlineSize: number;
  blockSize: number;
}

/**
 * The selected tab's rect in the scroll content's logical coordinates, relative to the container.
 * Inline-start is measured from the right edge in RTL. The scroll offset is added so the value
 * stays valid while the container scrolls (Chromium reports a negative `scrollLeft` in RTL, so
 * the scrolled distance is its negation).
 */
export function indicatorGeometry({
  container,
  scroll,
  rtl,
  tab,
}: IndicatorGeometryInput): IndicatorGeometry {
  const containerRight = container.left + container.width;
  const tabRight = tab.left + tab.width;
  return {
    inlineStart: rtl
      ? containerRight - tabRight - scroll.left
      : tab.left - container.left + scroll.left,
    blockStart: tab.top - container.top + scroll.top,
    inlineSize: tab.width,
    blockSize: tab.height,
  };
}
