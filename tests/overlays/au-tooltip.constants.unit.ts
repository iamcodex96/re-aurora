import { describe, expect, it } from 'vitest';
import { POPOVER_PLACEMENT } from '../../src/components/overlays/au-popover/au-popover.constants';
import {
  TOOLTIP_PLACEMENT,
  TOOLTIP_PLACEMENTS,
  isTooltipPlacement,
} from '../../src/components/overlays/au-tooltip/au-tooltip.constants';

describe('Given au-tooltip constants', () => {
  it('AC-4.T1 Given isTooltipPlacement, When called with each TOOLTIP_PLACEMENT value, Then it returns true', () => {
    for (const value of Object.values(TOOLTIP_PLACEMENT)) {
      expect(isTooltipPlacement(value)).toBe(true);
    }
    expect(TOOLTIP_PLACEMENTS).toBe(TOOLTIP_PLACEMENT);
  });

  it("AC-4.T1 Given isTooltipPlacement, When called with 'bogus', '', undefined or 1, Then it returns false", () => {
    for (const value of ['bogus', '', undefined, 1] as unknown[]) {
      expect(isTooltipPlacement(value)).toBe(false);
    }
  });

  it('AC-4.T1 Given TOOLTIP_PLACEMENT, Then it equals POPOVER_PLACEMENT value for value', () => {
    expect(TOOLTIP_PLACEMENT).toEqual(POPOVER_PLACEMENT);
  });
});
