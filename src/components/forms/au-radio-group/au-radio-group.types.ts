import type { RadioGroupOrientation } from './au-radio-group.constants';

/** Public properties supported by the au-radio-group custom element. */
export interface AuRadioGroupProps {
  /** Value of the selected radio. Unset means no selection. Updated when the user selects a radio. */
  value?: string;
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the group with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible group label, referenced by the radiogroup through `aria-labelledby`. */
  label?: string;
  /** Layout only. Unsupported values fall back to `vertical`. */
  orientation?: RadioGroupOrientation;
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
