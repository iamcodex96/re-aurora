import type { LabelSize } from './au-label.constants';

export interface AuLabelProps {
  /** Associates the native label with a labelable element in the same DOM tree scope. */
  htmlFor?: string;
  required?: boolean;
  size?: LabelSize;
}
