/** Values of the `collapse` prop: a breakpoint name, `always` or `never`. */
export const NAVBAR_COLLAPSE = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
  xxl: 'xxl',
  always: 'always',
  never: 'never',
} as const;

export type NavbarCollapse = (typeof NAVBAR_COLLAPSE)[keyof typeof NAVBAR_COLLAPSE];

/**
 * Collapse thresholds in px. They equal `tokens.json` `breakpoints` (checked by a unit test), and
 * are not imported from the generated token module because of the Step 4 generated-constants
 * packaging bug. The bar is collapsed when its inline size is strictly less than the threshold.
 */
export const NAVBAR_COLLAPSE_BREAKPOINTS = {
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
  xxl: 1400,
} as const;

/** The default `collapse` value, also the fallback for an invalid one. */
export const NAVBAR_DEFAULT_COLLAPSE = NAVBAR_COLLAPSE.md;

const navbarCollapseValues = new Set<string>(Object.values(NAVBAR_COLLAPSE));

export const isNavbarCollapse = (value: unknown): value is NavbarCollapse =>
  typeof value === 'string' && navbarCollapseValues.has(value);

/** Why `au-navbar-toggle` fired. */
export const NAVBAR_TOGGLE_REASON = {
  menuButton: 'menu-button',
  escape: 'escape',
  link: 'link',
  outside: 'outside',
  focusOut: 'focus-out',
  resize: 'resize',
  api: 'api',
} as const;

/** The default accessible name of the `<nav>` landmark. Localizable through the `label` prop. */
export const NAVBAR_DEFAULT_LABEL = 'Main';

/** The default text of the menu button. Localizable through the `menu-label` prop. */
export const NAVBAR_DEFAULT_MENU_LABEL = 'Menu';
