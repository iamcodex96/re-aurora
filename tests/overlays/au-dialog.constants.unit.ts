import { describe, expect, it } from 'vitest';
import {
  DIALOG_CLOSE_REASON,
  DIALOG_DEFAULT_CLOSE_LABEL,
  DIALOG_SIZE,
  DIALOG_SIZES,
  isDialogCloseReason,
  isDialogSize,
} from '../../src/components/overlays/au-dialog/au-dialog.constants';

const INVALID_VALUES: unknown[] = ['bogus', '', 'Medium', undefined, 1];

describe('Given au-dialog constants', () => {
  it('AC-4.D1 Given isDialogSize, When called with each DIALOG_SIZE value, Then it returns true', () => {
    for (const value of Object.values(DIALOG_SIZE)) {
      expect(isDialogSize(value)).toBe(true);
    }
    expect(Object.values(DIALOG_SIZE)).toEqual(['small', 'medium', 'large']);
    expect(DIALOG_SIZES).toBe(DIALOG_SIZE);
  });

  it('AC-4.D1 Given isDialogCloseReason, When called with each DIALOG_CLOSE_REASON value, Then it returns true', () => {
    for (const value of Object.values(DIALOG_CLOSE_REASON)) {
      expect(isDialogCloseReason(value)).toBe(true);
    }
  });

  it('AC-4.D1 Given DIALOG_CLOSE_REASON, Then it has exactly the values escape, close-button, backdrop and api', () => {
    expect(Object.values(DIALOG_CLOSE_REASON).sort()).toEqual(
      ['api', 'backdrop', 'close-button', 'escape'].sort(),
    );
    expect(DIALOG_CLOSE_REASON).toEqual({
      escape: 'escape',
      closeButton: 'close-button',
      backdrop: 'backdrop',
      api: 'api',
    });
  });

  it("AC-4.D1 Given isDialogSize, When called with 'bogus', '', 'Medium', undefined or 1, Then it returns false", () => {
    for (const value of INVALID_VALUES) {
      expect(isDialogSize(value)).toBe(false);
    }
  });

  it("AC-4.D1 Given isDialogCloseReason, When called with 'bogus', '', 'Medium', undefined or 1, Then it returns false", () => {
    for (const value of INVALID_VALUES) {
      expect(isDialogCloseReason(value)).toBe(false);
    }
  });

  it("AC-4.D1 Given the default close label, Then it is 'Close'", () => {
    expect(DIALOG_DEFAULT_CLOSE_LABEL).toBe('Close');
  });
});
