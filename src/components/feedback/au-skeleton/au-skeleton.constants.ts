/** Literals only: no import from the foundations, so the `/constants` subpath stays standalone. */

/** `text` draws one or more bars (`lines`), `circle` an avatar-sized disc and `rect` a media or card block. */
export const SKELETON_SHAPE = {
  text: 'text',
  circle: 'circle',
  rect: 'rect',
} as const;

/** `shimmer` moves a highlight across each bar. Reduced motion is always static, whatever the value. */
export const SKELETON_ANIMATION = {
  shimmer: 'shimmer',
  none: 'none',
} as const;

/** The most lines a text skeleton renders. A larger value is clamped, so a typo cannot render hundreds of nodes. */
export const SKELETON_MAX_LINES = 20;

export type SkeletonShape = (typeof SKELETON_SHAPE)[keyof typeof SKELETON_SHAPE];
export type SkeletonAnimation = (typeof SKELETON_ANIMATION)[keyof typeof SKELETON_ANIMATION];

const shapes = new Set<string>(Object.values(SKELETON_SHAPE));
const animations = new Set<string>(Object.values(SKELETON_ANIMATION));

export const isSkeletonShape = (value: unknown): value is SkeletonShape =>
  typeof value === 'string' && shapes.has(value);

export const isSkeletonAnimation = (value: unknown): value is SkeletonAnimation =>
  typeof value === 'string' && animations.has(value);

/**
 * The number of lines to render. `undefined` and `null` (a removed attribute) are the unset default
 * (one line, valid). `NaN`, a value below 1 and a non-finite value give one line and are invalid; a
 * value above the maximum is clamped and is invalid too. Fractions are floored.
 */
export function normalizeSkeletonLines(value: unknown): { lines: number; invalid: boolean } {
  if (value === undefined || value === null) return { lines: 1, invalid: false };
  const number = Math.floor(Number(value));
  if (!Number.isFinite(number) || number < 1) return { lines: 1, invalid: true };
  if (number > SKELETON_MAX_LINES) return { lines: SKELETON_MAX_LINES, invalid: true };
  return { lines: number, invalid: false };
}
