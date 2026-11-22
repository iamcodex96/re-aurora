/** Public properties supported by the au-switch custom element. */
export interface AuSwitchProps {
  /** Whether the switch is on. Updated when the user toggles it. */
  checked?: boolean;
  /** Form value submitted while on. Defaults to `on`; an empty string is submitted as `''`. */
  value?: string;
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the switch with a form by ID when it is not nested inside that form. */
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
