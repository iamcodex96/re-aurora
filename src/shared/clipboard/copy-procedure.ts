import { appendPlaced, resolvePlacement } from '../modal-placement';
import { deepActiveElement } from '../modal-target';
import { COPY_EVENT, COPY_FAILURE_REASON, COPY_METHOD } from './copy-types';
import type { CopyFailureReason, CopyResult, CopyTextOptions } from './copy-types';

/** What the procedure reads from the platform. Tests pass a stub; `copyText` passes the real one. */
export interface ClipboardEnvironment {
  document: Document | undefined;
  clipboard: { writeText(text: string): Promise<void> } | undefined;
  isSecureContext: boolean | undefined;
}

/** The real environment, read lazily so that importing the module touches no global. */
export function defaultClipboardEnvironment(): ClipboardEnvironment {
  const scope = globalThis as {
    document?: Document;
    navigator?: { clipboard?: ClipboardEnvironment['clipboard'] };
    isSecureContext?: boolean;
  };
  let clipboard: ClipboardEnvironment['clipboard'];
  try {
    clipboard = scope.navigator?.clipboard;
  } catch {
    clipboard = undefined;
  }
  return { document: scope.document, clipboard, isSecureContext: scope.isSecureContext };
}

type FallbackOutcome = { ok: true } | { ok: false; reason: CopyFailureReason; error?: unknown };

const failure = (reason: CopyFailureReason, error?: unknown): FallbackOutcome =>
  error === undefined ? { ok: false, reason } : { ok: false, reason, error };

const nameOf = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null ? (error as { name?: string }).name : undefined;

const isDenial = (error: unknown): boolean =>
  nameOf(error) === 'NotAllowedError' || nameOf(error) === 'SecurityError';

/** Dispatches `au-copy` once, on a connected target or the document. It never throws. */
function dispatchResult(doc: Document, target: Element | null | undefined, result: CopyResult) {
  try {
    const Custom = doc.createEvent('CustomEvent').constructor as typeof CustomEvent;
    const event = new Custom(COPY_EVENT, {
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: result,
    });
    (target?.isConnected ? target : doc).dispatchEvent(event);
  } catch {
    // A failing listener or an unusual document must not turn a result into a throw.
  }
}

interface SavedState {
  active: Element | null;
  input: { start: number; end: number; direction: 'forward' | 'backward' | 'none' } | undefined;
  ranges: Range[];
}

function saveState(doc: Document): SavedState {
  const active = deepActiveElement(doc);
  let input: SavedState['input'];
  const tag = active?.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea') {
    try {
      const field = active as HTMLInputElement;
      if (field.selectionStart !== null && field.selectionEnd !== null) {
        input = {
          start: field.selectionStart,
          end: field.selectionEnd,
          direction: (field.selectionDirection ?? 'none') as 'forward' | 'backward' | 'none',
        };
      }
    } catch {
      // Some input types throw when their selection is read.
    }
  }
  const ranges: Range[] = [];
  try {
    const selection = doc.getSelection?.();
    for (let index = 0; selection && index < selection.rangeCount; index += 1) {
      ranges.push(selection.getRangeAt(index).cloneRange());
    }
  } catch {
    // A document without selection support restores nothing.
  }
  return { active, input, ranges };
}

function restoreState(doc: Document, saved: SavedState): void {
  try {
    // The document ranges go first: in Chromium, `removeAllRanges()` and `addRange()` also reset the
    // selection of a focused `input` or `textarea`, so doing them last would lose it (AC-6.F12).
    const selection = doc.getSelection?.();
    if (selection) {
      selection.removeAllRanges();
      for (const range of saved.ranges) selection.addRange(range);
    }
    const { active } = saved;
    if (active && active.isConnected && active !== doc.body) {
      (active as HTMLElement).focus({ preventScroll: true });
      if (saved.input) {
        try {
          (active as HTMLInputElement).setSelectionRange(
            saved.input.start,
            saved.input.end,
            saved.input.direction,
          );
        } catch {
          // The element no longer accepts a selection.
        }
      }
    } else {
      (doc.activeElement as HTMLElement | null)?.blur?.();
    }
  } catch {
    // A failed restore never changes the result.
  }
}

function createTextarea(doc: Document, text: string): HTMLTextAreaElement {
  const textarea = doc.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.setAttribute('aria-hidden', 'true');
  textarea.setAttribute('tabindex', '-1');
  textarea.style.cssText =
    'position: fixed; inset-block-start: 0; inset-inline-start: 0; inline-size: 1px; block-size: 1px; padding: 0; border: 0; margin: 0; opacity: 0; pointer-events: none; font-size: 12pt';
  return textarea;
}

/** The `execCommand('copy')` fallback (spec section 2.3, step 5). It never throws. */
function fallbackCopy(doc: Document, text: string): FallbackOutcome {
  if (typeof doc.execCommand !== 'function' || !doc.body) return failure('unsupported');
  const saved = saveState(doc);
  const textarea = createTextarea(doc, text);
  try {
    const placement = resolvePlacement(doc);
    if (!placement) return failure('unsupported');
    appendPlaced(doc, textarea, placement, 'clipboard');
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    // An inert textarea (under a modal that cannot hold it) takes no focus, and `execCommand` would
    // report success without copying anything (spike FS7).
    if (deepActiveElement(doc) !== textarea) return failure('failed');
    try {
      return doc.execCommand('copy') ? { ok: true } : failure('denied');
    } catch (error) {
      return failure(isDenial(error) ? 'denied' : 'failed', error);
    }
  } catch (error) {
    return failure('failed', error);
  } finally {
    textarea.remove();
    restoreState(doc, saved);
  }
}

/**
 * The copy procedure (spec section 2.3) with an injectable environment. It never rejects and never
 * throws, and it calls `writeText` synchronously so that the caller's user activation is still
 * present (F4). The result is dispatched as `au-copy` before the promise resolves.
 */
export function runCopy(
  env: ClipboardEnvironment,
  text: unknown,
  options: CopyTextOptions = {},
): Promise<CopyResult> {
  const doc = env.document;
  const finish = (result: CopyResult): CopyResult => {
    if (doc) dispatchResult(doc, options.target, result);
    return result;
  };
  const none = (reason: CopyFailureReason): Promise<CopyResult> =>
    Promise.resolve(finish({ ok: false, method: COPY_METHOD.none, reason }));

  if (typeof text !== 'string') return none(COPY_FAILURE_REASON.invalid);
  if (text === '') return none(COPY_FAILURE_REASON.empty);
  if (!doc) return none(COPY_FAILURE_REASON.noDocument);

  const { clipboard } = env;
  if (clipboard && typeof clipboard.writeText === 'function' && env.isSecureContext !== false) {
    let attempt: Promise<void>;
    try {
      attempt = Promise.resolve(clipboard.writeText(text));
    } catch (error) {
      attempt = Promise.reject(error);
    }
    return attempt.then(
      () => finish({ ok: true, method: COPY_METHOD.clipboardApi }),
      (error: unknown) => {
        const outcome = fallbackCopy(doc, text);
        if (outcome.ok) return finish({ ok: true, method: COPY_METHOD.execCommand });
        return finish({
          ok: false,
          method: COPY_METHOD.execCommand,
          reason: nameOf(error) === 'NotAllowedError' ? 'denied' : 'failed',
          error,
        });
      },
    );
  }

  const outcome = fallbackCopy(doc, text);
  if (outcome.ok) return Promise.resolve(finish({ ok: true, method: COPY_METHOD.execCommand }));
  const reason = outcome.reason;
  const result: CopyResult =
    reason === COPY_FAILURE_REASON.unsupported
      ? { ok: false, method: COPY_METHOD.none, reason }
      : outcome.error === undefined
        ? { ok: false, method: COPY_METHOD.execCommand, reason }
        : { ok: false, method: COPY_METHOD.execCommand, reason, error: outcome.error };
  return Promise.resolve(finish(result));
}
