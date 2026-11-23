import type { NAVBAR_TOGGLE_REASON } from './au-navbar.constants';

export type NavbarToggleReason = (typeof NAVBAR_TOGGLE_REASON)[keyof typeof NAVBAR_TOGGLE_REASON];

/** Detail of the `au-navbar-toggle` event, dispatched after every real open or close. */
export interface AuNavbarToggleDetail {
  /** The new state of `open`. */
  open: boolean;
  /** What caused the transition. Programmatic changes are `api`. */
  reason: NavbarToggleReason;
}
