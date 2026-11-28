// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  PROGRESS_DEFAULT_MAX,
  PROGRESS_SIZE,
  formatProgressPercent,
  isProgressSize,
  resolveProgress,
} from '../../src/components/feedback/au-progress/au-progress.constants';

describe('Given the au-progress constants (spec phase5-step9-progress-spinner, PG-D17)', () => {
  it('AC-9.PGU1 When the module is imported, Then the sizes and the default maximum are exactly as specified', () => {
    expect(PROGRESS_SIZE).toEqual({ small: 'small', medium: 'medium' });
    expect(PROGRESS_DEFAULT_MAX).toBe(100);
  });

  it('AC-9.PGU1 When isProgressSize reads every value, Then it accepts small and medium and rejects empty, wrong case, unknown and undefined', () => {
    expect(isProgressSize('small')).toBe(true);
    expect(isProgressSize('medium')).toBe(true);
    for (const value of ['', 'Small', 'large', undefined]) {
      expect(isProgressSize(value), String(value)).toBe(false);
    }
  });
});

describe('Given resolveProgress (spec phase5-step9-progress-spinner, PG-D5 and PG-D6)', () => {
  it('AC-9.PGU2 When called with (40, 100), Then it is determinate with the ratio 0.4', () => {
    expect(resolveProgress(40, 100)).toEqual({
      indeterminate: false,
      value: 40,
      max: 100,
      ratio: 0.4,
      invalidMax: false,
    });
  });

  it('AC-9.PGU2 When the value is outside the range, Then it is clamped to 0 or the maximum', () => {
    expect(resolveProgress(150, 100)).toMatchObject({ value: 100, ratio: 1, indeterminate: false });
    expect(resolveProgress(-5, 100)).toMatchObject({ value: 0, ratio: 0, indeterminate: false });
  });

  it('AC-9.PGU2 When called with (3, 4), Then the ratio is 0.75', () => {
    expect(resolveProgress(3, 4)).toMatchObject({ value: 3, max: 4, ratio: 0.75 });
  });

  it('AC-9.PGU2 When the value is undefined, null, empty, NaN or Infinity, Then it is indeterminate with no value and no ratio', () => {
    for (const value of [undefined, null, '', Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(resolveProgress(value, 100), String(value)).toMatchObject({
        indeterminate: true,
        value: null,
        ratio: null,
        max: 100,
        invalidMax: false,
      });
    }
  });

  it('AC-9.PGU2 When the maximum is 0, -1 or NaN, Then it falls back to 100, is flagged invalid and keeps the ratio 0.4', () => {
    for (const max of [0, -1, Number.NaN]) {
      expect(resolveProgress(40, max), String(max)).toEqual({
        indeterminate: false,
        value: 40,
        max: 100,
        ratio: 0.4,
        invalidMax: true,
      });
    }
  });

  it('AC-9.PGU2 When the maximum is undefined or null (a removed attribute), Then it is 100 and not flagged invalid', () => {
    for (const max of [undefined, null]) {
      expect(resolveProgress(40, max), String(max)).toMatchObject({
        max: 100,
        invalidMax: false,
        ratio: 0.4,
      });
    }
  });
});

describe('Given formatProgressPercent (spec phase5-step9-progress-spinner, PG-D8)', () => {
  it('AC-9.PGU3 When called in English, Then it rounds to a whole percent', () => {
    expect(formatProgressPercent(0.41, 'en')).toBe('41%');
    expect(formatProgressPercent(0.416, 'en')).toBe('42%');
    expect(formatProgressPercent(1, 'en')).toBe('100%');
  });

  it('AC-9.PGU3 When called in French, Then it equals the Intl.NumberFormat output for that locale', () => {
    const expected = new Intl.NumberFormat('fr', {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(0.41);
    expect(formatProgressPercent(0.41, 'fr')).toBe(expected);
  });
});
