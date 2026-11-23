import { describe, expect, it } from 'vitest';
import { ALERT_VARIANT } from '../../src/components/feedback/au-alert/au-alert.constants';
import {
  TOAST_DISMISS_REASON,
  TOAST_LIVE,
  TOAST_REGION_PLACEMENT,
  TOAST_VARIANT,
  isToastDismissReason,
  isToastLive,
  isToastRegionPlacement,
  isToastVariant,
} from '../../src/components/feedback/au-toast/au-toast.constants';

const INVALID_VALUES: unknown[] = ['bogus', '', 'Info', undefined, 1];

const GUARDS = [
  ['isToastVariant', isToastVariant, TOAST_VARIANT],
  ['isToastLive', isToastLive, TOAST_LIVE],
  ['isToastDismissReason', isToastDismissReason, TOAST_DISMISS_REASON],
  ['isToastRegionPlacement', isToastRegionPlacement, TOAST_REGION_PLACEMENT],
] as const;

describe('Given au-toast constants', () => {
  for (const [name, guard, values] of GUARDS) {
    it(`AC-4.Q1 Given ${name}, When called with each value of its constant, Then it returns true`, () => {
      for (const value of Object.values(values)) {
        expect(guard(value)).toBe(true);
      }
    });

    it(`AC-4.Q1 Given ${name}, When called with 'bogus', '', 'Info', undefined or 1, Then it returns false`, () => {
      for (const value of INVALID_VALUES) {
        expect(guard(value)).toBe(false);
      }
    });
  }

  it('AC-4.Q1 Given TOAST_DISMISS_REASON, Then it has exactly dismiss-button, timeout and action', () => {
    expect(Object.values(TOAST_DISMISS_REASON).sort()).toEqual(
      ['action', 'dismiss-button', 'timeout'].sort(),
    );
  });

  it('AC-4.Q1 Given TOAST_LIVE, Then it has exactly polite and assertive', () => {
    expect(Object.values(TOAST_LIVE).sort()).toEqual(['assertive', 'polite']);
  });

  it('AC-4.Q1 Given TOAST_REGION_PLACEMENT, Then it has exactly the six placements', () => {
    expect(Object.values(TOAST_REGION_PLACEMENT).sort()).toEqual(
      ['bottom-center', 'bottom-end', 'bottom-start', 'top-center', 'top-end', 'top-start'].sort(),
    );
  });

  it('AC-4.Q1 Given TOAST_VARIANT, Then it equals ALERT_VARIANT value for value', () => {
    expect(TOAST_VARIANT).toEqual(ALERT_VARIANT);
    expect(Object.values(TOAST_VARIANT)).toEqual(['info', 'success', 'warning', 'danger']);
  });
});
