import { describe, expect, it } from 'vitest';
import {
  ALERT_DEFAULT_DISMISS_LABEL,
  ALERT_LIVE,
  ALERT_VARIANT,
  ALERT_VARIANTS,
  isAlertLive,
  isAlertVariant,
} from '../../src/components/feedback/au-alert/au-alert.constants';

const INVALID_VALUES: unknown[] = ['bogus', '', 'Info', undefined, 1];

describe('Given au-alert constants', () => {
  it('AC-3.A1 Given isAlertVariant, When called with each ALERT_VARIANT value, Then it returns true', () => {
    for (const value of Object.values(ALERT_VARIANT)) {
      expect(isAlertVariant(value)).toBe(true);
    }
    expect(Object.values(ALERT_VARIANT)).toEqual(['info', 'success', 'warning', 'danger']);
    expect(ALERT_VARIANTS).toBe(ALERT_VARIANT);
  });

  it('AC-3.A1 Given isAlertLive, When called with each ALERT_LIVE value, Then it returns true', () => {
    for (const value of Object.values(ALERT_LIVE)) {
      expect(isAlertLive(value)).toBe(true);
    }
    expect(Object.values(ALERT_LIVE)).toEqual(['polite', 'assertive', 'off']);
  });

  it("AC-3.A1 Given isAlertVariant, When called with 'bogus', '', 'Info', undefined or 1, Then it returns false", () => {
    for (const value of INVALID_VALUES) {
      expect(isAlertVariant(value)).toBe(false);
    }
  });

  it("AC-3.A1 Given isAlertLive, When called with 'bogus', '', 'Info', undefined or 1, Then it returns false", () => {
    for (const value of INVALID_VALUES) {
      expect(isAlertLive(value)).toBe(false);
    }
  });

  it("AC-3.A1 Given the default dismiss label, Then it is 'Dismiss'", () => {
    expect(ALERT_DEFAULT_DISMISS_LABEL).toBe('Dismiss');
  });
});
