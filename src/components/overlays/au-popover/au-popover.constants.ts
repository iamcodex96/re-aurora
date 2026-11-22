/** Side and alignment of a popover relative to its anchor. `start` and `end` are inline sides. */
export const POPOVER_PLACEMENT = {
  top: 'top',
  topStart: 'top-start',
  topEnd: 'top-end',
  bottom: 'bottom',
  bottomStart: 'bottom-start',
  bottomEnd: 'bottom-end',
  start: 'start',
  end: 'end',
} as const;

/** Why a popover closed. `api` is reported by `au-close` only; it is never a before-event reason. */
export const POPOVER_CLOSE_REASON = {
  escape: 'escape',
  lightDismiss: 'light-dismiss',
  trigger: 'trigger',
  api: 'api',
} as const;

/** Plural alias follows the naming convention used by existing component APIs. */
export const POPOVER_PLACEMENTS = POPOVER_PLACEMENT;

export type PopoverPlacement = (typeof POPOVER_PLACEMENT)[keyof typeof POPOVER_PLACEMENT];
export type PopoverCloseReason = (typeof POPOVER_CLOSE_REASON)[keyof typeof POPOVER_CLOSE_REASON];

const placements = new Set<string>(Object.values(POPOVER_PLACEMENT));
const closeReasons = new Set<string>(Object.values(POPOVER_CLOSE_REASON));

export const isPopoverPlacement = (value: unknown): value is PopoverPlacement =>
  typeof value === 'string' && placements.has(value);

export const isPopoverCloseReason = (value: unknown): value is PopoverCloseReason =>
  typeof value === 'string' && closeReasons.has(value);
