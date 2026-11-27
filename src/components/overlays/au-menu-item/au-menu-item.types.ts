import type { MenuItemType } from '../internal/menu';

/** Public properties supported by the au-menu-item custom element. It is only supported inside an au-menu. */
export interface AuMenuItemProps {
  /** `item` (default), `checkbox` or `radio`. */
  type?: MenuItemType;
  /** Value reported by `au-menu-select`. Defaults to the trimmed text of the item. */
  value?: string;
  /** Checked state of a `checkbox` or `radio` item. The menu writes it on activation; a consumer write dispatches nothing. */
  checked?: boolean;
  /** Radio exclusivity scope inside one menu. Defaults to the empty string. */
  group?: string;
  /** Focusable but not activatable. Owned by the consumer. */
  disabled?: boolean;
}
