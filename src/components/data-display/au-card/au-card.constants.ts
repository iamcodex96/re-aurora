import { PADDING } from '../../../foundations/constants';

export const CARD_VARIANT = {
  surface: 'surface',
  outlined: 'outlined',
  elevated: 'elevated',
  glass: 'glass',
} as const;

/** @deprecated Prefer the singular `CARD_VARIANT` constant. */
export const CARD_VARIANTS = CARD_VARIANT;

/** @deprecated Prefer the shared `PADDING` constant from foundations. */
export const CARD_PADDINGS = PADDING;

export type CardVariant = (typeof CARD_VARIANT)[keyof typeof CARD_VARIANT];
export type CardPadding = (typeof PADDING)[keyof typeof PADDING];

export function isCardVariant(
  value: unknown,
): value is (typeof CARD_VARIANT)[keyof typeof CARD_VARIANT] {
  return Object.values(CARD_VARIANT).some((variant) => variant === value);
}

export function isCardPadding(value: unknown): value is (typeof PADDING)[keyof typeof PADDING] {
  return Object.values(PADDING).some((padding) => padding === value);
}

export function getCardPaddingClass(value: (typeof PADDING)[keyof typeof PADDING]): string {
  return value.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`);
}
