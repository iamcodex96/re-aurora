/**
 * Pure helpers of `au-slider` (spec phase5-step7, SL-D2 and SL-D7). They have no DOM dependency, so
 * the component gives happy-dom (which does not sanitize a range input) and Chromium the same value.
 */

export interface RangeInput {
  value?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | 'any' | undefined;
}

export interface MarkPosition {
  value: number;
  /** Position along the track, from 0 (min) to 100 (max). */
  percent: number;
  label?: string;
}

export const DEFAULT_MIN = 0;
export const DEFAULT_MAX = 100;
export const DEFAULT_STEP = 1;

const finiteOr = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** Number of decimal places of a finite number, including exponent notation (`1e-7`). */
export function decimalPlaces(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const [mantissa = '', exponent] = String(value).toLowerCase().split('e');
  const fraction = mantissa.split('.')[1]?.length ?? 0;
  return Math.max(0, fraction - Number(exponent ?? 0));
}

/** The numeric step of a range, or `'any'`. A missing, non-positive or invalid step is `1`. */
export function resolveStep(step: unknown): number | 'any' {
  if (typeof step === 'string' && step.trim().toLowerCase() === 'any') return 'any';
  return typeof step === 'number' && Number.isFinite(step) && step > 0 ? step : DEFAULT_STEP;
}

/** The effective `[min, max]` of a range: non-finite bounds fall back, and `max < min` collapses to `min`. */
export function resolveBounds(input: Pick<RangeInput, 'min' | 'max'>): {
  min: number;
  max: number;
} {
  const min = finiteOr(input.min, DEFAULT_MIN);
  const max = finiteOr(input.max, DEFAULT_MAX);
  return { min, max: max < min ? min : max };
}

/**
 * The HTML range sanitization: the default is the midpoint, a value is clamped to `[min, max]` and
 * snapped to the nearest step from `min` (ties go up) without ever landing above `max`.
 */
export function sanitizeRangeValue(input: RangeInput): number {
  const { min, max } = resolveBounds(input);
  const step = resolveStep(input.step);
  const raw = finiteOr(input.value, min + (max - min) / 2);
  const clamped = Math.min(max, Math.max(min, raw));
  if (step === 'any') return clamped;

  const epsilon = 1e-9;
  const stepsToMax = Math.floor((max - min) / step + epsilon);
  const steps = Math.min(stepsToMax, Math.floor((clamped - min) / step + 0.5 + epsilon));
  const precision = Math.max(decimalPlaces(step), decimalPlaces(min));
  return Number((min + steps * step).toFixed(Math.min(precision, 100)));
}

/**
 * The decorative marks of a slider as positions along the track. Entries that are not a finite number
 * or `{ value }` object, or lie outside `[min, max]`, are dropped. A blank label is omitted.
 */
export function markPositions(input: {
  marks: readonly unknown[];
  min: number;
  max: number;
}): MarkPosition[] {
  const { min, max } = input;
  if (!(max >= min)) return [];
  const span = max - min;
  const positions: MarkPosition[] = [];
  for (const mark of input.marks) {
    const value =
      typeof mark === 'number'
        ? mark
        : typeof mark === 'object' && mark !== null
          ? (mark as { value?: unknown }).value
          : undefined;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      continue;
    }
    const rawLabel = typeof mark === 'object' ? (mark as { label?: unknown }).label : undefined;
    const label = typeof rawLabel === 'string' && rawLabel.trim() ? rawLabel : undefined;
    const position: MarkPosition = {
      value,
      percent: span === 0 ? 0 : ((value - min) / span) * 100,
    };
    if (label !== undefined) position.label = label;
    positions.push(position);
  }
  return positions;
}
