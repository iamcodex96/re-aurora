import type { NumberInputSize } from './au-number-input.constants';

/** Public properties supported by the au-number-input custom element. */
export interface AuNumberInputProps {
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the field with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible label rendered in the same shadow tree as the native input. */
  label?: string;
  /** Current value as the native number string; `''` when empty. Updated as the user types or steps. */
  value?: string;
  /** Initial value used when no `value` is supplied and when the form resets. */
  defaultValue?: string;
  min?: number | string;
  max?: number | string;
  /** A positive number, or `'any'` (the stepper then steps by 1). */
  step?: number | string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the invalid state. Not rendered. */
  invalidMessage?: string;
  /** Density of the control. Unsupported values fall back to `medium`. */
  size?: NumberInputSize;
  /** Accessible name of the decrement button. Defaults to `Decrease`. */
  decrementLabel?: string;
  /** Accessible name of the increment button. Defaults to `Increase`. */
  incrementLabel?: string;
  /** Accessible name used when there is no visible `label`. */
  ariaLabel?: string;
}
