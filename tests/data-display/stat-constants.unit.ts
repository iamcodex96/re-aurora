// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  STAT_DEFAULT_LABELS,
  STAT_INTENT,
  STAT_LIVE,
  STAT_SIZE,
  STAT_TREND,
  STAT_TREND_ICON,
  isStatIntent,
  isStatLive,
  isStatSize,
  isStatTrend,
} from '../../src/components/data-display/au-stat/au-stat.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** The key pattern of AC-8.IC6 (tests/foundations/icon-resolution.unit.ts), read as source text. */
const KEY_PATTERN = /^\s*(?:'([a-z0-9-]+)'|([a-z0-9]+))\s*:\s*\(\)\s*=>\s*import\('([^']+)'\)/gm;
const coreKeys = (): string[] =>
  [
    ...readFileSync(join(root, 'src/components/primitives/au-icon/core-icons.ts'), 'utf8').matchAll(
      KEY_PATTERN,
    ),
  ].map((match) => match[1] ?? match[2] ?? '');

const REJECTED: unknown[] = ['', 'Up', 'assertive', undefined];

describe('Given the au-stat constants module (spec phase5-step9-stat, ST-D17)', () => {
  it('AC-9.STU2 When read, Then STAT_SIZE, STAT_TREND, STAT_INTENT and STAT_LIVE are exactly their literals', () => {
    expect(STAT_SIZE).toEqual({ small: 'small', medium: 'medium', large: 'large' });
    expect(STAT_TREND).toEqual({ up: 'up', down: 'down', flat: 'flat' });
    expect(STAT_INTENT).toEqual({ neutral: 'neutral', success: 'success', danger: 'danger' });
    expect(STAT_LIVE).toEqual({ off: 'off', polite: 'polite' });
  });

  it('AC-9.STU2 When read, Then the default labels are Up, Down, Unchanged and No data', () => {
    expect(STAT_DEFAULT_LABELS).toEqual({
      up: 'Up',
      down: 'Down',
      flat: 'Unchanged',
      empty: 'No data',
    });
  });

  it('AC-9.STU2 When read, Then the trend icons are trending-up, trending-down and minus, each a core icon key', () => {
    expect(STAT_TREND_ICON).toEqual({ up: 'trending-up', down: 'trending-down', flat: 'minus' });
    const keys = coreKeys();
    expect(keys.length).toBeGreaterThan(0);
    for (const icon of Object.values(STAT_TREND_ICON)) expect(keys).toContain(icon);
  });

  it('AC-9.STU2 When the guards read values, Then each accepts every value and rejects the rest', () => {
    for (const value of Object.values(STAT_SIZE)) expect(isStatSize(value)).toBe(true);
    for (const value of Object.values(STAT_TREND)) expect(isStatTrend(value)).toBe(true);
    for (const value of Object.values(STAT_INTENT)) expect(isStatIntent(value)).toBe(true);
    for (const value of Object.values(STAT_LIVE)) expect(isStatLive(value)).toBe(true);
    for (const value of REJECTED) {
      expect(isStatSize(value)).toBe(false);
      expect(isStatTrend(value)).toBe(false);
      expect(isStatIntent(value)).toBe(false);
      expect(isStatLive(value)).toBe(false);
    }
  });
});
