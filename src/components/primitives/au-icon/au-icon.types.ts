import type { IconName } from '../../../foundations/icons/icon.constants.js';
import type { AuIconSize } from './au-icon.constants.js';

export interface AuIconProps {
  name?: IconName;
  size?: AuIconSize;
  strokeWidth?: number;
  ariaLabel?: string;
  decorative?: boolean;
}
