// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  TABLE_DEFAULT_LABEL,
  TABLE_NUMERIC_ATTRIBUTE,
  TABLE_SIZE,
  TABLE_SORT_ATTRIBUTE,
  TABLE_SORT_DIRECTION,
  isTableSize,
  isTableSortDirection,
} from '../../src/components/data-display/au-table/au-table.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const REJECTED: unknown[] = ['', 'Ascending', 'none', undefined];

describe('Given the au-table constants module (spec phase5-step9-table, TB-D14)', () => {
  it('AC-9.TBU3 When read, Then the constants have exactly the documented values', () => {
    expect(TABLE_SIZE).toEqual({ small: 'small', medium: 'medium' });
    expect(TABLE_SORT_DIRECTION).toEqual({ ascending: 'ascending', descending: 'descending' });
    expect(TABLE_SORT_ATTRIBUTE).toBe('data-table-sort');
    expect(TABLE_NUMERIC_ATTRIBUTE).toBe('data-table-numeric');
    expect(TABLE_DEFAULT_LABEL).toBe('Table');
  });

  it('AC-9.TBU3 When the guards read values, Then they accept every value and reject the rest', () => {
    for (const value of Object.values(TABLE_SIZE)) expect(isTableSize(value)).toBe(true);
    for (const value of Object.values(TABLE_SORT_DIRECTION)) {
      expect(isTableSortDirection(value)).toBe(true);
    }
    for (const value of REJECTED) {
      expect(isTableSize(value)).toBe(false);
      expect(isTableSortDirection(value)).toBe(false);
    }
    expect(isTableSize('ascending')).toBe(false);
    expect(isTableSortDirection('small')).toBe(false);
  });

  it('AC-9.TBU3 When the file is read, Then it has no runtime relative import (DD-30)', () => {
    const source = readFileSync(
      join(root, 'src/components/data-display/au-table/au-table.constants.ts'),
      'utf8',
    );
    const runtimeImports = [
      ...source.matchAll(/^\s*import\s+(?!type\b)[^;]*from\s+['"](\.[^'"]*)['"]/gm),
    ];
    expect(runtimeImports).toEqual([]);
    expect(source).not.toMatch(/\bimport\(/);
  });
});
