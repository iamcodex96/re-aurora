/**
 * The public constants of the menu (`@re-code/aurora/overlays/au-menu/constants`). Literals only:
 * this file is published as plain ESM, where a relative runtime import without a file extension does
 * not resolve in Node. The values are the same as in the shared `../internal/menu.ts` that both
 * components use; a unit test pins them to each other.
 */

/** Why a menu closed. The platform decides `escape`, `light-dismiss` and `trigger`; the menu picks the rest. */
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

/** Side and alignment relative to the trigger: the same eight values as `POPOVER_PLACEMENT`. */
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
