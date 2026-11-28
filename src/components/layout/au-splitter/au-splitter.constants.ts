/** Literals only: no import of the generated constants, so the `/constants` subpath stays standalone. */
export const SPLITTER_ORIENTATION = {
  horizontal: 'horizontal',
  vertical: 'vertical',
} as const;

export type SplitterOrientation = (typeof SPLITTER_ORIENTATION)[keyof typeof SPLITTER_ORIENTATION];

/** The default accessible name of the separator. */
export const SPLITTER_DEFAULT_LABEL = 'Resize panes';

const orientations = new Set<string>(Object.values(SPLITTER_ORIENTATION));

export const isSplitterOrientation = (value: unknown): value is SplitterOrientation =>
  typeof value === 'string' && orientations.has(value);
