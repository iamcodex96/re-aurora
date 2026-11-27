/**
 * The public constants of the segmented control
 * (`@re-code/aurora/forms/au-segmented-control/constants`). Literals only: this file is published as
 * plain ESM, where a relative runtime import without a file extension does not resolve in Node. The
 * values are the same as in the shared `../internal/segmented.ts` that both components use; a unit
 * test pins them to each other.
 */
export const SEGMENTED_CONTROL_ORIENTATION = {
  horizontal: 'horizontal',
  vertical: 'vertical',
} as const;

export const SEGMENTED_CONTROL_SIZE = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export const SEGMENTED_OPTION_MODE = {
  radio: 'radio',
  toggle: 'toggle',
} as const;

export type SegmentedControlOrientation =
  (typeof SEGMENTED_CONTROL_ORIENTATION)[keyof typeof SEGMENTED_CONTROL_ORIENTATION];
export type SegmentedControlSize =
  (typeof SEGMENTED_CONTROL_SIZE)[keyof typeof SEGMENTED_CONTROL_SIZE];
export type SegmentedOptionMode =
  (typeof SEGMENTED_OPTION_MODE)[keyof typeof SEGMENTED_OPTION_MODE];

const orientations = new Set<string>(Object.values(SEGMENTED_CONTROL_ORIENTATION));
const sizes = new Set<string>(Object.values(SEGMENTED_CONTROL_SIZE));
const modes = new Set<string>(Object.values(SEGMENTED_OPTION_MODE));

export const isSegmentedControlOrientation = (
  value: unknown,
): value is SegmentedControlOrientation => typeof value === 'string' && orientations.has(value);

export const isSegmentedControlSize = (value: unknown): value is SegmentedControlSize =>
  typeof value === 'string' && sizes.has(value);

export const isSegmentedOptionMode = (value: unknown): value is SegmentedOptionMode =>
  typeof value === 'string' && modes.has(value);
