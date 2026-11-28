/** Shared size options for the au-icon primitive. A separate module, so sizes never load the names list. */
export const ICON_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type IconSize = (typeof ICON_SIZES)[keyof typeof ICON_SIZES];

const iconSizeValues = new Set<string>(Object.values(ICON_SIZES));

export const isIconSize = (value: unknown): value is IconSize =>
  typeof value === 'string' && iconSizeValues.has(value);
