import { SIZE } from '../../../foundations/constants';

export const BUTTON_VARIANTS = {
  primary: 'primary',
  secondary: 'secondary',
  outline: 'outline',
  ghost: 'ghost',
  danger: 'danger',
} as const;

export const BUTTON_SIZES = {
  small: SIZE.small,
  medium: SIZE.medium,
  large: SIZE.large,
} as const;

export const BUTTON_TYPES = {
  button: 'button',
  submit: 'submit',
  reset: 'reset',
} as const;

export type ButtonVariant = (typeof BUTTON_VARIANTS)[keyof typeof BUTTON_VARIANTS];
export type ButtonSize = (typeof BUTTON_SIZES)[keyof typeof BUTTON_SIZES];
export type ButtonType = (typeof BUTTON_TYPES)[keyof typeof BUTTON_TYPES];

const buttonVariantValues = new Set<string>(Object.values(BUTTON_VARIANTS));
const buttonSizeValues = new Set<string>(Object.values(BUTTON_SIZES));
const buttonTypeValues = new Set<string>(Object.values(BUTTON_TYPES));

export const isButtonVariant = (value: unknown): value is ButtonVariant =>
  typeof value === 'string' && buttonVariantValues.has(value);

export const isButtonSize = (value: unknown): value is ButtonSize =>
  typeof value === 'string' && buttonSizeValues.has(value);

export const isButtonType = (value: unknown): value is ButtonType =>
  typeof value === 'string' && buttonTypeValues.has(value);
