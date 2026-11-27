import type { SegmentedOptionMode } from '../internal/segmented';

/** Public properties supported by the au-segmented-option custom element. It is only supported inside an au-segmented-control. */
export interface AuSegmentedOptionProps {
  /** Value the group takes when this option is selected. Defaults to `on`. */
  value?: string;
  /** Visible label text, used when the default slot is empty. */
  label?: string;
  /** Excludes the option from selection and keyboard navigation. Owned by the consumer. */
  disabled?: boolean;
  /** Whether the option is selected. Written by the group; a consumer write selects or clears through the group. */
  selected?: boolean;
  /** `radio` or `toggle`. Parent-owned: the group writes it; do not set it. */
  mode?: SegmentedOptionMode;
}
