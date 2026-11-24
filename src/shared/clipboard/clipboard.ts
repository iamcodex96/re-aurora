import { defaultClipboardEnvironment, runCopy } from './copy-procedure';
import type { CopyResult, CopyTextOptions } from './copy-types';

export { COPY_EVENT, COPY_FAILURE_REASON, COPY_METHOD } from './copy-types';
export type {
  AuCopyDetail,
  CopyFailureReason,
  CopyMethod,
  CopyResult,
  CopyTextOptions,
} from './copy-types';

/**
 * Copy `text` to the clipboard. It never rejects and never throws: the promise always resolves to a
 * `CopyResult`. Call it from a user gesture (a click handler), because browsers require one.
 *
 * It uses `navigator.clipboard.writeText` when it can, and falls back to `execCommand('copy')` on a
 * hidden textarea when the async API is missing or was rejected. It dispatches `au-copy` once, on
 * `options.target` when that is a connected element, else on `document`. Whitespace is copied
 * untrimmed. It announces nothing: the caller announces its own localized text.
 */
export function copyText(text: string, options?: CopyTextOptions): Promise<CopyResult> {
  return runCopy(defaultClipboardEnvironment(), text, options);
}
