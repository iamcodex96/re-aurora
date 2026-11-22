import type { SelectSize } from './au-select.constants';

/** Public properties supported by the au-select custom element. */
export interface AuSelectProps {
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the control with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible label rendered in the same shadow tree as the native select. */
  label?: string;
  /** Current value. Normalized to the value of one of the options, else `''`. */
  value?: string;
  /** Density of the control (not the native `size` attribute). Unsupported values fall back to `medium`. */
  size?: SelectSize;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the invalid state. Not rendered. */
  invalidMessage?: string;
  /** Native autocomplete token or token list. */
  autocomplete?: string;
  /** Accessible name used when there is no visible `label`. */
  ariaLabel?: string;
}
