import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  NAVBAR_COLLAPSE,
  NAVBAR_COLLAPSE_BREAKPOINTS,
  isNavbarCollapse,
} from '../../src/components/navigation/au-navbar/au-navbar.constants';
import { isCollapsed } from '../../src/components/navigation/au-navbar/internal/collapse';

const tokens = JSON.parse(
  readFileSync(new URL('../../src/foundations/tokens/tokens.json', import.meta.url), 'utf8'),
) as { breakpoints: Record<string, string | number> };

describe('Given the au-navbar constants', () => {
  it('AC-5.NBU1 Then each breakpoint equals the px number of tokens.json breakpoints', () => {
    for (const name of ['sm', 'md', 'lg', 'xl', 'xxl'] as const) {
      expect(NAVBAR_COLLAPSE_BREAKPOINTS[name], name).toBe(
        Number.parseFloat(String(tokens.breakpoints[name])),
      );
    }
    expect(NAVBAR_COLLAPSE_BREAKPOINTS.md).toBe(768);
  });

  it('AC-5.NBU1 When isNavbarCollapse gets a collapse value, Then it accepts the five breakpoints, always and never only', () => {
    for (const value of ['sm', 'md', 'lg', 'xl', 'xxl', 'always', 'never']) {
      expect(isNavbarCollapse(value), value).toBe(true);
    }
    for (const value of ['', 'MD', 'tablet', undefined, 1]) {
      expect(isNavbarCollapse(value), String(value)).toBe(false);
    }
    expect(Object.values(NAVBAR_COLLAPSE).sort()).toEqual(
      ['always', 'lg', 'md', 'never', 'sm', 'xl', 'xxl'].sort(),
    );
  });
});

describe('Given isCollapsed', () => {
  it('AC-5.NBU2 Then the collapse rule is strictly less than the threshold, always and never are constant, and an invalid value falls back to md', () => {
    expect(isCollapsed(767.98, 'md')).toBe(true);
    expect(isCollapsed(768, 'md')).toBe(false);
    expect(isCollapsed(991, 'lg')).toBe(true);
    expect(isCollapsed(0, 'never')).toBe(false);
    expect(isCollapsed(5000, 'always')).toBe(true);
    expect(isCollapsed(700, 'bogus')).toBe(true);
    expect(isCollapsed(800, 'bogus')).toBe(false);
  });
});
