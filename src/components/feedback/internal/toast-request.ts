/**
 * The internal request event (R17). An `au-toast` dispatches it on its own host when its buttons
 * are used, and the region handles it. It bubbles, is not composed and not cancelable. It follows
 * the `au-item-update` pattern and is not part of the public contract.
 */
export const TOAST_REQUEST_EVENT = 'au-toast-request';

export type ToastRequestReason = 'dismiss-button' | 'action';

export interface ToastRequestDetail {
  reason: ToastRequestReason;
}
