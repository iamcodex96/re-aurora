import { execFileSync } from 'node:child_process';
import { compileString } from 'sass';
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
  CODE_FONT,
  CODE_SURFACE,
  ELEVATION_ROLES,
  FOCUS_RING,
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

describe('Given the focus ring, elevation and code token groups (AC-8.TK1)', () => {
  it('AC-8.TK1 Given tokens.json, When it is read, Then it has the four groups with the decided values', () => {
    expect(tokens.focusRing).toEqual({ width: '2px', offset: '2px' });
    expect(tokens.elevation).toEqual({ raised: 'sm', floating: 'md', overlay: 'lg' });
    expect(tokens.codeSurface).toEqual({
      surface: 'canvas',
      text: 'text',
      border: 'border',
      muted: 'text-muted',
    });
    expect(tokens.codeFont).toEqual({ family: 'mono', size: 'sm' });
  });

  it('AC-8.TK1 Given tokens.json, When references are resolved, Then every elevation value is a shadows key and every codeFont value is an existing key', () => {
    for (const shadow of Object.values(tokens.elevation)) {
      expect(Object.keys(tokens.shadows)).toContain(shadow);
    }
    expect(Object.keys(tokens.fontFamilies)).toContain(tokens.codeFont.family);
    expect(Object.keys(tokens.fontSizes)).toContain(tokens.codeFont.size);
  });

  it('AC-8.TK1 Given the generated TypeScript exports, When they are read, Then they equal the JSON groups and are frozen', () => {
    expect(FOCUS_RING).toEqual(tokens.focusRing);
    expect(ELEVATION_ROLES).toEqual(tokens.elevation);
    expect(CODE_SURFACE).toEqual(tokens.codeSurface);
    expect(CODE_FONT).toEqual(tokens.codeFont);
    for (const group of [FOCUS_RING, ELEVATION_ROLES, CODE_SURFACE, CODE_FONT]) {
      expect(Object.isFrozen(group)).toBe(true);
    }
  });

  it('AC-8.TK1 Given the generated Sass config, When its maps are read, Then they equal the JSON groups', () => {
    const result = compileString(
      `
        @use 'sass:map';
        @use 'sass:meta';
        @use 'src/foundations/tokens/config' as tokens;
        :root {
          --focus-ring: #{meta.inspect(tokens.$focus-ring)};
          --elevation: #{meta.inspect(tokens.$elevation-roles)};
          --code-surface: #{meta.inspect(tokens.$code-surface)};
          --code-font: #{meta.inspect(tokens.$code-font)};
        }
      `,
      { loadPaths: [process.cwd()] },
    ).css;
    const read = (name: string): Record<string, string> => {
      const match = new RegExp(`--${name}: \\(([^)]*)\\);`).exec(result);
      expect(match, `--${name} in ${result}`).not.toBeNull();
      return Object.fromEntries(
        (match?.[1] ?? '').split(',').map((pair) => {
          const [key, value] = pair.split(':').map((part) => part.trim());
          return [key, value];
        }),
      );
    };
    expect(read('focus-ring')).toEqual(tokens.focusRing);
    expect(read('elevation')).toEqual(tokens.elevation);
    expect(read('code-surface')).toEqual(tokens.codeSurface);
    expect(read('code-font')).toEqual(tokens.codeFont);
  });

  it('AC-8.TK1 When check:tokens runs, Then the generated Sass maps and TypeScript exports equal the JSON', () => {
    expect(() =>
      execFileSync('node', ['scripts/generate-tokens.mjs', '--check'], { stdio: 'pipe' }),
    ).not.toThrow();
  });
});
