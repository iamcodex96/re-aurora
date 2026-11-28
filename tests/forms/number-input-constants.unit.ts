import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  NUMBER_INPUT_DECREMENT_LABEL,
  NUMBER_INPUT_INCREMENT_LABEL,
  NUMBER_INPUT_SIZE,
  isNumberInputSize,
} from '../../src/components/forms/au-number-input/au-number-input.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the number input constants (spec phase5-step7, section 6.1)', () => {
  it('AC-7.NI1 When read, Then NUMBER_INPUT_SIZE is exactly small, medium and large', () => {
    expect(NUMBER_INPUT_SIZE).toEqual({ small: 'small', medium: 'medium', large: 'large' });
    expect(Object.keys(NUMBER_INPUT_SIZE)).toEqual(['small', 'medium', 'large']);
  });

  it('AC-7.NI1 When the default labels are read, Then they are Decrease and Increase', () => {
    expect(NUMBER_INPUT_DECREMENT_LABEL).toBe('Decrease');
    expect(NUMBER_INPUT_INCREMENT_LABEL).toBe('Increase');
  });

  it('AC-7.NI1 When the guard reads values, Then it accepts every member and rejects the rest', () => {
    for (const value of ['small', 'medium', 'large']) expect(isNumberInputSize(value)).toBe(true);
    for (const value of ['', 'Large', 'huge', undefined, null, 1]) {
      expect(isNumberInputSize(value), String(value)).toBe(false);
    }
  });

  it('AC-7.NI1 When the constants sidecar is read, Then it has no runtime relative import (literals only, X8)', () => {
    const source = readFileSync(
      resolve(root, 'src/components/forms/au-number-input/au-number-input.constants.ts'),
      'utf8',
    );
    const runtimeImports = source
      .split('\n')
      .filter((line) => /^\s*(import|export)\b.*\bfrom\s+['"]\./.test(line))
      .filter((line) => !/^\s*(import|export)\s+type\b/.test(line));
    expect(runtimeImports).toEqual([]);
  });
});
