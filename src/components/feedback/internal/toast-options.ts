import {
  TOAST_DEFAULT_DURATION,
  TOAST_LIVE,
  TOAST_VARIANT,
  isToastLive,
  isToastVariant,
} from './toast-constants';
import type { ToastLive, ToastVariant } from './toast-constants';
import type { ToastAction, ToastOptions } from './toast-types';

export interface NormalizedToast {
  valid: true;
  variant: ToastVariant;
  title: string;
  message: string;
  /** Effective duration in ms. `0` is persistent. */
  duration: number;
  live: ToastLive;
  /** The text written to the announcer (R9). */
  announcement: string;
  /** Absent when no action was given, or when it was dropped. */
  action: ToastAction | undefined;
  /** Messages for the caller to log with `console.warn`. */
  warnings: string[];
}

export interface InvalidToast {
  valid: false;
  warnings: string[];
}

export type NormalizeToastResult = NormalizedToast | InvalidToast;

const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const joinTitleAndMessage = (title: string, message: string): string => {
  if (!title) return message;
  if (!message) return title;
  return /[.!?:]$/.test(title) ? `${title} ${message}` : `${title}. ${message}`;
};

/**
 * Normalizes `showToast()` options (R5, R6, R9). It never throws. Invalid input gives
 * `{ valid: false }` with one warning, and recoverable input problems are reported in `warnings`.
 * Pure: it logs nothing, so the caller decides where the warnings go.
 */
export function normalizeToastOptions(options: ToastOptions): NormalizeToastResult {
  const source = (options ?? {}) as Partial<ToastOptions>;
  const message = trimmed(source.message);
  const title = trimmed(source.title);
  if (!message && !title) {
    return {
      valid: false,
      warnings: ['[showToast] Nothing was shown: both "message" and "title" are empty.'],
    };
  }

  const warnings: string[] = [];
  const variant = isToastVariant(source.variant) ? source.variant : TOAST_VARIANT.info;
  const live = isToastLive(source.live)
    ? source.live
    : variant === TOAST_VARIANT.danger
      ? TOAST_LIVE.assertive
      : TOAST_LIVE.polite;

  let action: ToastAction | undefined;
  if (source.action !== undefined && source.action !== null) {
    const label = trimmed(source.action.label);
    if (label) {
      action =
        typeof source.action.onAction === 'function'
          ? { label, onAction: source.action.onAction }
          : { label };
    } else {
      warnings.push('[showToast] The "action" has no label, so it was dropped.');
    }
  }

  const variantDefault = variant === TOAST_VARIANT.danger ? 0 : TOAST_DEFAULT_DURATION;
  const requested = source.duration;
  const duration = action
    ? 0
    : typeof requested === 'number' && Number.isFinite(requested) && requested >= 0
      ? requested
      : variantDefault;

  const announce = trimmed(source.announce);
  return {
    valid: true,
    variant,
    title,
    message,
    duration,
    live,
    announcement: announce || joinTitleAndMessage(title, message),
    action,
    warnings,
  };
}
