import { describe, expect, it } from 'vitest';
import tokens from '../../src/foundations/tokens/tokens.json';
import source from '../../src/foundations/constants/constants.json';
import {
  ALIGNMENT,
  COLOR,
  COLORS,
  ELEVATION,
  GAP,
  JUSTIFICATION,
  MARGIN,
  ORIENTATION,
  PADDING,
  PLACEMENT,
  POSITION,
  RADIUS,
  SIZE,
} from '../../src/foundations/constants/constants.generated.mjs';
import { resolveSize } from '../../src/foundations/constants/resolve-size';
import { RADII, SHADOWS } from '../../src/foundations/tokens/tokens.generated.mjs';
import {
  ALIGNMENT as PUBLIC_ALIGNMENT,
  COLOR as PUBLIC_COLOR,
  COLORS as PUBLIC_COLORS,
  ELEVATION as PUBLIC_ELEVATION,
  GAP as PUBLIC_GAP,
  JUSTIFICATION as PUBLIC_JUSTIFICATION,
  MARGIN as PUBLIC_MARGIN,
  ORIENTATION as PUBLIC_ORIENTATION,
  PADDING as PUBLIC_PADDING,
  PLACEMENT as PUBLIC_PLACEMENT,
  POSITION as PUBLIC_POSITION,
  RADIUS as PUBLIC_RADIUS,
  SIZE as PUBLIC_SIZE,
} from '../../src/index';

describe('Given Aurora shared semantic constants', () => {
  it('When the generated enums are read, Then they match the canonical constants source', () => {
    expect(SIZE).toEqual(source.size);
    expect(PUBLIC_SIZE).toEqual(SIZE);
    expect(ALIGNMENT).toEqual(source.alignment);
    expect(PUBLIC_ALIGNMENT).toEqual(ALIGNMENT);
    expect(JUSTIFICATION).toEqual(source.justification);
    expect(PUBLIC_JUSTIFICATION).toEqual(JUSTIFICATION);
    expect(ORIENTATION).toEqual(source.orientation);
    expect(PUBLIC_ORIENTATION).toEqual(ORIENTATION);
    expect(POSITION).toEqual(source.position);
    expect(PUBLIC_POSITION).toEqual(POSITION);
    expect(PLACEMENT).toEqual(source.placement);
    expect(PUBLIC_PLACEMENT).toEqual(PLACEMENT);
    expect(COLOR).toEqual(source.color);
    expect(PUBLIC_COLOR).toEqual(COLOR);
    expect(COLORS.accent).toBe('var(--aurora-color-primary)');
    expect(PUBLIC_COLORS).toEqual(COLORS);
    expect(
      Object.values([
        SIZE,
        ALIGNMENT,
        JUSTIFICATION,
        ORIENTATION,
        POSITION,
        PLACEMENT,
        COLOR,
        COLORS,
      ]).every(Object.isFrozen),
    ).toBe(true);
  });

  it('When spacing presets are generated, Then padding, margin and gap share the canonical spacing keys', () => {
    const spacingKeys = Object.keys(tokens.spacing);
    expect(Object.keys(PADDING)).toEqual(['none', ...spacingKeys]);
    expect(Object.keys(GAP)).toEqual(['none', ...spacingKeys]);
    expect(Object.keys(MARGIN)).toEqual(['none', 'auto', ...spacingKeys]);
    expect(PADDING.small).toBe('small');
    expect(MARGIN.auto).toBe('auto');
    expect(GAP.extraLarge).toBe('extraLarge');
    expect(PUBLIC_GAP).toEqual(GAP);
    expect(PUBLIC_PADDING).toEqual(PADDING);
    expect(PUBLIC_MARGIN).toEqual(MARGIN);
    expect(Object.isFrozen(PADDING)).toBe(true);
    expect(Object.isFrozen(MARGIN)).toBe(true);
    expect(Object.isFrozen(GAP)).toBe(true);
  });

  it('When radius and elevation aliases are used, Then they point to existing design tokens', () => {
    expect(RADIUS.small).toBe('sm');
    expect(PUBLIC_RADIUS).toEqual(RADIUS);
    expect(PUBLIC_ELEVATION).toEqual(ELEVATION);
    expect(RADIUS.full).toBe('pill');
    expect(RADII[RADIUS.small]).toBe('0.25rem');
    expect(ELEVATION.low).toBe('sm');
    expect(SHADOWS[ELEVATION.low]).toContain('1px');
    expect(Object.isFrozen(RADIUS)).toBe(true);
    expect(Object.isFrozen(ELEVATION)).toBe(true);
  });

  it('When a component supports only a subset of sizes, Then unsupported values use its explicit fallback', () => {
    const badgeSizes = [SIZE.small, SIZE.medium] as const;
    expect(resolveSize(SIZE.small, badgeSizes, SIZE.medium)).toBe(SIZE.small);
    expect(resolveSize(SIZE.extraLarge, badgeSizes, SIZE.medium)).toBe(SIZE.medium);
    expect(resolveSize(undefined, badgeSizes, SIZE.medium)).toBe(SIZE.medium);
  });

  it('When layout constants are used, Then they expose CSS-compatible values', () => {
    expect(ALIGNMENT.stretch).toBe('stretch');
    expect(JUSTIFICATION.between).toBe('space-between');
    expect(ORIENTATION.vertical).toBe('vertical');
    expect(POSITION.sticky).toBe('sticky');
    expect(PLACEMENT.top).toBe('top');
  });
});
