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

/** `aria-pressed` tokens the host may forward. `mixed` marks a partially selected toggle. */
export const BUTTON_ARIA_PRESSED = {
  true: 'true',
  false: 'false',
  mixed: 'mixed',
} as const;

/** `aria-expanded` tokens the host may forward. */
export const BUTTON_ARIA_EXPANDED = {
  true: 'true',
  false: 'false',
} as const;

/** `aria-haspopup` tokens the host may forward. The value `false` is omitted, not forwarded. */
export const BUTTON_ARIA_HASPOPUP = {
  true: 'true',
  menu: 'menu',
  listbox: 'listbox',
  tree: 'tree',
  grid: 'grid',
  dialog: 'dialog',
} as const;

export type ButtonAriaPressed = (typeof BUTTON_ARIA_PRESSED)[keyof typeof BUTTON_ARIA_PRESSED];
export type ButtonAriaExpanded = (typeof BUTTON_ARIA_EXPANDED)[keyof typeof BUTTON_ARIA_EXPANDED];
export type ButtonAriaHasPopup = (typeof BUTTON_ARIA_HASPOPUP)[keyof typeof BUTTON_ARIA_HASPOPUP];

/** A normalized token: `value` is null when it is not rendered, `invalid` only for an unknown value. */
export interface NormalizedAriaToken<T extends string> {
  value: T | null;
  invalid: boolean;
}

function normalizeToken<T extends string>(
  value: unknown,
  allowed: ReadonlySet<string>,
  omitted: readonly string[] = [],
): NormalizedAriaToken<T> {
  if (value === undefined || value === null) return { value: null, invalid: false };
  if (typeof value !== 'string') return { value: null, invalid: true };
  const token = value.trim().toLowerCase();
  if (token === '' || omitted.includes(token)) return { value: null, invalid: false };
  return allowed.has(token)
    ? { value: token as T, invalid: false }
    : { value: null, invalid: true };
}

const ariaPressedValues = new Set<string>(Object.values(BUTTON_ARIA_PRESSED));
const ariaExpandedValues = new Set<string>(Object.values(BUTTON_ARIA_EXPANDED));
const ariaHasPopupValues = new Set<string>(Object.values(BUTTON_ARIA_HASPOPUP));

/** Trim and lowercase `aria-pressed`. Unset or empty is not rendered; an unknown value is invalid. */
export const normalizeAriaPressed = (value: unknown): NormalizedAriaToken<ButtonAriaPressed> =>
  normalizeToken(value, ariaPressedValues);

/** Trim and lowercase `aria-expanded`. Unset or empty is not rendered; an unknown value is invalid. */
export const normalizeAriaExpanded = (value: unknown): NormalizedAriaToken<ButtonAriaExpanded> =>
  normalizeToken(value, ariaExpandedValues);

/** Trim and lowercase `aria-haspopup`. `false`, unset and empty are not rendered. */
export const normalizeAriaHasPopup = (value: unknown): NormalizedAriaToken<ButtonAriaHasPopup> =>
  normalizeToken(value, ariaHasPopupValues, ['false']);
