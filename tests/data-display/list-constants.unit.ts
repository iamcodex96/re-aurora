// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LIST_SIZE, isListSize } from '../../src/components/data-display/au-list/au-list.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const REJECTED: unknown[] = ['', 'Small', 'large', undefined];

describe('Given the au-list constants module (spec phase5-step9-list, LS-D12)', () => {
  it('AC-9.LSU1 When read, Then LIST_SIZE is exactly small and medium', () => {
    expect(LIST_SIZE).toEqual({ small: 'small', medium: 'medium' });
  });

  it('AC-9.LSU1 When the guard reads values, Then it accepts both sizes and rejects the rest', () => {
    for (const value of Object.values(LIST_SIZE)) expect(isListSize(value)).toBe(true);
    for (const value of REJECTED) expect(isListSize(value)).toBe(false);
  });

  it('AC-9.LSU1 When the file is read, Then it has no runtime relative import (DD-30)', () => {
    const source = readFileSync(
      join(root, 'src/components/data-display/au-list/au-list.constants.ts'),
      'utf8',
    );
    const runtimeImports = [
      ...source.matchAll(/^\s*import\s+(?!type\b)[^;]*from\s+['"](\.[^'"]*)['"]/gm),
    ];
    expect(runtimeImports).toEqual([]);
    expect(source).not.toMatch(/\bimport\(/);
  });
});
