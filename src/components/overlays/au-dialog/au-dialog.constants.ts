export const DIALOG_SIZE = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

/** Where the box sits. `start` and `end` are inline sides and mirror under RTL. */
export const DIALOG_PLACEMENT = {
  center: 'center',
  start: 'start',
  end: 'end',
  top: 'top',
  bottom: 'bottom',
} as const;

/** Why a dialog closed. `api` is reported by after-events only; it is never a before-event reason. */
export const DIALOG_CLOSE_REASON = {
  escape: 'escape',
  closeButton: 'close-button',
  backdrop: 'backdrop',
  api: 'api',
} as const;

export const DIALOG_DEFAULT_CLOSE_LABEL = 'Close';

/** Plural alias follows the naming convention used by existing component APIs. */
export const DIALOG_SIZES = DIALOG_SIZE;

export type DialogSize = (typeof DIALOG_SIZE)[keyof typeof DIALOG_SIZE];
export type DialogPlacement = (typeof DIALOG_PLACEMENT)[keyof typeof DIALOG_PLACEMENT];
export type DialogCloseReason = (typeof DIALOG_CLOSE_REASON)[keyof typeof DIALOG_CLOSE_REASON];

const sizes = new Set<string>(Object.values(DIALOG_SIZE));
const placements = new Set<string>(Object.values(DIALOG_PLACEMENT));
const closeReasons = new Set<string>(Object.values(DIALOG_CLOSE_REASON));

export const isDialogSize = (value: unknown): value is DialogSize =>
  typeof value === 'string' && sizes.has(value);

export const isDialogPlacement = (value: unknown): value is DialogPlacement =>
  typeof value === 'string' && placements.has(value);

export const isDialogCloseReason = (value: unknown): value is DialogCloseReason =>
  typeof value === 'string' && closeReasons.has(value);
