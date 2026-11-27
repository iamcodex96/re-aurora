/**
 * The public constants of the combobox (`@re-code/aurora/forms/au-combobox/constants`). Literals
 * only: this file is published as plain ESM, where a relative runtime import without a file
 * extension does not resolve in Node.
 */
export const COMBOBOX_FILTER = {
  contains: 'contains',
  startsWith: 'starts-with',
  none: 'none',
} as const;

export type ComboboxFilter = (typeof COMBOBOX_FILTER)[keyof typeof COMBOBOX_FILTER];

export const COMBOBOX_SIZE = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type ComboboxSize = (typeof COMBOBOX_SIZE)[keyof typeof COMBOBOX_SIZE];

/** The default announced and visible texts. `{count}` is replaced by the localized count. */
export const COMBOBOX_DEFAULT_LABELS = {
  results: '{count} results',
  oneResult: '1 result',
  noResults: 'No results',
  loading: 'Loading…',
} as const;

const filters = new Set<string>(Object.values(COMBOBOX_FILTER));
const sizes = new Set<string>(Object.values(COMBOBOX_SIZE));

export const isComboboxFilter = (value: unknown): value is ComboboxFilter =>
  typeof value === 'string' && filters.has(value);

export const isComboboxSize = (value: unknown): value is ComboboxSize =>
  typeof value === 'string' && sizes.has(value);
