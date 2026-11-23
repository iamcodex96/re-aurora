import {
  NAVBAR_COLLAPSE,
  NAVBAR_COLLAPSE_BREAKPOINTS,
  NAVBAR_DEFAULT_COLLAPSE,
  isNavbarCollapse,
} from '../au-navbar.constants';

/**
 * Whether a bar of this inline size is collapsed. The rule is strictly less than the threshold, so
 * 768px with `md` is expanded (it matches `media-breakpoint-up`). `always` and `never` are
 * constant, and an invalid value falls back to `md`.
 */
export function isCollapsed(inlineSize: number, collapse: unknown): boolean {
  const mode = isNavbarCollapse(collapse) ? collapse : NAVBAR_DEFAULT_COLLAPSE;
  if (mode === NAVBAR_COLLAPSE.always) return true;
  if (mode === NAVBAR_COLLAPSE.never) return false;
  return inlineSize < NAVBAR_COLLAPSE_BREAKPOINTS[mode];
}
