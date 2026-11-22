/** Public properties supported by the au-checkbox custom element. */
export interface AuCheckboxProps {
  /** Whether the checkbox is checked. Updated when the user toggles it. */
  checked?: boolean;
  /** Mixed state: a visual dash and the native `mixed` state. Cleared when the user toggles. */
  indeterminate?: boolean;
  /** Form value submitted when checked. Defaults to `on`; an empty string is submitted as `''`. */
  value?: string;
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the checkbox with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible label text, used when the default slot is empty. */
  label?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the custom invalid state. Not rendered. */
  invalidMessage?: string;
  ariaLabel?: string;
}
