import { describe, expect, it } from 'vitest';
import {
  ARIA_CURRENT,
  NEW_TAB_DEFAULT_LABEL,
  isNewTabTarget,
  normalizeAriaCurrent,
  resolveLinkRel,
} from '../../../src/shared/navigation';

describe('Given the shared navigation helper', () => {
  it('AC-5.N1 Given ARIA_CURRENT, Then it has exactly the six WAI-ARIA tokens', () => {
    expect(Object.values(ARIA_CURRENT).sort()).toEqual(
      ['date', 'location', 'page', 'step', 'time', 'true'].sort(),
    );
    expect(Object.keys(ARIA_CURRENT)).toHaveLength(6);
  });

  it('AC-5.N1 Given normalizeAriaCurrent, When called with each token, " PAGE " and "Location", Then it returns the lowercase token and invalid false', () => {
    for (const token of Object.values(ARIA_CURRENT)) {
      expect(normalizeAriaCurrent(token)).toEqual({ value: token, invalid: false });
    }
    expect(normalizeAriaCurrent(' PAGE ')).toEqual({ value: 'page', invalid: false });
    expect(normalizeAriaCurrent('Location')).toEqual({ value: 'location', invalid: false });
  });

  it('AC-5.N1 Given normalizeAriaCurrent, When called with an unset, empty or "false" value, Then it returns null and invalid false', () => {
    for (const value of [undefined, null, '', '  ', 'false', 'FALSE']) {
      expect(normalizeAriaCurrent(value)).toEqual({ value: null, invalid: false });
    }
  });

  it('AC-5.N1 Given normalizeAriaCurrent, When called with "yes", "pages" or 1, Then it returns null and invalid true', () => {
    for (const value of ['yes', 'pages', 1]) {
      expect(normalizeAriaCurrent(value)).toEqual({ value: null, invalid: true });
    }
  });

  it('AC-5.N2 Given isNewTabTarget, When called with _blank in any case or padding, Then it returns true', () => {
    for (const value of ['_blank', ' _BLANK ', '_Blank']) {
      expect(isNewTabTarget(value)).toBe(true);
    }
  });

  it('AC-5.N2 Given isNewTabTarget, When called with any other value, Then it returns false', () => {
    for (const value of ['_self', '_top', 'blank', '', undefined, 1]) {
      expect(isNewTabTarget(value)).toBe(false);
    }
  });

  it('AC-5.N3 Given resolveLinkRel, Then it merges consumer tokens with noopener noreferrer for a new tab only', () => {
    expect(resolveLinkRel(undefined, '_blank')).toBe('noopener noreferrer');
    expect(resolveLinkRel('author', '_blank')).toBe('author noopener noreferrer');
    expect(resolveLinkRel('NOREFERRER  author noreferrer', '_blank')).toBe(
      'noreferrer author noopener',
    );
    expect(resolveLinkRel('opener', '_blank')).toBe('opener noreferrer');
    expect(resolveLinkRel('author', '_self')).toBe('author');
    expect(resolveLinkRel('  ', undefined)).toBeNull();
    expect(resolveLinkRel(undefined, undefined)).toBeNull();
  });

  it('AC-5.N3 Given NEW_TAB_DEFAULT_LABEL, Then it is the default new-tab text', () => {
    expect(NEW_TAB_DEFAULT_LABEL).toBe('(opens in a new tab)');
  });
});
