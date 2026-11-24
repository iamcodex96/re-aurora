# Clipboard service

`copyText(text, options?)` copies text to the clipboard. It is the only public module under `src/shared/`, exported as `@re-code/aurora/clipboard` (a `dist/collection` module, like the toast service). It holds no state and defines no element. The contract and the evidence behind it are in `docs/specs/phase5-step6-foundations.md`, section 2.

```ts
import { copyText } from '@re-code/aurora/clipboard';

button.addEventListener('click', async () => {
  const result = await copyText(code, { target: button });
  // { ok: true, method: 'clipboard-api' | 'exec-command' }
  // { ok: false, method, reason, error? }
});
```

- **Never rejects, never throws.** There is no need for `try` around a copy. Call it from a user gesture, because browsers require one: `writeText` is called synchronously in the same task, with no `await` before it.
- **Fallback.** When `navigator.clipboard.writeText` is missing, the context is not secure, or it rejected, the service copies with `execCommand('copy')` on a hidden, read-only `textarea`, then restores focus, an input's selection and the document ranges. Inside a modal dialog the textarea goes into the dialog's insertion host, else the copy would silently fail. A textarea that does not take focus counts as `failed`.
- **Result.** `CopyResult` is `{ ok: true, method }` or `{ ok: false, method, reason, error? }`. `reason` is one of `invalid` (not a string), `empty`, `no-document`, `denied`, `unsupported`, `failed`. **`CopyFailureReason` may gain values in a minor release**, so keep a `default` branch. When the async API was tried, the reason comes from its rejection (`denied` only for `NotAllowedError`).
- **Event.** One `au-copy` per call, on `options.target` (a connected element) or `document`. It bubbles, is composed, is not cancelable, and its `detail` is the result and never the text. See `docs/EVENTS.md`.
- **Text is copied untrimmed**, because it may be code. The service announces nothing: the component announces its own localized text through the announcer.
- **Known limits.** A selection inside a shadow root is not restored. The fallback moves focus out and back within one task, so the focused element gets `focusout` and `focusin` and a page `copy` listener that calls `preventDefault()` decides what is copied. Firefox, WebKit, a cross-origin frame and a document without focus are not measured yet (Phase 6).

`copy-procedure.ts` holds `runCopy` with an injectable environment (used by the unit tests). `copy-types.ts` holds the constants and types. Neither is public on its own.
