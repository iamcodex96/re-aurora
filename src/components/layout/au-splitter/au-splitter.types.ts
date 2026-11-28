import type { SplitterOrientation } from './au-splitter.constants';

/** Public properties supported by the au-splitter custom element. */
export interface AuSplitterProps {
  /** Layout of the panes: `horizontal` puts them side by side, `vertical` stacks them. */
  orientation?: SplitterOrientation;
  /** The start pane's share of the container's main size, in percent. */
  value?: number;
  min?: number;
  max?: number;
  /** Change of one arrow key, in percent. */
  step?: number;
  /** Accessible name of the separator. Defaults to `Resize panes`. */
  label?: string;
  disabled?: boolean;
}

/** Detail of the `au-splitter-change` event. */
export interface AuSplitterChangeDetail {
  value: number;
}
