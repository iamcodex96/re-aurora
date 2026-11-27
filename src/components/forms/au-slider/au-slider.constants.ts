/**
 * The public constants of the slider (`@re-code/aurora/forms/au-slider/constants`). Literals only:
 * this file is published as plain ESM, where a relative runtime import without a file extension does
 * not resolve in Node.
 */
export const SLIDER_ORIENTATION = {
  horizontal: 'horizontal',
  vertical: 'vertical',
} as const;

export type SliderOrientation = (typeof SLIDER_ORIENTATION)[keyof typeof SLIDER_ORIENTATION];

const orientations = new Set<string>(Object.values(SLIDER_ORIENTATION));

export const isSliderOrientation = (value: unknown): value is SliderOrientation =>
  typeof value === 'string' && orientations.has(value);
