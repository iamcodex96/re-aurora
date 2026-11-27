/**
 * Pure positioning for overlays when CSS anchor positioning is not available (spec C14). It places
 * a box next to an anchor rectangle on one of eight placements, flips to the opposite side when
 * the preferred side does not fit, and shifts along the cross axis to stay inside the viewport.
 * It implements the same geometry as the CSS mode (`position-area`), so both modes agree.
 */

export type AnchorPlacement =
  'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end' | 'start' | 'end';

export type AnchorDirection = 'ltr' | 'rtl';

/** The smallest distance kept between the box and the viewport edge, in pixels. */
export const VIEWPORT_GAP = 8;

export interface AnchorRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface AnchorSize {
  width: number;
  height: number;
}

export interface AnchorPositionInput {
  anchor: AnchorRect;
  floating: AnchorSize;
  viewport: AnchorSize;
  placement: AnchorPlacement;
  /** The gap between the anchor and the box, in pixels. */
  offset: number;
  direction: AnchorDirection;
}

export interface AnchorPositionResult {
  top: number;
  left: number;
  /** The placement actually used, after a flip. */
  placement: AnchorPlacement;
}

type Side = 'top' | 'bottom' | 'start' | 'end';
type Align = 'start' | 'center' | 'end';

const OPPOSITE_SIDE: Record<Side, Side> = {
  top: 'bottom',
  bottom: 'top',
  start: 'end',
  end: 'start',
};

const split = (placement: AnchorPlacement): { side: Side; align: Align } => {
  const [side, align] = placement.split('-') as [Side, Align | undefined];
  return { side, align: align ?? 'center' };
};

const join = (side: Side, align: Align): AnchorPlacement =>
  (align === 'center' ? side : `${side}-${align}`) as AnchorPlacement;

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, Math.max(min, max)));

/** Room on a side of the anchor, inside the viewport gap. */
function room(input: AnchorPositionInput, side: Side): number {
  const { anchor, viewport, direction } = input;
  const physical = physicalSide(side, direction);
  switch (physical) {
    case 'top':
      return anchor.top - VIEWPORT_GAP;
    case 'bottom':
      return viewport.height - (anchor.top + anchor.height) - VIEWPORT_GAP;
    case 'left':
      return anchor.left - VIEWPORT_GAP;
    default:
      return viewport.width - (anchor.left + anchor.width) - VIEWPORT_GAP;
  }
}

function physicalSide(side: Side, direction: AnchorDirection): 'top' | 'bottom' | 'left' | 'right' {
  if (side === 'top' || side === 'bottom') return side;
  const startIsLeft = direction === 'ltr';
  if (side === 'start') return startIsLeft ? 'left' : 'right';
  return startIsLeft ? 'right' : 'left';
}

const needed = (input: AnchorPositionInput, side: Side): number =>
  (side === 'top' || side === 'bottom' ? input.floating.height : input.floating.width) +
  input.offset;

/** The unclamped position of the box for one placement. */
function place(
  input: AnchorPositionInput,
  placement: AnchorPlacement,
): { top: number; left: number } {
  const { anchor, floating, offset, direction } = input;
  const { side, align } = split(placement);
  const physical = physicalSide(side, direction);
  const rtl = direction === 'rtl';

  if (physical === 'top' || physical === 'bottom') {
    const top =
      physical === 'top'
        ? anchor.top - offset - floating.height
        : anchor.top + anchor.height + offset;
    // Inline alignment: `start` hugs the inline-start edge of the anchor.
    const alignLeft = align === 'start' ? !rtl : align === 'end' ? rtl : null;
    let left: number;
    if (alignLeft === null) left = anchor.left + anchor.width / 2 - floating.width / 2;
    else if (alignLeft) left = anchor.left;
    else left = anchor.left + anchor.width - floating.width;
    return { top, left };
  }

  const left =
    physical === 'left'
      ? anchor.left - offset - floating.width
      : anchor.left + anchor.width + offset;
  return { top: anchor.top + anchor.height / 2 - floating.height / 2, left };
}

/**
 * Compute the top-left corner of a floating box.
 *
 * It flips to the opposite side when the preferred side does not fit and the opposite side has more
 * room (when neither fits, the side with more room is used). It then shifts along the cross axis so
 * that the box stays at least `VIEWPORT_GAP` inside the viewport.
 */
export function computeAnchorPosition(input: AnchorPositionInput): AnchorPositionResult {
  const { side, align } = split(input.placement);
  let used = side;
  if (room(input, side) < needed(input, side)) {
    const opposite = OPPOSITE_SIDE[side];
    if (room(input, opposite) > room(input, side)) used = opposite;
  }
  const placement = join(used, align);
  const raw = place(input, placement);
  const { viewport, floating } = input;
  const vertical = used === 'top' || used === 'bottom';
  return {
    // Only the cross axis shifts: the gap to the anchor on the main axis is never given up.
    top: vertical
      ? raw.top
      : clamp(raw.top, VIEWPORT_GAP, viewport.height - VIEWPORT_GAP - floating.height),
    left: vertical
      ? clamp(raw.left, VIEWPORT_GAP, viewport.width - VIEWPORT_GAP - floating.width)
      : raw.left,
    placement,
  };
}
