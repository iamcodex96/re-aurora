import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  SLIDER_ORIENTATION,
  isSliderOrientation,
} from '../../src/components/forms/au-slider/au-slider.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the slider constants (spec phase5-step7, section 2)', () => {
  it('AC-7.SL7 When read, Then SLIDER_ORIENTATION is exactly horizontal and vertical', () => {
    expect(SLIDER_ORIENTATION).toEqual({ horizontal: 'horizontal', vertical: 'vertical' });
    expect(Object.keys(SLIDER_ORIENTATION)).toEqual(['horizontal', 'vertical']);
  });

  it('AC-7.SL7 When the guard reads values, Then it accepts every member and rejects the rest', () => {
    expect(isSliderOrientation('horizontal')).toBe(true);
    expect(isSliderOrientation('vertical')).toBe(true);
    for (const value of ['', 'Vertical', 'sideways', undefined, null, 1]) {
      expect(isSliderOrientation(value), String(value)).toBe(false);
    }
  });

  it('AC-7.SL7 When the constants sidecar is read, Then it has no runtime relative import (literals only, X8)', () => {
    const source = readFileSync(
      resolve(root, 'src/components/forms/au-slider/au-slider.constants.ts'),
      'utf8',
    );
    const runtimeImports = source
      .split('\n')
      .filter((line) => /^\s*(import|export)\b.*\bfrom\s+['"]\./.test(line))
      .filter((line) => !/^\s*(import|export)\s+type\b/.test(line));
    expect(runtimeImports).toEqual([]);
  });
});
