# au-toast-region

The single per-document outlet for transient notifications. It owns the queue, the timers, the keys of its announcements, the visible stack and the modal placement. Consumers use the `showToast()` service (see [`au-toast`](../au-toast/README.md)). They place the element themselves only to choose its placement and labels.

Status: implemented. Acceptance criteria, decisions and tasks: [`docs/specs/phase5-step4-toast.md`](../../../../docs/specs/phase5-step4-toast.md) (Part D); shared contracts: [`docs/specs/phase5-step4-overlays.md`](../../../../docs/specs/phase5-step4-overlays.md) (Part A).

## Usage

```ts
import '@re-code/aurora/feedback/au-toast-region'; // defines au-toast-region, au-toast and au-icon
import { showToast } from '@re-code/aurora/feedback/au-toast/service';

const handle = showToast({ variant: 'success', title: 'Saved', message: 'report.pdf was saved.' });

showToast({
  key: 'upload',
  message: 'Upload failed.',
  variant: 'danger',
  action: { label: 'Retry', onAction: () => retryUpload() },
});

handle.dismiss();
```

Optional placement and labels, in the app shell, **before** any toast is shown (an early region is ready before the first toast):

```html
<au-toast-region
  placement="top-end"
  label="Benachrichtigungen"
  dismiss-label="Schließen"
></au-toast-region>
```

Without a region in the page, the first `showToast()` appends one to `document.body`. From a script in `<head>` (no `body` yet), creating the region waits for `DOMContentLoaded`.

## Properties

| Property / attribute             | Type                   | Default         | Reflected | Description                                                                                       |
| -------------------------------- | ---------------------- | --------------- | --------- | ------------------------------------------------------------------------------------------------- |
| `placement`                      | `ToastRegionPlacement` | `bottom-end`    | yes       | Viewport corner or edge of the stack. Invalid values stay reflected and render as `bottom-end`.   |
| `max-visible` (`maxVisible`)     | `number`               | `3`             | yes       | Maximum toasts shown at once. Integers `>= 1` apply. Anything else behaves as `3`.                |
| `label`                          | `string`               | `Notifications` | no        | Accessible name of the landmark. Trimmed. An empty or whitespace value falls back to the default. |
| `dismiss-label` (`dismissLabel`) | `string`               | `Dismiss`       | no        | Accessible name of every toast's dismiss button. Trimmed, with the same fallback.                 |

`popover` is written by the component (the only writer). There are no disabled, readonly, invalid or loading states.

`placement` is one of `top-start`, `top-center`, `top-end`, `bottom-start`, `bottom-center`, `bottom-end`. `start` and `end` are inline sides, so they follow RTL. The region is inset from the viewport edges by `--aurora-toast-region-offset` (default `1rem`). Its inline size is `min(var(--aurora-toast-inline-size, 24rem), 100vw - 2 * offset)`. Toasts stack in a column separated by `--aurora-toast-gap`.

## Methods

These are the transport for the service. They are documented, but consumers should use `showToast`.

| Method                                                      | Description                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `enqueue(id: string, options: ToastOptions): Promise<void>` | Adds or dedupes a toast under `id`. Options are normalized as in `showToast`.  |
| `dismiss(id: string): Promise<void>`                        | Removes a visible or queued toast. Dispatches nothing. Unknown ids do nothing. |

## Events

| Event               | Detail           | Bubbles | Composed | Cancelable | When                                                                         |
| ------------------- | ---------------- | ------: | -------: | ---------: | ---------------------------------------------------------------------------- |
| `au-before-dismiss` | `{ reason, id }` |     yes |      yes |        yes | Before a dismissal the toast starts: dismiss button, action, or its timeout. |

- It is dispatched **by the region, on the `au-toast` element**. Outside the region, `event.target` is the `au-toast-region` host.
- `reason` is `'dismiss-button'`, `'timeout'` or `'action'`. `id` is the handle's id.
- Canceled `'dismiss-button'` or `'action'`: the toast stays, and its timer, if any, keeps running. Canceled `'timeout'`: the toast stays and becomes persistent until a dedupe restarts it.
- `handle.dismiss()`, `region.dismiss(id)` and promotions dispatch **no** event.
- The action callback `onAction(handle)` runs first, then the `'action'` dismissal. An exception thrown by `onAction` is reported with `reportError` and does not stop the dismissal or the queue.

## Queue rules

- FIFO: toasts beyond `max-visible` wait. When a visible toast leaves, the oldest queued toast is promoted at the moment the dismissal is decided (no exit animation), announced, and its timer starts.
- Raising `max-visible` promotes queued toasts at once. Lowering it never hides a visible toast.
- **Dedupe by `key`:** a visible `id` has its content replaced, its timer restarted from the full new duration, and it is re-announced; no item is added and its position is unchanged. A queued `id` is updated in place and keeps its position, with no announcement. An `id` that already left is a new toast.
- Visible order = DOM order = arrival order, for every placement.

## Timers and pause

All running timers pause together while **any** of these holds: the pointer is over the region (`pointerenter` / `pointerleave`), focus is inside the region, or `document.visibilityState` is `hidden`. They resume with their remaining time when none holds.

## Announcements

The region has **no live elements of its own**. A toast is announced through the document announcer (`announce()` from `src/shared/live-announcer`, [README](../../../shared/live-announcer/README.md)), which owns a polite `role="status"` and an assertive `role="alert"` element (each `aria-atomic="true"`, never `aria-live`) in a visually hidden host that moves into the topmost modal dialog by itself. `danger` uses the assertive element, the other variants the polite one, unless `live` overrides it. No visible toast element carries a live role, so nothing is announced twice.

A toast is announced by **writing its text into the document announcer**, as a single text node, keyed `au-toast:<id>`: wait until the announcer's host has been in place without interruption for 250 ms, set the text to `''`, write it 100 ms later, space writes in the same element at least 500 ms apart (so a toast and any other `announce()` caller share one interval), and clear the text 7000 ms after the write. Enqueuing the same id again before the text was written replaces it, so the latest text is heard once. A region that drops its state (R3, R13) cancels its pending texts with `cancelAnnouncement()`. Dismissing a toast before its text was written does not cancel the text (to be recorded under Phase 6). These delays are internal and may be tuned.

## Under a modal dialog

A modal dialog makes everything outside it inert, and the top layer alone does not escape that (measured: a `popover="manual"` region above the modal is still inert). So **the region moves itself into the topmost modal dialog** and back home when it closes:

- **Target:** the deep focus chain is walked (`document.activeElement` through shadow roots, then up through `assignedSlot`, `parentElement` and the shadow host) to the first `dialog` that matches `:modal`. Otherwise the last `dialog:modal` in the document. Otherwise there is no modal and the target is home.
- **Insertion:** `dialog.append(region)` for a light-DOM dialog, `root.host.append(region)` for a dialog in a shadow root. The region then verifies it is a flat-tree descendant of that dialog. If not, it moves home and logs one warning naming `au-toast-region` and the host's tag. `au-dialog` passes the check because it slots its default content inside its modal `<dialog>`. There is no tag check and no dependency on `overlays` (R20).
- **After every move**, the popover is shown again, so the region is above the dialog.
- **Home** is the parent and next sibling the region had at its last connect that was not one of its own moves. The region moves back when the dialog it visits closes (it listens for `close` on that dialog).
- **Triggers:** a document-level capture `focusin` (deferred to a microtask), every `enqueue`, and the `close` of the dialog it visits. The region never moves while focus is inside it, except when the dialog it visits closes, or when it re-homes after being unmounted with the dialog.
- **State survives moves:** queue, visible items, remaining timer time and pending announcements stay. A move is an internal re-sync: no event is dispatched. Pending texts belong to the document announcer, which places itself, so a move of the region does not restart their settle delay.
- **Unmounted with its dialog:** if the region is removed from the document while it visits a modal (for example a framework unmounting the dialog), it re-appends itself to home. A region removed from its home is a deliberate removal: its timers pause, and the next `showToast()` creates a new region. If the old one is connected again while another is registered, it logs one warning naming `second` and drops its queue.

Accepted, documented consequences:

- Inside an `au-dialog`, the region is in the default slot. Its toasts sit in the Tab order **between the close button and the actions**.
- Escape with focus on a toast inside a dialog closes the dialog (the native `cancel`). It does not dismiss the toast.
- A click on a toast does not light-dismiss a `light-dismiss` dialog.
- An `au-popover` that is open when a toast is clicked closes by light dismiss, because the region is outside it.
- A modal dialog inside a third-party shadow root that does not slot light-DOM content into the dialog fails the flat-tree check: toasts stay at home and are inert while it is open, with one warning.
- A non-modal `au-dialog`: no move, and the toasts stay usable.

## Top layer and degraded mode

The region sets `popover="manual"` on its host and shows it on every connect and move. The host has `pointer-events: none` and the items have `pointer-events: auto`, so the empty parts of the region never block the page. **Without the Popover API** the region sets no `popover`, uses `position: fixed` with `--aurora-toast-region-z-index`, and logs one `console.warn` per document naming `au-toast-region` and "Popover API". It still re-parents. Inside an `au-dialog` it then renders in the dialog body: the documented degraded mode.

## One region per document

A connected region registers itself on its document under `Symbol.for('@re-code/aurora/toast-region')` if no connected region is registered yet. A second one logs one warning (naming `second`) and does not register. The service uses the registered region, otherwise the first `au-toast-region` in the document, otherwise it creates one.

## Focus

- Toasts **never take focus**: showing, updating, promoting, re-announcing and moving the region never move focus.
- When the toast that contains focus leaves, for any reason, focus moves to the dismiss button of the toast now at the same index (the next one), or else of the previous one.
- If no toast is left, focus moves to the **return target**: the element that was deep-focused just before focus entered the region. It is used only if it is still connected, visible, and focusing it actually moves focus to it.
- Otherwise focus is left where the platform puts it (`<body>`).

## Keyboard

The toasts are in the Tab order at the region's DOM position: the end of `body` for an auto-created region, or wherever the consumer placed it, or the dialog's default slot. There is no global shortcut in v1.

## Shadow structure, parts and custom properties

```text
#shadow-root
  section[part=stack][role=region][aria-label=<label>][hidden when no visible toast]
    au-toast[exportparts=...] ...                    (one per visible toast, arrival order)
```

- **Parts:** `stack`. The items are exposed with `exportparts="toast, icon, content, title, message, action, dismiss"`.
- **Custom properties:** `--aurora-toast-region-offset` (default `1rem`), `--aurora-toast-region-z-index` (degraded mode only), `--aurora-toast-gap` (default `0.5rem`), `--aurora-toast-inline-size` (default `24rem`). The item custom properties are listed in the [`au-toast` README](../au-toast/README.md#css-custom-properties).

## Accessibility

- **Landmark:** `role="region"` with the `label` name. It is hidden while empty, so screen readers do not list an empty landmark.
- **Announcements:** see above. The visible items carry no live semantics.
- **Motion:** a toast enters with an opacity and translate transition and leaves instantly. Under `prefers-reduced-motion: reduce`, every transition is `0s`.
- **Not verified with real screen readers yet:** this is a Phase 6 item.

## Non-goals

See the [`au-toast` README](../au-toast/README.md#non-goals).
