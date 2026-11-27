/**
 * Pure helpers of `au-combobox` (spec phase5-step7, CX-D2, CX-D3 and CX-D11). They have no DOM
 * dependency, so the component, happy-dom and Chromium agree.
 */

export interface ComboboxOptionData {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
}

export type ComboboxFilterMode = 'contains' | 'starts-with' | 'none';

/**
 * The default texts. The same literals live in `au-combobox.constants.ts` (the published sidecar
 * has no runtime import, X8), and a unit test pins the two equal. This module must not import the
 * component's private files.
 */
export const DEFAULT_RESULT_LABELS = {
  results: '{count} results',
  oneResult: '1 result',
  noResults: 'No results',
  loading: 'Loading…',
} as const;

export interface ResultLabels {
  results?: string | undefined;
  oneResult?: string | undefined;
  noResults?: string | undefined;
  loading?: string | undefined;
}

/** Case-folds with the locale, then decomposes and strips combining marks, so `e` matches `é`. */
function fold(text: string, locale: string | undefined): string {
  return text.toLocaleLowerCase(locale).normalize('NFKD').replace(/\p{M}/gu, '');
}

/**
 * The options whose label matches `query`. `none` returns every option (the consumer filters, for
 * example on a server), and an empty query shows every option.
 */
export function filterOptions<T extends { label: string }>(
  options: readonly T[],
  query: string,
  mode: ComboboxFilterMode | string,
  locale?: string,
): T[] {
  if (mode === 'none') return [...options];
  const needle = fold(query, locale);
  if (needle === '') return [...options];
  const startsWith = mode === 'starts-with';
  return options.filter((option) => {
    const label = fold(option.label, locale);
    return startsWith ? label.startsWith(needle) : label.includes(needle);
  });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Keeps the entries that are objects with a string `value` and a non-blank `label`. With a repeated
 * value the first one wins, silently. `dropped` counts the invalid entries (it drives the warning).
 */
export function normalizeOptions(input: unknown): {
  options: ComboboxOptionData[];
  dropped: number;
} {
  if (!Array.isArray(input)) return { options: [], dropped: 0 };
  const options: ComboboxOptionData[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  for (const entry of input as unknown[]) {
    if (!isRecord(entry) || typeof entry['value'] !== 'string') {
      dropped += 1;
      continue;
    }
    const { value, label, disabled, description } = entry as Record<string, unknown> & {
      value: string;
    };
    if (typeof label !== 'string' || label.trim() === '') {
      dropped += 1;
      continue;
    }
    if (seen.has(value)) continue;
    seen.add(value);
    options.push({
      value,
      label,
      ...(disabled === true && { disabled: true }),
      ...(typeof description === 'string' && description.trim() !== '' && { description }),
    });
  }
  return { options, dropped };
}

const labelOrDefault = (label: string | undefined, fallback: string): string =>
  typeof label === 'string' && label.trim() !== '' ? label.trim() : fallback;

/** The polite result count text: no results, one result, or `{count}` replaced by a localized number. */
export function resultsText({
  count,
  labels,
  locale,
}: {
  count: number;
  labels: ResultLabels;
  locale?: string | undefined;
}): string {
  if (count <= 0) return labelOrDefault(labels.noResults, DEFAULT_RESULT_LABELS.noResults);
  if (count === 1) return labelOrDefault(labels.oneResult, DEFAULT_RESULT_LABELS.oneResult);
  let formatted: string;
  try {
    formatted = new Intl.NumberFormat(locale).format(count);
  } catch {
    formatted = String(count);
  }
  return labelOrDefault(labels.results, DEFAULT_RESULT_LABELS.results).replaceAll(
    '{count}',
    formatted,
  );
}

/** The visible and announced loading text. */
export const loadingText = (labels: ResultLabels): string =>
  labelOrDefault(labels.loading, DEFAULT_RESULT_LABELS.loading);
