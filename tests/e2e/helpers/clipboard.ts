import type { BrowserContext, Page } from '@playwright/test';

/** The built modules the fixtures import (they have no component tag, so they are explicit paths). */
export const CLIPBOARD_MODULE = '/dist/collection/shared/clipboard/clipboard.js';

/** What the page records about each `au-copy` it sees at the document. */
export interface RecordedCopy {
  /** Tag and id of `event.target` at the document, for example `div#host`, or `#document`. */
  target: string;
  /** Tag and id of `event.composedPath()[0]`. */
  origin: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: { ok: boolean; method: string; reason?: string; error?: unknown };
}

declare global {
  interface Window {
    __ready?: boolean;
    __copyText?: (text: string) => Promise<unknown>;
    __copyResults?: Array<{ ok: boolean; method: string; reason?: string; error?: unknown }>;
    __copyEvents?: RecordedCopy[];
    __bindCopy?: (button: Element, text: string) => void;
    __textareaParents?: string[];
    __readClipboardText?: () => Promise<string>;
  }
}

/**
 * Grant the clipboard permissions. `both` lets `writeText` succeed. `read` alone makes `writeText`
 * reject with `NotAllowedError` while `readText()` still works for the read-back (spike FS1, FS6).
 */
export const grantClipboard = (context: BrowserContext, which: 'both' | 'read'): Promise<void> =>
  context.grantPermissions(
    which === 'both' ? ['clipboard-read', 'clipboard-write'] : ['clipboard-read'],
  );

/**
 * Init script: removes `navigator.clipboard`, so the service has no async API. The original getter
 * is kept behind `window.__readClipboardText`, because the test still reads the clipboard back.
 */
export function removeAsyncClipboard(): void {
  const descriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard');
  const original = descriptor?.get;
  window.__readClipboardText = () => (original?.call(navigator) as Clipboard).readText();
  Object.defineProperty(Navigator.prototype, 'clipboard', {
    configurable: true,
    get: () => undefined,
  });
}

/** Init script: `document.execCommand` returns `false`, as when the engine refuses a copy. */
export function execCommandReturnsFalse(): void {
  document.execCommand = () => false;
}

/** The clipboard text, read back through the page (spec: `navigator.clipboard.readText()`). */
export const readClipboard = (page: Page): Promise<string> =>
  page.evaluate(() =>
    window.__readClipboardText ? window.__readClipboardText() : navigator.clipboard.readText(),
  );

/** Module-script prelude of a copy fixture: the service, a click binder and an `au-copy` recorder. */
const COPY_PRELUDE = `
import { copyText } from '${CLIPBOARD_MODULE}';
const describe = (node) =>
  node && node.tagName ? node.tagName.toLowerCase() + (node.id ? '#' + node.id : '') : '#document';
window.__copyText = copyText;
window.__copyResults = [];
window.__copyEvents = [];
window.__textareaParents = [];
document.addEventListener('au-copy', (event) => {
  window.__copyEvents.push({
    target: describe(event.target),
    origin: describe(event.composedPath()[0]),
    bubbles: event.bubbles,
    composed: event.composed,
    cancelable: event.cancelable,
    detail: event.detail,
  });
});
new MutationObserver((mutations) => {
  for (const mutation of mutations)
    for (const node of mutation.addedNodes)
      if (node.tagName === 'TEXTAREA') window.__textareaParents.push(describe(mutation.target));
}).observe(document, { childList: true, subtree: true });
window.__bindCopy = (button, text) =>
  button.addEventListener('click', async () => {
    window.__copyResults.push(await copyText(text, { target: button }));
  });
`;

/** The markup that loads the prelude, runs `setup`, and then sets `window.__ready`. */
export const copyFixtureScript = (setup: string): string =>
  `<script type="module">${COPY_PRELUDE}\n${setup}\nwindow.__ready = true;</script>`;

/** Wait until the fixture's module script has run. */
export const waitForFixture = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => window.__ready === true);

/** The result of the nth copy that a bound button made, after waiting for it. */
export async function copyResult(
  page: Page,
  index = 0,
): Promise<NonNullable<Window['__copyResults']>[number]> {
  await page.waitForFunction((position) => (window.__copyResults?.length ?? 0) > position, index);
  return page.evaluate((position) => {
    const { ok, method, reason } = window.__copyResults![position]!;
    return { ok, method, ...(reason === undefined ? {} : { reason }) };
  }, index);
}

/** Every `au-copy` recorded at the document, with the detail reduced to its comparable fields. */
export const copyEvents = (page: Page): Promise<RecordedCopy[]> =>
  page.evaluate(() =>
    (window.__copyEvents ?? []).map((event) => {
      const { ok, method, reason } = event.detail;
      return { ...event, detail: { ok, method, ...(reason === undefined ? {} : { reason }) } };
    }),
  );
