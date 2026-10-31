export const LABEL_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type LabelSize = (typeof LABEL_SIZES)[keyof typeof LABEL_SIZES];

const labelSizeValues = new Set<string>(Object.values(LABEL_SIZES));

export const isLabelSize = (value: unknown): value is LabelSize =>
  typeof value === 'string' && labelSizeValues.has(value);
