import type { MenuCloseReason, MenuPlacement } from '../internal/menu';

export type { MenuCloseReason, MenuPlacement };

/** Detail of `au-menu-select`. `checked` is the state after the activation, or `null` for a plain item. */
export interface AuMenuSelectDetail {
  value: string;
  item: HTMLElement;
  checked: boolean | null;
}

/** Detail of `au-close`. */
export interface AuMenuCloseDetail {
  reason: MenuCloseReason;
}
