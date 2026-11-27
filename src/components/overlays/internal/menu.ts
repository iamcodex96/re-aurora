/**
 * Shared by `au-menu` and `au-menu-item` (spec phase5-step7, X4). A component never imports another
 * component's files, so what both need lives here. Literals only.
 */

export const MENU_CLOSE_REASON = {
  escape: 'escape',
  lightDismiss: 'light-dismiss',
  trigger: 'trigger',
  select: 'select',
  tab: 'tab',
  api: 'api',
} as const;

export const MENU_ITEM_TYPE = {
  item: 'item',
  checkbox: 'checkbox',
  radio: 'radio',
} as const;

/** The same eight placements as `POPOVER_PLACEMENT` (Step 4 C15). */
export const MENU_PLACEMENT = {
  top: 'top',
  topStart: 'top-start',
  topEnd: 'top-end',
  bottom: 'bottom',
  bottomStart: 'bottom-start',
  bottomEnd: 'bottom-end',
  start: 'start',
  end: 'end',
} as const;

export type MenuCloseReason = (typeof MENU_CLOSE_REASON)[keyof typeof MENU_CLOSE_REASON];
export type MenuItemType = (typeof MENU_ITEM_TYPE)[keyof typeof MENU_ITEM_TYPE];
export type MenuPlacement = (typeof MENU_PLACEMENT)[keyof typeof MENU_PLACEMENT];

const closeReasons = new Set<string>(Object.values(MENU_CLOSE_REASON));
const itemTypes = new Set<string>(Object.values(MENU_ITEM_TYPE));
const placements = new Set<string>(Object.values(MENU_PLACEMENT));

export const isMenuCloseReason = (value: unknown): value is MenuCloseReason =>
  typeof value === 'string' && closeReasons.has(value);

export const isMenuItemType = (value: unknown): value is MenuItemType =>
  typeof value === 'string' && itemTypes.has(value);

export const isMenuPlacement = (value: unknown): value is MenuPlacement =>
  typeof value === 'string' && placements.has(value);
