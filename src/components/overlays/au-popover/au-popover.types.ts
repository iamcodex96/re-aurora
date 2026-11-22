import type { PopoverCloseReason, PopoverPlacement } from './au-popover.constants';

export type { PopoverCloseReason, PopoverPlacement };

/** Reasons for a close that the platform performs and the component did not request. Never `'api'`. */
export type PopoverBeforeCloseReason = Exclude<PopoverCloseReason, 'api'>;

export interface AuPopoverBeforeCloseDetail {
  reason: PopoverBeforeCloseReason;
}

export interface AuPopoverCloseDetail {
  reason: PopoverCloseReason;
}
