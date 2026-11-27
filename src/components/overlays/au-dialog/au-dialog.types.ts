import type { DialogCloseReason, DialogPlacement, DialogSize } from './au-dialog.constants';

export type { DialogCloseReason, DialogPlacement, DialogSize };

/** Reasons for a close that the dialog starts itself. Never `'api'`. */
export type DialogBeforeCloseReason = Exclude<DialogCloseReason, 'api'>;

export interface AuDialogBeforeCloseDetail {
  reason: DialogBeforeCloseReason;
}

export interface AuDialogCloseDetail {
  reason: DialogCloseReason;
  returnValue: string;
}
