import { describe, expect, it } from 'vitest';
import {
  DIALOG_PLACEMENT,
  isDialogPlacement,
} from '../../src/components/overlays/au-dialog/au-dialog.constants';

describe('Given the au-dialog placement constants', () => {
  it('AC-7.DRU1 Given isDialogPlacement, When called with each DIALOG_PLACEMENT value, Then it returns true and the values are center, start, end, top and bottom', () => {
    expect(Object.values(DIALOG_PLACEMENT)).toEqual(['center', 'start', 'end', 'top', 'bottom']);
    for (const value of Object.values(DIALOG_PLACEMENT)) {
      expect(isDialogPlacement(value)).toBe(true);
    }
  });

  it("AC-7.DRU1 Given isDialogPlacement, When called with 'left', '', 'Start' or undefined, Then it returns false", () => {
    for (const value of ['left', '', 'Start', undefined, null, 1]) {
      expect(isDialogPlacement(value)).toBe(false);
    }
  });
});
