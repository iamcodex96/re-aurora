import { describe, expect, it } from 'vitest';
import tokens from '../../src/foundations/tokens/tokens.json';
import {
  FONT_FAMILIES as PUBLIC_FONT_FAMILIES,
  LETTER_SPACINGS as PUBLIC_LETTER_SPACINGS,
  PADDING as PUBLIC_PADDING,
  MARGIN as PUBLIC_MARGIN,
  GAP as PUBLIC_GAP,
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
  SPACING_SCALE,
  BREAKPOINTS,
  BORDER_WIDTHS,
  BORDER_STYLES,
} from '../../src/foundations/tokens/tokens.generated.mjs';
import { PADDING, MARGIN, GAP } from '../../src/foundations/constants/constants.generated.mjs';

describe('Given the canonical design-token source', () => {
  it('When TypeScript tokens are generated, Then the public maps match the source values', () => {
    expect(SPACING).toEqual(tokens.spacing);
    expect(SPACING_SCALE).toEqual(tokens.spacingScale);
    expect(BREAKPOINTS).toEqual(tokens.breakpoints);
    expect(WIDTHS).toEqual(tokens.widths);
    expect(SIZES.medium).toBe(tokens.spacing.medium);
    expect(SIZES.medium).toBe('1rem');
    expect(Object.isFrozen(SIZES)).toBe(true);
    expect(Object.isFrozen(SPACING)).toBe(true);
    expect(PADDING.small).toBe('small');
    expect(GAP.medium).toBe('medium');
    expect(Object.isFrozen(GAP)).toBe(true);
    expect(PUBLIC_PADDING).toEqual(PADDING);
    expect(PUBLIC_MARGIN).toEqual(MARGIN);
    expect(PUBLIC_GAP).toEqual(GAP);
    expect(PADDING.none).toBe('none');
    expect(MARGIN.medium).toBe('medium');
    expect(MARGIN.auto).toBe('auto');
    expect(Object.isFrozen(PADDING)).toBe(true);
    expect(Object.isFrozen(MARGIN)).toBe(true);
    expect(RADII).toEqual(tokens.radii);
    expect(BORDER_WIDTHS).toEqual(tokens.borderWidths);
    expect(BORDER_STYLES).toEqual(tokens.borderStyles);
    expect(BORDER_WIDTHS['1']).toBe('1px');
    expect(BORDER_STYLES.dashed).toBe('dashed');
    expect(MOTION_DURATIONS).toEqual(tokens.motionDurations);
    expect(FONT_FAMILIES).toEqual(tokens.fontFamilies);
    expect(FONT_FAMILIES.heading).toContain('Montserrat');
    expect(FONT_FAMILIES.description).toContain('Lato');
    expect(FONT_FAMILIES.small).toContain('Lato');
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
