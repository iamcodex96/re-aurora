import { describe, expect, it } from 'vitest';
import {
  BUTTON_ARIA_EXPANDED,
  BUTTON_ARIA_HASPOPUP,
  BUTTON_ARIA_PRESSED,
  normalizeAriaExpanded,
  normalizeAriaHasPopup,
  normalizeAriaPressed,
} from '../../src/components/actions/au-button/au-button.constants';

describe('Given the au-button ARIA normalizers', () => {
  it('AC-5.A1 Given the allowed-token constants, Then they list exactly the spec tokens', () => {
    expect(Object.values(BUTTON_ARIA_PRESSED).sort()).toEqual(['false', 'mixed', 'true']);
    expect(Object.values(BUTTON_ARIA_EXPANDED).sort()).toEqual(['false', 'true']);
    expect(Object.values(BUTTON_ARIA_HASPOPUP).sort()).toEqual(
      ['dialog', 'grid', 'listbox', 'menu', 'tree', 'true'].sort(),
    );
  });

  it('AC-5.A1 When called with every allowed token in mixed case with spaces, Then each returns the lowercase token', () => {
    for (const token of Object.values(BUTTON_ARIA_PRESSED)) {
      const mixed = ` ${token.charAt(0).toUpperCase()}${token.slice(1)} `;
      expect(normalizeAriaPressed(mixed)).toEqual({ value: token, invalid: false });
    }
    for (const token of Object.values(BUTTON_ARIA_EXPANDED)) {
      const mixed = ` ${token.toUpperCase()} `;
      expect(normalizeAriaExpanded(mixed)).toEqual({ value: token, invalid: false });
    }
    for (const token of Object.values(BUTTON_ARIA_HASPOPUP)) {
      const mixed = ` ${token.charAt(0).toUpperCase()}${token.slice(1)} `;
      expect(normalizeAriaHasPopup(mixed)).toEqual({ value: token, invalid: false });
    }
  });

  it('AC-5.A1 Pressed and expanded keep "false" as a value, and haspopup omits it', () => {
    expect(normalizeAriaPressed('false')).toEqual({ value: 'false', invalid: false });
    expect(normalizeAriaExpanded('FALSE')).toEqual({ value: 'false', invalid: false });
    expect(normalizeAriaHasPopup('false')).toEqual({ value: null, invalid: false });
  });

  it('AC-5.A1 When called with "" or undefined, Then they return null and invalid false', () => {
    for (const normalize of [normalizeAriaPressed, normalizeAriaExpanded, normalizeAriaHasPopup]) {
      expect(normalize('')).toEqual({ value: null, invalid: false });
      expect(normalize(undefined)).toEqual({ value: null, invalid: false });
    }
  });

  it('AC-5.A1 When called with "on" (each) or "popup" (haspopup), Then invalid is true', () => {
    for (const normalize of [normalizeAriaPressed, normalizeAriaExpanded, normalizeAriaHasPopup]) {
      expect(normalize('on')).toEqual({ value: null, invalid: true });
    }
    expect(normalizeAriaHasPopup('popup')).toEqual({ value: null, invalid: true });
  });
});
