/**
 * Shared by `au-segmented-control` and `au-segmented-option` (spec phase5-step7, X4 and SG-D2). A
 * component never imports another component's files, so what both need lives here, as
 * `data-display/internal/accordion.ts` does for the accordion. Literals only.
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

/**
 * The form value of a segmented control (SG-D5). Single mode: the first selected value, or null.
 * Multiple mode: a `FormData` with one `name` entry per selected value, in order, or null when `name`
 * is unset or blank or nothing is selected.
 */
export function segmentedFormValue(input: {
  multiple: boolean;
  name: string | undefined;
  selected: readonly string[];
}): string | FormData | null {
  const { multiple, name, selected } = input;
  if (selected.length === 0) return null;
  if (!multiple) return selected[0] ?? null;
  const field = name?.trim();
  if (!name || !field) return null;
  const data = new FormData();
  for (const value of selected) data.append(name, value);
  return data;
}
