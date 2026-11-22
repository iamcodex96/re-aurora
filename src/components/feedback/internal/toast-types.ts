import type {
  ToastDismissReason,
  ToastLive,
  ToastRegionPlacement,
  ToastVariant,
} from './toast-constants';

export type { ToastDismissReason, ToastLive, ToastRegionPlacement, ToastVariant };

/** What `showToast()` returns, and what an action callback receives (R4). */
export interface ToastHandle {
  /** `options.key` when given, otherwise a generated `au-toast-<n>`. */
  readonly id: string;
  /** Removes the toast, visible or queued. Does nothing when it has already left. Dispatches no event. */
  dismiss(): void;
}

export interface ToastAction {
  /** Text of the action button. Trimmed. An empty label drops the action. */
  label: string;
  /** Called with a handle of the same `id` before the `'action'` dismissal (R18). */
  onAction?: (handle: ToastHandle) => void;
}

export interface ToastOptions {
  /** Plain text. */
  message: string;
  /** Plain text. */
  title?: string;
  /** Default `info`. */
  variant?: ToastVariant;
  /** In ms. `0` is persistent. Defaults by variant (R6). A toast with an `action` is always persistent. */
  duration?: number;
  /** Dedupe key. It becomes the toast's `id` (R4). */
  key?: string;
  /** Which announcer is used. Default by variant (R8). */
  live?: ToastLive;
  /** Announcement text override (R9). */
  announce?: string;
  action?: ToastAction;
}

/** `detail` of `au-before-dismiss` on a toast (R17). `id` is additive to O8. */
export interface AuToastBeforeDismissDetail {
  reason: ToastDismissReason;
  id: string;
}
