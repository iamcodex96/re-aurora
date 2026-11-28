import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  SPLITTER_DEFAULT_LABEL,
  SPLITTER_ORIENTATION,
  isSplitterOrientation,
} from '../../src/components/layout/au-splitter/au-splitter.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the splitter constants (spec phase5-step7, section 7.1)', () => {
  it('AC-7.SP1 When read, Then SPLITTER_ORIENTATION is exactly horizontal and vertical', () => {
    expect(SPLITTER_ORIENTATION).toEqual({ horizontal: 'horizontal', vertical: 'vertical' });
  });

  it('AC-7.SP1 When the default label is read, Then it is Resize panes', () => {
    expect(SPLITTER_DEFAULT_LABEL).toBe('Resize panes');
  });

  it('AC-7.SP1 When the guard reads values, Then it accepts every member and rejects the rest', () => {
    for (const value of ['horizontal', 'vertical']) expect(isSplitterOrientation(value)).toBe(true);
    for (const value of ['', 'Vertical', 'diagonal', undefined, null, 1]) {
      expect(isSplitterOrientation(value), String(value)).toBe(false);
    }
  });

  it('AC-7.SP1 When the constants sidecar is read, Then it has no runtime relative import (literals only, X8)', () => {
    const source = readFileSync(
      resolve(root, 'src/components/layout/au-splitter/au-splitter.constants.ts'),
      'utf8',
    );
    const runtimeImports = source
      .split('\n')
      .filter((line) => /^\s*(import|export)\b.*\bfrom\s+['"]\./.test(line))
      .filter((line) => !/^\s*(import|export)\s+type\b/.test(line));
    expect(runtimeImports).toEqual([]);
  });
});
