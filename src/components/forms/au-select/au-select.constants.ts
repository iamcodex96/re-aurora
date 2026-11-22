export const SELECT_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type SelectSize = (typeof SELECT_SIZES)[keyof typeof SELECT_SIZES];

const selectSizeValues = new Set<string>(Object.values(SELECT_SIZES));

export const isSelectSize = (value: unknown): value is SelectSize =>
  typeof value === 'string' && selectSizeValues.has(value);
