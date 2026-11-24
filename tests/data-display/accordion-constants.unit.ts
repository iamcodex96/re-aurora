import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ACCORDION_DEFAULT_HEADING_LEVEL,
  ACCORDION_MODE,
  isAccordionMode,
  normalizeHeadingLevel,
} from '../../src/components/data-display/internal/accordion';
import * as publicConstants from '../../src/components/data-display/au-accordion/au-accordion.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the shared accordion module (spec phase5-step6-accordion, D12)', () => {
  it('AC-6.ADU1 When read, Then ACCORDION_MODE is exactly multiple and single', () => {
    expect(ACCORDION_MODE).toEqual({ multiple: 'multiple', single: 'single' });
    expect(Object.keys(ACCORDION_MODE)).toEqual(['multiple', 'single']);
  });

  it('AC-6.ADU1 When read, Then the default heading level is 3', () => {
    expect(ACCORDION_DEFAULT_HEADING_LEVEL).toBe(3);
  });

  it('AC-6.ADU1 When isAccordionMode reads values, Then it accepts both modes and rejects the rest', () => {
    for (const value of Object.values(ACCORDION_MODE)) expect(isAccordionMode(value)).toBe(true);
    for (const value of ['', 'Single', 'exclusive', undefined, null, 1]) {
      expect(isAccordionMode(value)).toBe(false);
    }
  });

  it('AC-6.ADU1 When normalizeHeadingLevel reads 1 to 6 or their numeric strings, Then it returns the number and valid true', () => {
    for (const level of [1, 2, 3, 4, 5, 6]) {
      expect(normalizeHeadingLevel(level)).toEqual({ level, valid: true });
    }
    expect(normalizeHeadingLevel('4')).toEqual({ level: 4, valid: true });
    expect(normalizeHeadingLevel('1')).toEqual({ level: 1, valid: true });
    expect(normalizeHeadingLevel('6')).toEqual({ level: 6, valid: true });
  });

  it('AC-6.ADU1 When normalizeHeadingLevel reads an out-of-range or malformed value, Then it returns 3 and valid false', () => {
    for (const value of [0, 7, 2.5, 'h3', '', Number.NaN, '7', '0', -1, {}, true]) {
      expect(normalizeHeadingLevel(value), String(value)).toEqual({ level: 3, valid: false });
    }
  });

  it('AC-6.ADU1 When normalizeHeadingLevel reads an unset value, Then it returns 3 and valid true', () => {
    expect(normalizeHeadingLevel(undefined)).toEqual({ level: 3, valid: true });
    expect(normalizeHeadingLevel(null)).toEqual({ level: 3, valid: true });
  });

  it('AC-6.ADU1 When the public constants module is read, Then its values equal the shared module and it has no runtime relative import', () => {
    expect(publicConstants.ACCORDION_MODE).toEqual(ACCORDION_MODE);
    expect(publicConstants.ACCORDION_DEFAULT_HEADING_LEVEL).toBe(ACCORDION_DEFAULT_HEADING_LEVEL);
    // The published sidecar (`./data-display/au-accordion/constants`) is loaded by Node as plain ESM,
    // where an extensionless relative import does not resolve: only `export type` may point away.
    const source = readFileSync(
      resolve(root, 'src/components/data-display/au-accordion/au-accordion.constants.ts'),
      'utf8',
    );
    const runtimeRelative = source
      .split('\n')
      .filter((line) => /\bfrom\s+['"]\./.test(line) && !/^\s*(export|import)\s+type\b/.test(line));
    expect(runtimeRelative).toEqual([]);
  });
});
