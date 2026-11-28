// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  SKELETON_ANIMATION,
  SKELETON_MAX_LINES,
  SKELETON_SHAPE,
  isSkeletonAnimation,
  isSkeletonShape,
  normalizeSkeletonLines,
} from '../../src/components/feedback/au-skeleton/au-skeleton.constants';

const INVALID_VALUES: unknown[] = ['', 'Text', 'pulse', undefined, 1];

describe('Given the au-skeleton constants (spec phase5-step9-skeleton, SK-D12)', () => {
  it('AC-9.SKU1 When the module is imported, Then the shape, animation and maximum are exactly as specified', () => {
    expect(SKELETON_SHAPE).toEqual({ text: 'text', circle: 'circle', rect: 'rect' });
    expect(SKELETON_ANIMATION).toEqual({ shimmer: 'shimmer', none: 'none' });
    expect(SKELETON_MAX_LINES).toBe(20);
  });

  it('AC-9.SKU1 When the guards read every value, Then they accept each constant and reject empty, wrong case, unknown, undefined and a number', () => {
    for (const value of Object.values(SKELETON_SHAPE)) expect(isSkeletonShape(value)).toBe(true);
    for (const value of Object.values(SKELETON_ANIMATION)) {
      expect(isSkeletonAnimation(value)).toBe(true);
    }
    for (const value of INVALID_VALUES) {
      expect(isSkeletonShape(value), `shape ${String(value)}`).toBe(false);
      expect(isSkeletonAnimation(value), `animation ${String(value)}`).toBe(false);
    }
  });
});

describe('Given normalizeSkeletonLines (spec phase5-step9-skeleton, SK-D4)', () => {
  it('AC-9.SKU2 When called with 1, "3", 3.9 and 20, Then it returns the floored integer and is valid', () => {
    expect(normalizeSkeletonLines(1)).toEqual({ lines: 1, invalid: false });
    expect(normalizeSkeletonLines('3')).toEqual({ lines: 3, invalid: false });
    expect(normalizeSkeletonLines(3.9)).toEqual({ lines: 3, invalid: false });
    expect(normalizeSkeletonLines(20)).toEqual({ lines: 20, invalid: false });
  });

  it('AC-9.SKU2 When called with 0, -2, "abc", NaN or Infinity, Then it returns one line and is invalid', () => {
    for (const value of [0, -2, 0.5, 'abc', Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(normalizeSkeletonLines(value), String(value)).toEqual({ lines: 1, invalid: true });
    }
  });

  it('AC-9.SKU2 When called with undefined or null (the unset default), Then it returns one line and is valid', () => {
    expect(normalizeSkeletonLines(undefined)).toEqual({ lines: 1, invalid: false });
    expect(normalizeSkeletonLines(null)).toEqual({ lines: 1, invalid: false });
  });

  it('AC-9.SKU2 When called with 21 or 500, Then it returns the maximum and is invalid', () => {
    expect(normalizeSkeletonLines(21)).toEqual({ lines: 20, invalid: true });
    expect(normalizeSkeletonLines(500)).toEqual({ lines: 20, invalid: true });
  });
});
