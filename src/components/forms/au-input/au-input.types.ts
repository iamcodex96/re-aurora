import type { InputMode, InputSize, InputType } from './au-input.constants';

/** Public properties supported by the au-input custom element. */
export interface AuInputProps {
  /** Native input type. Unsupported values fall back to `text`. */
  type?: InputType;
  /** Density of the control. Unsupported values fall back to `medium`. */
  size?: InputSize;
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Visible label rendered in the same shadow tree as the native input. */
  label?: string;
  /** Current value. Updated as the user types. */
  value?: string;
  /** Initial value used when no `value` is supplied and when the form resets. */
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  autocomplete?: string;
  autocapitalize?: string;
  inputMode?: InputMode;
  spellcheck?: boolean;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  form?: string;
  ariaLabel?: string;
}
