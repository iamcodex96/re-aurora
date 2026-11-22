/** Public properties supported by the au-radio custom element. It is only supported inside an au-radio-group. */
export interface AuRadioProps {
  /** Value the group takes when this radio is selected. Defaults to `on`. */
  value?: string;
  /** Visible label text, used when the default slot is empty. */
  label?: string;
  /** Excludes the radio from selection and keyboard navigation. Owned by the consumer. */
  disabled?: boolean;
  /** Whether the radio is selected. Written by the group; a consumer write selects or clears through the group. */
  checked?: boolean;
}
