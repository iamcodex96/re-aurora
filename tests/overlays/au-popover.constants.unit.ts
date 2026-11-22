import { describe, expect, it } from 'vitest';
import {
  POPOVER_CLOSE_REASON,
  POPOVER_PLACEMENT,
  POPOVER_PLACEMENTS,
  isPopoverCloseReason,
  isPopoverPlacement,
} from '../../src/components/overlays/au-popover/au-popover.constants';

const INVALID_VALUES: unknown[] = ['bogus', '', 'Top', undefined, 1];

describe('Given au-popover constants', () => {
  it('AC-4.P1 Given isPopoverPlacement, When called with each POPOVER_PLACEMENT value, Then it returns true', () => {
    for (const value of Object.values(POPOVER_PLACEMENT)) {
      expect(isPopoverPlacement(value)).toBe(true);
    }
    expect(POPOVER_PLACEMENTS).toBe(POPOVER_PLACEMENT);
  });

  it('AC-4.P1 Given POPOVER_PLACEMENT, Then it has exactly the eight placements', () => {
    expect(Object.values(POPOVER_PLACEMENT).sort()).toEqual(
      [
        'bottom',
        'bottom-end',
        'bottom-start',
        'end',
        'start',
        'top',
        'top-end',
        'top-start',
      ].sort(),
    );
  });

  it('AC-4.P1 Given isPopoverCloseReason, When called with each POPOVER_CLOSE_REASON value, Then it returns true', () => {
    for (const value of Object.values(POPOVER_CLOSE_REASON)) {
      expect(isPopoverCloseReason(value)).toBe(true);
    }
  });

  it('AC-4.P1 Given POPOVER_CLOSE_REASON, Then it has exactly escape, light-dismiss, trigger and api', () => {
    expect(POPOVER_CLOSE_REASON).toEqual({
      escape: 'escape',
      lightDismiss: 'light-dismiss',
      trigger: 'trigger',
      api: 'api',
    });
  });

  it("AC-4.P1 Given the guards, When called with 'bogus', '', 'Top', undefined or 1, Then they return false", () => {
    for (const value of INVALID_VALUES) {
      expect(isPopoverPlacement(value)).toBe(false);
      expect(isPopoverCloseReason(value)).toBe(false);
    }
  });
});
