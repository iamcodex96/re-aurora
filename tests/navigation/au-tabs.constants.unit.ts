import { describe, expect, it } from 'vitest';
import {
  TABS_ACTIVATIONS,
  TABS_ORIENTATIONS,
  isTabsActivation,
  isTabsOrientation,
} from '../../src/components/navigation/au-tabs/au-tabs.constants';

describe('Given the au-tabs constants', () => {
  it("AC-5.TBU1 When isTabsOrientation is called with 'horizontal' or 'vertical', Then it returns true", () => {
    expect(isTabsOrientation('horizontal')).toBe(true);
    expect(isTabsOrientation('vertical')).toBe(true);
    expect(isTabsOrientation(TABS_ORIENTATIONS.horizontal)).toBe(true);
    expect(isTabsOrientation(TABS_ORIENTATIONS.vertical)).toBe(true);
  });

  it("AC-5.TBU1 When isTabsActivation is called with 'manual' or 'automatic', Then it returns true", () => {
    expect(isTabsActivation('manual')).toBe(true);
    expect(isTabsActivation('automatic')).toBe(true);
    expect(isTabsActivation(TABS_ACTIVATIONS.manual)).toBe(true);
    expect(isTabsActivation(TABS_ACTIVATIONS.automatic)).toBe(true);
  });

  it("AC-5.TBU1 When either guard is called with 'diagonal', '', undefined or 1, Then it returns false", () => {
    for (const value of ['diagonal', '', undefined, 1]) {
      expect(isTabsOrientation(value), `orientation ${String(value)}`).toBe(false);
      expect(isTabsActivation(value), `activation ${String(value)}`).toBe(false);
    }
    // The two vocabularies do not overlap.
    expect(isTabsOrientation('manual')).toBe(false);
    expect(isTabsActivation('vertical')).toBe(false);
  });
});
