/** Constants and types of the clipboard service. Public through `clipboard.ts`. */

export const COPY_EVENT = 'au-copy';

export const COPY_METHOD = {
  clipboardApi: 'clipboard-api',
  execCommand: 'exec-command',
  none: 'none',
} as const;

export const COPY_FAILURE_REASON = {
  invalid: 'invalid',
  empty: 'empty',
  noDocument: 'no-document',
  denied: 'denied',
  unsupported: 'unsupported',
  failed: 'failed',
} as const;

export type CopyMethod = (typeof COPY_METHOD)[keyof typeof COPY_METHOD];

/** May gain values in a minor release: keep a `default` branch when switching on it. */
export type CopyFailureReason = (typeof COPY_FAILURE_REASON)[keyof typeof COPY_FAILURE_REASON];

export type CopyResult =
  | { ok: true; method: 'clipboard-api' | 'exec-command' }
  | { ok: false; method: CopyMethod; reason: CopyFailureReason; error?: unknown };

/** The `detail` of `au-copy`. It never contains the copied text. */
export type AuCopyDetail = CopyResult;

export interface CopyTextOptions {
  /** Element that dispatches `au-copy`. A missing or disconnected target means `document`. */
  target?: Element | null;
}
