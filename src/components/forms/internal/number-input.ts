/**
 * Pure stepping of `au-number-input` (spec phase5-step7, NI-D3). It has no DOM dependency, because
 * happy-dom has no `stepUp()`, so the component gives happy-dom and Chromium the same result.
 */
import { decimalPlaces } from './slider';

export type StepDirection = 'up' | 'down';

export interface StepNumberInput {
  /** The current text of the field. Empty and invalid values step from 0. */
  value?: unknown;
  min?: unknown;
  max?: unknown;
  /** A positive number, or `'any'` (step by 1, no snapping). Anything else means 1. */
  step?: unknown;
  direction: StepDirection;
}

/** A finite number from a number or a numeric string, else `undefined`. */
function toFinite(raw: unknown): number | undefined {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const number = Number(raw);
    return Number.isFinite(number) ? number : undefined;
  }
  return undefined;
}

/**
 * The value after one step. The algorithm is the one of the native `stepUp()` and `stepDown()`: a
 * value off the step grid (the base is `min`, else 0) snaps to the grid in the step direction, and
 * that snap is the step; a value on the grid moves by one step. The result is clamped to
 * `[min, max]` and rounded to the decimals of the inputs, so `0.1 + 0.2` never shows as
 * `0.30000000000000004`. An empty field therefore steps from 0, and a `min` above 0 pulls it to `min`.
 */
export function stepNumber(input: StepNumberInput): number {
  const min = toFinite(input.min);
  const max = toFinite(input.max);
  const rawStep = typeof input.step === 'string' ? input.step.trim() : input.step;
  const any = typeof rawStep === 'string' && rawStep.toLowerCase() === 'any';
  const parsedStep = any ? undefined : toFinite(rawStep);
  const step = parsedStep !== undefined && parsedStep > 0 ? parsedStep : 1;
  const value = toFinite(input.value) ?? 0;
  const up = input.direction === 'up';

  let result: number;
  if (any) {
    result = value + (up ? 1 : -1);
  } else {
    const base = min ?? 0;
    const position = (value - base) / step;
    const nearest = Math.round(position);
    const onGrid = Math.abs(position - nearest) < 1e-9;
    const index = onGrid
      ? nearest + (up ? 1 : -1)
      : up
        ? Math.ceil(position)
        : Math.floor(position);
    result = base + index * step;
  }

  if (min !== undefined && result < min) result = min;
  if (max !== undefined && result > max) result = max;

  const precision = Math.max(
    decimalPlaces(any ? 1 : step),
    decimalPlaces(value),
    decimalPlaces(min ?? 0),
    decimalPlaces(max ?? 0),
  );
  return Number(result.toFixed(Math.min(precision, 100)));
}
