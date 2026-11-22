import { COLOR, SIZE } from '../../../foundations/constants';

export const BADGE_VARIANT = {
  soft: 'soft',
  solid: 'solid',
  outline: 'outline',
} as const;

export const BADGE_COLOR = {
  neutral: COLOR.neutral,
  primary: COLOR.primary,
  secondary: COLOR.secondary,
  info: COLOR.info,
  success: COLOR.success,
  warning: COLOR.warning,
  danger: COLOR.danger,
} as const;

export const BADGE_SIZE = {
  small: SIZE.small,
  medium: SIZE.medium,
} as const;

/** Plural aliases follow the naming convention used by existing component APIs. */
export const BADGE_VARIANTS = BADGE_VARIANT;
export const BADGE_COLORS = BADGE_COLOR;
export const BADGE_SIZES = BADGE_SIZE;

export type BadgeVariant = (typeof BADGE_VARIANT)[keyof typeof BADGE_VARIANT];
export type BadgeColor = (typeof BADGE_COLOR)[keyof typeof BADGE_COLOR];
export type BadgeSize = (typeof BADGE_SIZE)[keyof typeof BADGE_SIZE];

const variants = new Set<string>(Object.values(BADGE_VARIANT));
const colors = new Set<string>(Object.values(BADGE_COLOR));
const sizes = new Set<string>(Object.values(BADGE_SIZE));

export const isBadgeVariant = (value: unknown): value is BadgeVariant =>
  typeof value === 'string' && variants.has(value);

export const isBadgeColor = (value: unknown): value is BadgeColor =>
  typeof value === 'string' && colors.has(value);

export const isBadgeSize = (value: unknown): value is BadgeSize =>
  typeof value === 'string' && sizes.has(value);
