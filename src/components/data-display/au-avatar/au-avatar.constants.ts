import type { BuiltInIconName } from '../../../foundations/icons/icon.constants.js';

/** The shared size names written as literals: no import of the generated constants (AV-D6). */
export const AVATAR_SIZE = {
  extraSmall: 'extraSmall',
  small: 'small',
  medium: 'medium',
  large: 'large',
  extraLarge: 'extraLarge',
} as const;

export const AVATAR_SHAPE = {
  circle: 'circle',
  square: 'square',
} as const;

export const AVATAR_LOADING = {
  lazy: 'lazy',
  eager: 'eager',
} as const;

/** The icon shown when there is neither an image nor initials. A literal (typed, not imported at runtime), so the module stays standalone. */
export const AVATAR_DEFAULT_ICON = 'user-round' satisfies BuiltInIconName;

/** The most graphemes an explicit `initials` keeps. */
export const AVATAR_MAX_INITIALS = 3;

export type AvatarSize = (typeof AVATAR_SIZE)[keyof typeof AVATAR_SIZE];
export type AvatarShape = (typeof AVATAR_SHAPE)[keyof typeof AVATAR_SHAPE];
export type AvatarLoading = (typeof AVATAR_LOADING)[keyof typeof AVATAR_LOADING];

const sizes = new Set<string>(Object.values(AVATAR_SIZE));
const shapes = new Set<string>(Object.values(AVATAR_SHAPE));
const loadings = new Set<string>(Object.values(AVATAR_LOADING));

export const isAvatarSize = (value: unknown): value is AvatarSize =>
  typeof value === 'string' && sizes.has(value);

export const isAvatarShape = (value: unknown): value is AvatarShape =>
  typeof value === 'string' && shapes.has(value);

export const isAvatarLoading = (value: unknown): value is AvatarLoading =>
  typeof value === 'string' && loadings.has(value);
