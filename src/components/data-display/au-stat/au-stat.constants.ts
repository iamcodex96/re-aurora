import type { BuiltInIconName } from '../../../foundations/icons/icon.constants.js';

/** Literals only: no import of the generated constants, so the `/constants` subpath stays standalone. */
export const STAT_SIZE = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

/** Direction of the change. Independent of `intent` (ST-D4): the component never infers one from the other. */
export const STAT_TREND = {
  up: 'up',
  down: 'down',
  flat: 'flat',
} as const;

/** Color of the delta row only. */
export const STAT_INTENT = {
  neutral: 'neutral',
  success: 'success',
  danger: 'danger',
} as const;

/** `polite` announces value changes through the document announcer. `off` (default) never does. */
export const STAT_LIVE = {
  off: 'off',
  polite: 'polite',
} as const;

/** Defaults of the four localizable labels (hidden direction words and the empty state). */
export const STAT_DEFAULT_LABELS = {
  up: 'Up',
  down: 'Down',
  flat: 'Unchanged',
  empty: 'No data',
} as const;

/** The decorative icon of each direction. Literals typed `BuiltInIconName`, pinned to the core icons by AC-8.IC6. */
export const STAT_TREND_ICON = {
  up: 'trending-up' satisfies BuiltInIconName,
  down: 'trending-down' satisfies BuiltInIconName,
  flat: 'minus' satisfies BuiltInIconName,
} as const;

export type StatSize = (typeof STAT_SIZE)[keyof typeof STAT_SIZE];
export type StatTrend = (typeof STAT_TREND)[keyof typeof STAT_TREND];
export type StatIntent = (typeof STAT_INTENT)[keyof typeof STAT_INTENT];
export type StatLive = (typeof STAT_LIVE)[keyof typeof STAT_LIVE];

const sizes = new Set<string>(Object.values(STAT_SIZE));
const trends = new Set<string>(Object.values(STAT_TREND));
const intents = new Set<string>(Object.values(STAT_INTENT));
const lives = new Set<string>(Object.values(STAT_LIVE));

export const isStatSize = (value: unknown): value is StatSize =>
  typeof value === 'string' && sizes.has(value);

export const isStatTrend = (value: unknown): value is StatTrend =>
  typeof value === 'string' && trends.has(value);

export const isStatIntent = (value: unknown): value is StatIntent =>
  typeof value === 'string' && intents.has(value);

export const isStatLive = (value: unknown): value is StatLive =>
  typeof value === 'string' && lives.has(value);
