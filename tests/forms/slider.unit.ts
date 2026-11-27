import { describe, expect, it } from 'vitest';
import { markPositions, sanitizeRangeValue } from '../../src/components/forms/internal/slider';

describe('Given sanitizeRangeValue (spec phase5-step7, SL-D2)', () => {
  it('AC-7.SLU1 When no value is given, Then the default is the midpoint of the range', () => {
    expect(sanitizeRangeValue({ value: undefined, min: 0, max: 100, step: 1 })).toBe(50);
    expect(sanitizeRangeValue({})).toBe(50);
    expect(sanitizeRangeValue({ min: 10, max: 30 })).toBe(20);
  });

  it('AC-7.SLU1 When the midpoint is off-step, Then the default snaps to the nearest step and ties go up', () => {
    expect(sanitizeRangeValue({ min: 0, max: 5, step: 1 })).toBe(3);
  });

  it('AC-7.SLU1 When the value is outside the range, Then it is clamped to min or max', () => {
    expect(sanitizeRangeValue({ value: 150, min: 0, max: 100, step: 1 })).toBe(100);
    expect(sanitizeRangeValue({ value: 150 })).toBe(100);
    expect(sanitizeRangeValue({ value: -5 })).toBe(0);
  });

  it('AC-7.SLU1 When the value is off-step, Then it snaps to the nearest step from min and ties go up', () => {
    expect(sanitizeRangeValue({ value: 7, step: 5 })).toBe(5);
    expect(sanitizeRangeValue({ value: 7.5, step: 5 })).toBe(10);
    expect(sanitizeRangeValue({ value: 3, min: 1, step: 2 })).toBe(3);
    expect(sanitizeRangeValue({ value: 4.1, min: 1, step: 2 })).toBe(5);
  });

  it('AC-7.SLU1 When max is below min, Then the value is min', () => {
    expect(sanitizeRangeValue({ min: 10, max: 0 })).toBe(10);
    expect(sanitizeRangeValue({ value: 5, min: 10, max: 0 })).toBe(10);
  });

  it('AC-7.SLU1 When step is any, Then the value is only clamped', () => {
    expect(sanitizeRangeValue({ value: 0.33, step: 'any' })).toBe(0.33);
    expect(sanitizeRangeValue({ value: 150, step: 'any' })).toBe(100);
  });

  it('AC-7.SLU1 When step is not a positive finite number, Then it behaves as 1', () => {
    expect(sanitizeRangeValue({ value: 7.4, step: 0 })).toBe(7);
    expect(sanitizeRangeValue({ value: 7.4, step: Number.NaN })).toBe(7);
    expect(sanitizeRangeValue({ value: 7.4, step: -3 })).toBe(7);
    expect(sanitizeRangeValue({ step: 0 })).toBe(sanitizeRangeValue({ step: 1 }));
    expect(sanitizeRangeValue({ step: Number.NaN })).toBe(sanitizeRangeValue({ step: 1 }));
  });

  it('AC-7.SLU1 When the value is not a finite number, Then the result is the default', () => {
    expect(sanitizeRangeValue({ value: Number.NaN })).toBe(50);
    expect(sanitizeRangeValue({ value: Number.POSITIVE_INFINITY })).toBe(50);
  });

  it('AC-7.SLU1 When snapping would land above max, Then the result is the largest step value not above max', () => {
    expect(sanitizeRangeValue({ value: 10, max: 10, step: 3 })).toBe(9);
    expect(sanitizeRangeValue({ value: 100, max: 100, step: 30 })).toBe(90);
  });

  it('AC-7.SLU1 When min or max is not finite, Then each falls back to its default', () => {
    expect(sanitizeRangeValue({ value: 150, min: Number.NaN, max: Number.NaN })).toBe(100);
    expect(sanitizeRangeValue({ value: -5, min: Number.NaN })).toBe(0);
  });

  it('AC-7.SLU1 When the step is fractional, Then the result carries no floating-point noise', () => {
    expect(sanitizeRangeValue({ value: 0.3, step: 0.1 })).toBe(0.3);
    expect(sanitizeRangeValue({ value: 0.7, min: 0.1, step: 0.2 })).toBe(0.7);
    expect(sanitizeRangeValue({ value: 0.29, step: 0.1 })).toBe(0.3);
  });
});

describe('Given markPositions (spec phase5-step7, SL-D7)', () => {
  it('AC-7.SLU2 When marks mix numbers, objects and invalid entries, Then only finite in-range marks remain with their percentage', () => {
    expect(
      markPositions({
        marks: [0, 50, { value: 200, label: 'Max' }, 300, Number.NaN],
        min: 0,
        max: 200,
      }),
    ).toEqual([
      { value: 0, percent: 0 },
      { value: 50, percent: 25 },
      { value: 200, percent: 100, label: 'Max' },
    ]);
  });

  it('AC-7.SLU2 When min is not zero, Then the percentage is measured from min', () => {
    expect(markPositions({ marks: [10, 15, 20, 5, 25], min: 10, max: 20 })).toEqual([
      { value: 10, percent: 0 },
      { value: 15, percent: 50 },
      { value: 20, percent: 100 },
    ]);
  });

  it('AC-7.SLU2 When entries are malformed, Then they are dropped', () => {
    expect(
      markPositions({
        marks: [null, undefined, 'x', {}, { value: 'a' }, { value: Number.POSITIVE_INFINITY }, 10],
        min: 0,
        max: 100,
      }),
    ).toEqual([{ value: 10, percent: 10 }]);
  });

  it('AC-7.SLU2 When max is not above min, Then no mark has a position except one at min', () => {
    expect(markPositions({ marks: [5], min: 10, max: 0 })).toEqual([]);
    expect(markPositions({ marks: [10, 11], min: 10, max: 10 })).toEqual([
      { value: 10, percent: 0 },
    ]);
  });

  it('AC-7.SLU2 When a label is blank, Then the label is omitted', () => {
    expect(markPositions({ marks: [{ value: 0, label: '  ' }], min: 0, max: 10 })).toEqual([
      { value: 0, percent: 0 },
    ]);
  });
});
