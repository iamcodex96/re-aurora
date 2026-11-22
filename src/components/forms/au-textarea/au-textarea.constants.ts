export const TEXTAREA_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export const TEXTAREA_RESIZE = {
  none: 'none',
  vertical: 'vertical',
  horizontal: 'horizontal',
  both: 'both',
} as const;

export const TEXTAREA_DEFAULT_ROWS = 3;

export type TextareaSize = (typeof TEXTAREA_SIZES)[keyof typeof TEXTAREA_SIZES];
export type TextareaResize = (typeof TEXTAREA_RESIZE)[keyof typeof TEXTAREA_RESIZE];

const textareaSizeValues = new Set<string>(Object.values(TEXTAREA_SIZES));
const textareaResizeValues = new Set<string>(Object.values(TEXTAREA_RESIZE));

export const isTextareaSize = (value: unknown): value is TextareaSize =>
  typeof value === 'string' && textareaSizeValues.has(value);

export const isTextareaResize = (value: unknown): value is TextareaResize =>
  typeof value === 'string' && textareaResizeValues.has(value);
