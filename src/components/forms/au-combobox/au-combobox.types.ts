import type { ComboboxFilter, ComboboxSize } from './au-combobox.constants';

/** One option of the listbox. Options are data, set through the `options` property. */
export interface ComboboxOption {
  /** The form value of the option. Must be a string. */
  value: string;
  /** The text shown in the listbox and in the input once the option is selected. Not blank. */
  label: string;
  /** A disabled option is shown and reachable, but cannot become active or be committed. */
  disabled?: boolean;
  /** Secondary text shown under the label. */
  description?: string;
}

/** Public properties supported by the au-combobox custom element. */
export interface AuComboboxProps {
  /** Form field name used by the form-associated custom element. */
  name?: string;
  /** Associates the combobox with a form by ID when it is not nested inside that form. */
  form?: string;
  /** Visible label rendered in the same shadow tree as the input. */
  label?: string;
  placeholder?: string;
  /** The `value` of the selected option. `''` means no selection. */
  value?: string;
  /** The text in the input. */
  query?: string;
  /** JS only. The options to list. Set a new array to re-render. */
  options?: ComboboxOption[];
  /** How `query` filters the options. Invalid values fall back to `contains`. */
  filter?: ComboboxFilter;
  /** Whether the popup is open. */
  open?: boolean;
  /** Shows the loading text and marks the listbox busy. */
  loading?: boolean;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  hint?: string;
  error?: string;
  /** Fallback constraint-validation message for the invalid state. Not rendered. */
  invalidMessage?: string;
  /** Accessible name used when there is no visible `label`. */
  ariaLabel?: string;
  resultsLabel?: string;
  oneResultLabel?: string;
  noResultsLabel?: string;
  loadingLabel?: string;
  size?: ComboboxSize;
}
