/** Literals only: no import from the foundations, so the `/constants` subpath stays standalone. */

/** Row density. `small` is the compact density, `medium` the default. */
export const LIST_SIZE = {
  small: 'small',
  medium: 'medium',
} as const;

export type ListSize = (typeof LIST_SIZE)[keyof typeof LIST_SIZE];

const sizes = new Set<string>(Object.values(LIST_SIZE));

export const isListSize = (value: unknown): value is ListSize =>
  typeof value === 'string' && sizes.has(value);
