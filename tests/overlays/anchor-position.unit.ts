import { describe, expect, it } from 'vitest';
import {
  computeAnchorPosition,
  VIEWPORT_GAP,
  type AnchorPositionInput,
} from '../../src/components/overlays/internal/anchor-position';

const BASE: AnchorPositionInput = {
  anchor: { top: 300, left: 400, width: 40, height: 20 },
  floating: { width: 200, height: 30 },
  viewport: { width: 1000, height: 700 },
  placement: 'bottom-start',
  offset: 8,
  direction: 'ltr',
};

const compute = (overrides: Partial<AnchorPositionInput>) =>
  computeAnchorPosition({ ...BASE, ...overrides });

describe('Given computeAnchorPosition', () => {
  it('AC-4.P2 When called for each of the eight placements, Then it returns the CSS-mode geometry shifted by the offset', () => {
    expect(compute({ placement: 'bottom-start' })).toEqual({
      top: 328,
      left: 400,
      placement: 'bottom-start',
    });
    expect(compute({ placement: 'bottom' })).toEqual({ top: 328, left: 320, placement: 'bottom' });
    expect(compute({ placement: 'bottom-end' })).toEqual({
      top: 328,
      left: 240,
      placement: 'bottom-end',
    });
    expect(compute({ placement: 'top-start' })).toEqual({
      top: 262,
      left: 400,
      placement: 'top-start',
    });
    expect(compute({ placement: 'top' })).toEqual({ top: 262, left: 320, placement: 'top' });
    expect(compute({ placement: 'top-end' })).toEqual({
      top: 262,
      left: 240,
      placement: 'top-end',
    });
    expect(compute({ placement: 'end' })).toEqual({ top: 295, left: 448, placement: 'end' });
    expect(compute({ placement: 'start' })).toEqual({ top: 295, left: 192, placement: 'start' });
  });

  it('AC-4.P3 When the preferred side does not fit and the opposite side has more room, Then it flips and reports the side used', () => {
    const result = compute({
      anchor: { top: 660, left: 400, width: 40, height: 20 },
      placement: 'bottom-start',
    });
    expect(result).toEqual({ top: 660 - 8 - 30, left: 400, placement: 'top-start' });
  });

  it('AC-4.P3 When neither side fits, Then the side with more room is used', () => {
    // A tall box: 600 high in a 700 high viewport, anchor a little below the middle.
    const below = compute({
      anchor: { top: 380, left: 400, width: 40, height: 20 },
      floating: { width: 200, height: 600 },
      placement: 'top',
    });
    expect(below.placement).toBe('top');

    const above = compute({
      anchor: { top: 320, left: 400, width: 40, height: 20 },
      floating: { width: 200, height: 600 },
      placement: 'top',
    });
    expect(above.placement).toBe('bottom');
  });

  it('AC-4.P3 When the preferred side fits, Then it never flips', () => {
    expect(compute({ placement: 'top' }).placement).toBe('top');
    expect(compute({ placement: 'bottom-end' }).placement).toBe('bottom-end');
  });

  it('AC-4.P4 When the box would overflow the inline end of the viewport, Then it shifts to stay inside the viewport gap', () => {
    const result = compute({
      anchor: { top: 300, left: 900, width: 40, height: 20 },
      placement: 'bottom-start',
    });
    expect(result.left).toBe(1000 - VIEWPORT_GAP - 200);
  });

  it('AC-4.P4 When the box would start before the viewport, Then left is never below the viewport gap', () => {
    const result = compute({
      anchor: { top: 300, left: 0, width: 40, height: 20 },
      placement: 'bottom-end',
    });
    expect(result.left).toBe(VIEWPORT_GAP);
    expect(VIEWPORT_GAP).toBe(8);
  });

  it('AC-4.P5 When the direction is rtl, Then start placements align to the anchor right edge and the start side is right of the anchor', () => {
    expect(compute({ direction: 'rtl', placement: 'bottom-start' }).left).toBe(440 - 200);
    expect(compute({ direction: 'rtl', placement: 'start' }).left).toBe(448);
    expect(compute({ direction: 'rtl', placement: 'end' }).left).toBe(192);
    expect(compute({ direction: 'rtl', placement: 'bottom-end' }).left).toBe(400);
  });
});
