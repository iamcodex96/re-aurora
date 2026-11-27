import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  COMBOBOX_DEFAULT_LABELS,
  COMBOBOX_FILTER,
  COMBOBOX_SIZE,
  isComboboxFilter,
  isComboboxSize,
} from '../../src/components/forms/au-combobox/au-combobox.constants';
import { DEFAULT_RESULT_LABELS } from '../../src/components/forms/internal/combobox';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the combobox constants (spec phase5-step7, section 5.3)', () => {
  it('Constants (spec 5.3) When read, Then COMBOBOX_FILTER and COMBOBOX_SIZE hold exactly the documented values', () => {
    expect(Object.values(COMBOBOX_FILTER)).toEqual(['contains', 'starts-with', 'none']);
    expect(Object.values(COMBOBOX_SIZE)).toEqual(['small', 'medium', 'large']);
    expect(COMBOBOX_DEFAULT_LABELS).toEqual({
      results: '{count} results',
      oneResult: '1 result',
      noResults: 'No results',
      loading: 'Loading…',
    });
  });

  it('Constants (spec 5.3) When the guards read values, Then they accept every member and reject the rest', () => {
    for (const value of ['contains', 'starts-with', 'none']) {
      expect(isComboboxFilter(value)).toBe(true);
    }
    for (const value of ['small', 'medium', 'large']) expect(isComboboxSize(value)).toBe(true);
    for (const value of ['', 'Contains', 'fuzzy', undefined, null, 1]) {
      expect(isComboboxFilter(value), String(value)).toBe(false);
    }
    for (const value of ['', 'huge', undefined, null]) {
      expect(isComboboxSize(value), String(value)).toBe(false);
    }
  });

  it('Constants (X8) When the constants sidecar is read, Then it has no runtime relative import (literals only, X8)', () => {
    const source = readFileSync(
      resolve(root, 'src/components/forms/au-combobox/au-combobox.constants.ts'),
      'utf8',
    );
    const runtimeImports = source
      .split('\n')
      .filter((line) => /^\s*(import|export)\b.*\bfrom\s+['"]\./.test(line))
      .filter((line) => !/^\s*(import|export)\s+type\b/.test(line));
    expect(runtimeImports).toEqual([]);
  });

  it('Constants (X8) When the helper defaults are read, Then they equal the published default labels (the literals are duplicated on purpose)', () => {
    expect({ ...DEFAULT_RESULT_LABELS }).toEqual({ ...COMBOBOX_DEFAULT_LABELS });
  });
});
