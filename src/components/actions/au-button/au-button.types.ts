import type { ButtonSize, ButtonType, ButtonVariant } from './au-button.constants';

export interface AuButtonProps {
  ariaLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  size?: ButtonSize;
  type?: ButtonType;
  variant?: ButtonVariant;
}
