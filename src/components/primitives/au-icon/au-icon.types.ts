import type { IconName } from '../../../foundations/icons/icon.constants.js';
import type { AuIconSize } from './au-icon.constants.js';

export interface AuIconProps {
  icon?: IconName;
  /** @deprecated Use `icon`. */
  name?: IconName;
  size?: AuIconSize;
  color?: string;
  fill?: string;
  strokeWidth?: number;
  ariaLabel?: string;
  decorative?: boolean;
}
