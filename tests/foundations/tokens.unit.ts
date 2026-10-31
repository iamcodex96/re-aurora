import { describe, expect, it } from 'vitest';
import tokens from '../../src/foundations/tokens/tokens.json';
import {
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
  });

  it('When a consumer reads motion durations, Then long is expressed in milliseconds', () => {
    expect(MOTION_DURATIONS.long).toBe(1000);
  });
});
