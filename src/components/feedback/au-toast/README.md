# au-toast

One rendered notification: an icon for the variant, an optional title, a message, an optional action and a dismiss button. It has the shape of `au-alert`, without its live-region role (the region announces) and without being optionally dismissible (a toast can always be dismissed).

**`au-toast` is rendered only by `au-toast-region`, inside the region's shadow root.** A standalone `<au-toast>` in a page is unsupported in v1: it is not announced and it is not queued. Consumers show toasts with the `showToast()` service. See [`au-toast-region`](../au-toast-region/README.md) for the queue, the timers, the announcements and the modal behavior.

Status: implemented (the item), together with its region and service. Acceptance criteria, decisions and tasks: [`docs/specs/phase5-step4-toast.md`](../../../../docs/specs/phase5-step4-toast.md) (Part D); shared contracts: [`docs/specs/phase5-step4-overlays.md`](../../../../docs/specs/phase5-step4-overlays.md) (Part A).

## Usage

```ts
import '@re-code/aurora/feedback/au-toast-region'; // defines au-toast-region, au-toast and au-icon
import { showToast } from '@re-code/aurora/feedback/au-toast/service';
import { TOAST_VARIANT, TOAST_DISMISS_REASON } from '@re-code/aurora/feedback/au-toast/constants';

showToast({ variant: TOAST_VARIANT.success, title: 'Saved', message: 'report.pdf was saved.' });
```

## The service: `showToast`

Published at `./feedback/au-toast/service`. It may export only `showToast` and the types below. It defines no custom element, it is safe to import on a server, and it keeps no queue state of its own: the region owns the queue (R2).

```ts
export interface ToastAction {
  label: string;
  onAction?: (handle: ToastHandle) => void;
}

export interface ToastOptions {
  message: string; // plain text
  title?: string; // plain text
  variant?: ToastVariant; // 'info' | 'success' | 'warning' | 'danger'; default 'info'
  duration?: number; // ms; 0 = persistent (R6)
  key?: string; // dedupe; becomes the id (R4)
  live?: ToastLive; // 'polite' | 'assertive'
  announce?: string; // announcement text override (R9)
  action?: ToastAction;
}

export interface ToastHandle {
  readonly id: string;
  dismiss(): void;
}

export function showToast(options: ToastOptions): ToastHandle;
```

- `showToast()` returns the handle **synchronously**. The `id` is `options.key` when it is a non-empty string, otherwise a generated `au-toast-<n>`, unique per page. A call with the key of a visible or queued toast returns a handle with the **same `id`**.
- `handle.dismiss()` removes the toast, visible or queued, and dispatches no event. Calling it twice, or after the toast has left, does nothing. There is no `update()` method and no `closed` promise in v1.
- A call is **invalid** when both the trimmed `message` and the trimmed `title` are empty. It logs one `console.warn` naming `showToast` and returns an inert handle. An `action` with an empty label is dropped with one `console.warn` naming `action`. An invalid `variant` is `info`. An invalid `live` is the variant default. The call never throws.
- Durations: `6000` ms for `info`, `success` and `warning`. A `danger` toast is persistent by default. `0` is persistent. A value that is not a finite number `>= 0` falls back to the variant default. A toast with an `action` is **always persistent**. The timer starts when the toast becomes visible, never while it is queued.
- Announcement text (R9): the trimmed `announce`, otherwise the trimmed title and message joined by `'. '` (or one space when the title already ends with `.`, `!`, `?` or `:`). The action label and the dismiss label are never part of it.
- **No `document`** (server rendering): an inert handle with a generated `id`. No throw, no warning.
- **The region module is not imported**: the service still creates the region element, logs one warning naming `au-toast-region` and `@re-code/aurora/feedback/au-toast-region`, and buffers the calls. When the module is imported later (code splitting), the buffered toasts appear.

## Properties

| Property / attribute             | Type                                   | Default   | Reflected | Description                                                                     |
| -------------------------------- | -------------------------------------- | --------- | --------- | ------------------------------------------------------------------------------- |
| `variant`                        | `info \| success \| warning \| danger` | `info`    | yes       | Colors and the default icon. Invalid values render as `info`.                   |
| `dismiss-label` (`dismissLabel`) | `string`                               | `Dismiss` | no        | Accessible name of the dismiss button. Trimmed, with a fallback to `Dismiss`.   |
| `action-label` (`actionLabel`)   | `string`                               | unset     | no        | Text of the action button. Trimmed. No action button when it is empty or unset. |

The region writes these and the slotted text. The item has no `open` state: it exists while it is visible.

Constants (`au-toast.constants.ts`, published at `./feedback/au-toast/constants`): `TOAST_VARIANT` (equal to `ALERT_VARIANT`), `TOAST_LIVE`, `TOAST_DISMISS_REASON` (`dismiss-button`, `timeout`, `action`), `TOAST_REGION_PLACEMENT`, their plural aliases, `TOAST_DEFAULT_DISMISS_LABEL`, the guards `isToastVariant`, `isToastLive`, `isToastDismissReason` and `isToastRegionPlacement`, and the derived types. The types `ToastOptions`, `ToastAction`, `ToastHandle` and `AuToastBeforeDismissDetail` come from `au-toast.types.ts`.

## Slots (filled by the region with plain text)

| Slot    | Description                                                                             |
| ------- | --------------------------------------------------------------------------------------- |
| `title` | The title (`<span slot="title">`). When it is empty, `[part="title"]` is not displayed. |
| default | The message.                                                                            |

## Parts

`toast` (the surface), `icon` (decorative `au-icon`: `info`, `circle-check`, `triangle-alert`, `octagon-alert`, as `au-alert`), `content`, `title`, `message`, `action` (native `<button type="button">`, only with an action label, placed before the dismiss button), `dismiss` (native `<button type="button">` with `aria-label`, containing `au-icon icon="x" decorative`).

The region exposes them with `exportparts`, so `au-toast-region::part(toast)` works.

## Events

None public. The buttons dispatch the **internal** event `au-toast-request` (`bubbles: true`, `composed: false`, not cancelable, `detail: { reason: 'dismiss-button' | 'action' }`), which the region handles. It follows the `au-item-update` pattern of the grouped-components convention and is not part of the public contract.

The public event is **`au-before-dismiss`**, reused from `au-alert` and dispatched **by the region, on the `au-toast` element** (R17). See [`au-toast-region`](../au-toast-region/README.md#events).

## CSS custom properties

`--aurora-toast-background` (opaque in every theme, including glass), `--aurora-toast-color`, `--aurora-toast-border-width`, `--aurora-toast-border-color`, `--aurora-toast-radius`, `--aurora-toast-shadow`, `--aurora-toast-padding`, `--aurora-toast-font-family`, `--aurora-toast-focus-color` (default `--aurora-color-focus`), `--aurora-toast-transition-duration`, and per variant `--aurora-toast-{info|success|warning|danger}-accent` (the icon color and the inline-start border; each falls back to `--aurora-color-info`, `-success`, `-warning` or `-danger`, as in `au-alert`, so the accent keeps 3:1 against the surface in every theme: `tests/e2e/toast-accent-contrast.spec.ts`). The properties are inherited through the region, so a consumer sets them on `au-toast-region`.

## Accessibility

- **Role:** none on the host or inside it. No `aria-live` anywhere. The region announces (see its README), so nothing is announced twice.
- **Non-color cue:** the variant icon (as `au-alert`). It cannot be removed.
- **Keyboard:** Tab visits the action, then the dismiss button. Enter and Space activate them (native buttons). Both show a focus ring in `--aurora-toast-focus-color`.
- **Forced colors:** a `CanvasText` border at least 1px wide, a `Canvas` background, `CanvasText` text, `ButtonText` buttons and a `Highlight` focus outline. The four variant icons stay distinct by shape.
- **Reduced motion:** every transition is `0s`.
- **Themes:** default, dark, glass and minimal. The text color is `--aurora-color-text` on an opaque surface, and every variant passes `color-contrast`.
- **RTL:** logical properties. The dismiss button is at inline-end.

## Composition and dependencies

Renders `au-icon` (primitives layer) through its tag, as `au-alert` does. The buttons are native `<button>` elements, not `au-button`. `src/domains/dependencies.json` is unchanged (R20).

## Non-goals

Rich or slotted content in toasts (links, markup), more than one action, standalone `<au-toast>` usage, an after-event, a `closed` promise or `update()` on the handle, swipe to dismiss, exit animations, a progress bar for the remaining time, per-toast placement, multiple regions, a global keyboard shortcut to reach the toasts, and a toast that takes focus.
