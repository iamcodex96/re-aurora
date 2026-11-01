import { describe, expect, it } from 'vitest';
import tokens from '../../src/foundations/tokens/tokens.json';
import {
  FONT_FAMILIES as PUBLIC_FONT_FAMILIES,
  LETTER_SPACINGS as PUBLIC_LETTER_SPACINGS,
} from '../../src/index';
import {
  FONT_FAMILIES,
  FONT_SIZES,
  FONT_WEIGHTS,
  LETTER_SPACINGS,
  LINE_HEIGHTS,
  MOTION_DURATIONS,
  RADII,
  SIZES,
  WIDTHS,
  SPACING,
} from '../../src/foundations/tokens/tokens.generated.mjs';

describe('Given the canonical design-token source', () => {
  it('When TypeScript tokens are generated, Then the public maps match the source values', () => {
    expect(SPACING).toEqual(tokens.spacing);
    expect(WIDTHS).toEqual(tokens.widths);
    expect(SIZES.medium).toBe(tokens.spacing.medium);
    expect(SIZES.medium).toBe('1rem');
    expect(Object.isFrozen(SIZES)).toBe(true);
    expect(Object.isFrozen(SPACING)).toBe(true);
    expect(RADII).toEqual(tokens.radii);
    expect(MOTION_DURATIONS).toEqual(tokens.motionDurations);
    expect(FONT_FAMILIES).toEqual(tokens.fontFamilies);
    expect(LETTER_SPACINGS).toEqual(tokens.letterSpacings);
    expect(FONT_SIZES).toEqual(tokens.fontSizes);
    expect(FONT_WEIGHTS).toEqual(tokens.fontWeights);
    expect(LINE_HEIGHTS).toEqual(tokens.lineHeights);
    expect(FONT_SIZES['3xl']).toBe('1.875rem');
    expect(FONT_SIZES['4xl']).toBe('2.25rem');
    expect(Object.isFrozen(FONT_FAMILIES)).toBe(true);
    expect(PUBLIC_FONT_FAMILIES).toEqual(FONT_FAMILIES);
    expect(PUBLIC_LETTER_SPACINGS).toEqual(LETTER_SPACINGS);
  });

  it('When a consumer reads motion durations, Then long is expressed in milliseconds', () => {
    expect(MOTION_DURATIONS.long).toBe(1000);
  });
});
