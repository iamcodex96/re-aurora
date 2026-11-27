import type { SegmentedControlOrientation, SegmentedControlSize } from '../internal/segmented';

/** Public properties supported by the au-segmented-control custom element. */
export interface AuSegmentedControlProps {
  /** Toggle semantics: several options can be selected. */
  multiple?: boolean;
  /** Value of the selected option (single mode). */
  value?: string;
  /** Values of the selected options (multiple mode). A JS property with no attribute. */
  values?: string[];
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the group with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible group label, referenced by the group through `aria-labelledby`. */
  label?: string;
  /** Layout. Unsupported values fall back to `horizontal`. */
  orientation?: SegmentedControlOrientation;
  /** Density. Unsupported values fall back to `medium`. */
  size?: SegmentedControlSize;
  /** Single mode only. */
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the invalid state. Not rendered. */
  invalidMessage?: string;
  /** Accessible name used when there is no visible `label`. */
  ariaLabel?: string;
}
