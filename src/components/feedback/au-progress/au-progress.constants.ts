/** Literals only: no import from the foundations, so the `/constants` subpath stays standalone. */

/** `small` is a 0.25rem bar and `medium` a 0.5rem bar; any other thickness is `--aurora-progress-block-size`. */
export const PROGRESS_SIZE = {
  small: 'small',
  medium: 'medium',
} as const;

/** The maximum of a bar when `max` is unset or invalid. */
export const PROGRESS_DEFAULT_MAX = 100;

export type ProgressSize = (typeof PROGRESS_SIZE)[keyof typeof PROGRESS_SIZE];

/** The resolved state of a bar: what the native `<progress>` and the readout both show. */
export interface ProgressState {
  /** True when no finite `value` was given: the native element has no `value` attribute. */
  indeterminate: boolean;
  /** The value clamped to `[0, max]`, or `null` while indeterminate. */
  value: number | null;
  /** The usable maximum (`PROGRESS_DEFAULT_MAX` when `max` is unset or invalid). */
  max: number;
  /** `value / max` in `[0, 1]`, or `null` while indeterminate. */
  ratio: number | null;
  /** True when `max` was set to something unusable (non-finite or not above zero); unset is not invalid. */
  invalidMax: boolean;
}

const sizes = new Set<string>(Object.values(PROGRESS_SIZE));

export const isProgressSize = (value: unknown): value is ProgressSize =>
  typeof value === 'string' && sizes.has(value);

/**
 * Resolves `value` and `max` the way the native element would, except that an invalid `max` becomes
 * 100 (the native element treats it as 1, which would turn `value="40"` into a full bar). `undefined`
 * and `null` (a removed attribute) mean "unset": `max` is 100 with no warning, `value` is indeterminate.
 */
export function resolveProgress(value: unknown, max: unknown): ProgressState {
  const unsetMax = max === undefined || max === null;
  const parsedMax = unsetMax ? PROGRESS_DEFAULT_MAX : Number(max);
  const invalidMax = !unsetMax && (!Number.isFinite(parsedMax) || parsedMax <= 0);
  const usableMax = unsetMax || invalidMax ? PROGRESS_DEFAULT_MAX : parsedMax;

  const unsetValue = value === undefined || value === null || value === '';
  const parsedValue = unsetValue ? Number.NaN : Number(value);
  if (!Number.isFinite(parsedValue)) {
    return { indeterminate: true, value: null, max: usableMax, ratio: null, invalidMax };
  }
  const clamped = Math.min(Math.max(parsedValue, 0), usableMax);
  return {
    indeterminate: false,
    value: clamped,
    max: usableMax,
    ratio: clamped / usableMax,
    invalidMax,
  };
}

/** A whole localized percent of `ratio` (0 to 1), for example `41%` in `en`. */
export function formatProgressPercent(ratio: number, locale?: string): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
    ratio,
  );
}
