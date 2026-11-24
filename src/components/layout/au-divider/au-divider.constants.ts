/** Literals only: no import of the generated constants, so the `/constants` subpath stays standalone. */
export const DIVIDER_ORIENTATION = {
  horizontal: 'horizontal',
  vertical: 'vertical',
} as const;

/** Shortens the line at the inline start, the inline end or both. Absent means no inset. */
export const DIVIDER_INSET = {
  start: 'start',
  end: 'end',
  both: 'both',
} as const;

/** Where the label sits between the two lines, in the inline direction. */
export const DIVIDER_ALIGN = {
  start: 'start',
  center: 'center',
  end: 'end',
} as const;

export type DividerOrientation = (typeof DIVIDER_ORIENTATION)[keyof typeof DIVIDER_ORIENTATION];
export type DividerInset = (typeof DIVIDER_INSET)[keyof typeof DIVIDER_INSET];
export type DividerAlign = (typeof DIVIDER_ALIGN)[keyof typeof DIVIDER_ALIGN];

const orientations = new Set<string>(Object.values(DIVIDER_ORIENTATION));
const insets = new Set<string>(Object.values(DIVIDER_INSET));
const alignments = new Set<string>(Object.values(DIVIDER_ALIGN));

export const isDividerOrientation = (value: unknown): value is DividerOrientation =>
  typeof value === 'string' && orientations.has(value);

export const isDividerInset = (value: unknown): value is DividerInset =>
  typeof value === 'string' && insets.has(value);

export const isDividerAlign = (value: unknown): value is DividerAlign =>
  typeof value === 'string' && alignments.has(value);
