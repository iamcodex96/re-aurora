import type { TextareaResize, TextareaSize } from './au-textarea.constants';

/** Public properties supported by the au-textarea custom element. */
export interface AuTextareaProps {
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Visible label rendered in the same shadow tree as the native textarea. */
  label?: string;
  /** Current value. Updated as the user types. */
  value?: string;
  /** Initial value used when no `value` is supplied and when the form resets. */
  defaultValue?: string;
  placeholder?: string;
  /** Visible rows. Values that are not positive integers fall back to 3. */
  rows?: number;
  /** CSS resize behavior. Unsupported values fall back to `vertical`. */
  resize?: TextareaResize;
  /** Density of the control. Unsupported values fall back to `medium`. */
  size?: TextareaSize;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
  minLength?: number;
  maxLength?: number;
  autocomplete?: string;
  spellcheck?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the custom invalid state. Not rendered. */
  invalidMessage?: string;
  form?: string;
  ariaLabel?: string;
}
