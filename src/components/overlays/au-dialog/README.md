# au-dialog

A themed dialog built on the native `<dialog>` element inside Shadow DOM. Modal by default (`showModal()`: top layer, inert background, native Escape handling, `::backdrop`), or non-modal on request (`show()`). It owns a title, a body, an actions footer and an optional close button. It does not replace the platform's focus model: it keeps the native modal containment and the native focus restore, and adds a deterministic initial focus and typed events.

Status: implemented. Acceptance criteria, decisions and tasks: [`docs/specs/phase5-step4-overlays.md`](../../../../docs/specs/phase5-step4-overlays.md) (Part B). The drawer presentation (`placement`) is specified in [`docs/specs/phase5-step7-form-action.md`](../../../../docs/specs/phase5-step7-form-action.md), section 4.

## Usage

```ts
import '@re-code/aurora/overlays/au-dialog';
import {
  DIALOG_SIZE,
  DIALOG_PLACEMENT,
  DIALOG_CLOSE_REASON,
} from '@re-code/aurora/overlays/au-dialog/constants';
```

```html
<au-button id="delete-trigger" variant="danger">Delete file</au-button>

<au-dialog id="delete-dialog">
  <h2 slot="title">Delete "report.pdf"?</h2>
  This cannot be undone.
  <button slot="actions" type="button" data-value="cancel" autofocus>Cancel</button>
  <au-button slot="actions" variant="danger" data-value="delete">Delete</au-button>
</au-dialog>
```

```ts
trigger.addEventListener('click', () => dialog.show());
dialog.addEventListener('click', (event) => {
  const value = (event.target as HTMLElement).closest('[data-value]')?.getAttribute('data-value');
  if (value) dialog.hide(value);
});
dialog.addEventListener('au-close', (event) => {
  const { reason, returnValue } = (event as CustomEvent<AuDialogCloseDetail>).detail;
});
```

Framework templates should bind the constants, for example `:size="DIALOG_SIZE.large"` in Vue.

## Properties

| Property / attribute         | Type                                      | Default  | Reflected | Description                                                                                                                                                                                                     |
| ---------------------------- | ----------------------------------------- | -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`                       | `boolean`                                 | `false`  | yes       | Open state, and its single source of truth. Mutable: the component sets it to `false` when it closes itself.                                                                                                    |
| `non-modal` (`nonModal`)     | `boolean`                                 | `false`  | yes       | Opens with `show()` instead of `showModal()`: no backdrop, no inert background, no light dismiss. Read when the dialog opens (D2).                                                                              |
| `label`                      | `string`                                  | unset    | no        | Accessible name. Trimmed. When it is non-empty it overrides the title slot (D9).                                                                                                                                |
| `close-label` (`closeLabel`) | `string`                                  | `Close`  | no        | Accessible name of the close button. Trimmed. An empty or whitespace value falls back to `Close`.                                                                                                               |
| `no-close-button`            | `boolean`                                 | `false`  | yes       | Hides the built-in close button. Escape still closes. Use it only when the actions contain an explicit cancel control.                                                                                          |
| `light-dismiss`              | `boolean`                                 | `false`  | yes       | A click on the backdrop closes a modal dialog (`reason: 'backdrop'`). Ignored when `non-modal` is set (D5).                                                                                                     |
| `size`                       | `small \| medium \| large`                | `medium` | yes       | Maximum inline size. An invalid value renders as `medium` and stays reflected as written.                                                                                                                       |
| `placement`                  | `center \| start \| end \| top \| bottom` | `center` | yes       | Where the box sits. `center` is a dialog, the other values attach it to an edge as a drawer (see "Drawer"). An invalid value stays reflected as written, renders as `center` and logs one warning per document. |

There is no `disabled`, `readonly`, `invalid` or `loading` state. A dialog is a container. Those states belong to the controls inside it. It is not form-associated.

Constants (`au-dialog.constants.ts`, published at `./overlays/au-dialog/constants`):

- `DIALOG_SIZE` = `{ small, medium, large }`, plus the plural alias `DIALOG_SIZES`.
- `DIALOG_PLACEMENT` = `{ center, start, end, top, bottom }`.
- `DIALOG_CLOSE_REASON` = `{ escape, closeButton: 'close-button', backdrop, api }`.
- `DIALOG_DEFAULT_CLOSE_LABEL` = `'Close'`.
- Guards `isDialogSize`, `isDialogPlacement` and `isDialogCloseReason`, and the derived `DialogSize`, `DialogPlacement` and `DialogCloseReason` types.

The detail types `AuDialogBeforeCloseDetail` and `AuDialogCloseDetail` are exported from `au-dialog.types.ts`.

## Methods

| Method                                      | Description                                                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `show(): Promise<void>`                     | Sets `open = true`. Does nothing when already open.                                                 |
| `hide(returnValue?: string): Promise<void>` | Sets `open = false` and closes with `returnValue` (default `''`). Does nothing when already closed. |

There is no `toggle()` and no `showModal()` method. Modality is the `non-modal` prop. Calls made before the first render are applied once the component has loaded.

## Events

| Event             | Detail                                                                                                     | Bubbles | Composed | Cancelable                                | When                                                                                                                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ------: | -------: | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `au-before-close` | `AuDialogBeforeCloseDetail` `{ reason: 'escape' \| 'close-button' \| 'backdrop' }`                         |     yes |      yes | yes, except a platform-forced Escape (D3) | Synchronously before a close that the dialog starts. Never for `open = false` or `hide()`.                                                                                                                                                                |
| `au-open`         | `null`                                                                                                     |     yes |      yes | no                                        | After every real open, once initial focus is placed (D6). Includes the initial open from markup (D13). Not on reconnect (D12).                                                                                                                            |
| `au-close`        | `AuDialogCloseDetail` `{ reason: 'escape' \| 'close-button' \| 'backdrop' \| 'api'; returnValue: string }` |     yes |      yes | no                                        | When the native `close` event arrives for a real close, after the native focus restore. `reason` is `'api'` for `open = false` and `hide()`, and for a native close the component did not start, unless that close followed a `cancel` (then `'escape'`). |

- **Before-event (`au-before-close`).** It fires only for a close that the component starts: Escape, the close button, or a backdrop click. Cancel it with `preventDefault()` to keep the dialog open. It never fires when you set `open = false` or call `hide()`.
- **`hide()` inside a before-event handler.** Stencil methods called on the host run asynchronously, so a close the dialog starts is committed in a microtask after `au-before-close` returns. A `hide(value)` call made from the handler therefore wins: the dialog closes once, with `reason: 'api'` and that return value.
- **Platform-forced Escape.** In Chromium, a second Escape without user activation since the last close request cannot be canceled by the page (CloseWatcher rules). The event is still dispatched, with `cancelable: false`, and the dialog closes. Check `event.cancelable` if you rely on canceling.
- **After-events.** `au-open` and `au-close` fire on every real transition, including programmatic ones (`open`, `show()`, `hide()`). An internal re-sync after the host is moved in the DOM is not a transition and fires nothing.
- The native `close` and `cancel` events of the inner dialog are not composed and stay inside the shadow root. `event.target` outside the shadow tree is the `<au-dialog>` host.

## Slots

| Slot      | Description                                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `title`   | The visible title, and the default accessible name (D9). The consumer chooses the element and the heading level (`<h2 slot="title">`).    |
| (default) | The body. It scrolls when it is taller than the space left by the header and footer.                                                      |
| `actions` | Footer controls, for example `au-button`s. Laid out at inline-end and wrapping on narrow widths. When empty, the footer is not displayed. |

## CSS parts

| Part           | Element                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `dialog`       | The native `<dialog>` (surface, border, radius, shadow, size). It carries the internal class `dialog--placement-<value>`. |
| `header`       | Wrapper of the title and the close button. Not displayed when both are absent.                                            |
| `title`        | Wrapper of the `title` slot, and the `aria-labelledby` target.                                                            |
| `close-button` | The native close `<button>`. Not rendered with `no-close-button`.                                                         |
| `body`         | Wrapper of the default slot (the scroll container).                                                                       |
| `footer`       | Wrapper of the `actions` slot.                                                                                            |

`::backdrop` cannot be reached through `::part()` reliably. Theme it with `--aurora-dialog-backdrop`.

## CSS custom properties

`--aurora-dialog-background` (default: opaque `--aurora-color-surface`), `--aurora-dialog-color` (default `--aurora-color-text`), `--aurora-dialog-border-width`, `--aurora-dialog-border-color`, `--aurora-dialog-radius`, `--aurora-dialog-shadow`, `--aurora-dialog-padding`, `--aurora-dialog-gap`, `--aurora-dialog-font-family`, `--aurora-dialog-title-font-size`, `--aurora-dialog-title-font-weight`, `--aurora-dialog-inline-size-small`, `--aurora-dialog-inline-size-medium`, `--aurora-dialog-inline-size-large`, `--aurora-dialog-max-block-size` (default `calc(100dvb - 2 * <gap>)`), `--aurora-dialog-drawer-gutter` (default `3rem`, the strip of backdrop that a `start` or `end` drawer leaves free), `--aurora-dialog-drawer-block-size` (default `min(50dvb, 32rem)`, the height of a `top` or `bottom` drawer), `--aurora-dialog-backdrop` (backdrop color), `--aurora-dialog-focus-color` (default `--aurora-color-focus`), `--aurora-dialog-transition-duration`.

Defaults come from the shared tokens, with component-level fallbacks. Layout uses logical properties.

## Focus and keyboard

- **Initial focus (D6)**, applied right after the dialog opens and before `au-open`:
  1. the first light-DOM descendant of the host with the `autofocus` attribute, in document order, skipping those inside a nested `au-dialog`. Supported targets are natively focusable elements and the Aurora hosts that delegate focus (`au-button`, `au-input`), so `autofocus` on them focuses their inner control. An `autofocus` element whose `.focus()` moves no focus (for example a disabled control) falls through to step 2;
  2. otherwise the built-in close button;
  3. otherwise the inner `<dialog>` element itself, which renders `tabindex="-1"`.
- **Containment (D7).** In modal mode the inert background and containment are native (`showModal()`). There is no custom Tab wrapping, and Tab can leave to the browser UI and come back. That is platform behavior.
- **Escape.** Modal: the native `cancel` event drives it (D3). Non-modal: Escape pressed while focus is inside the dialog closes it (D4). Escape with focus outside a non-modal dialog does nothing.
- **Return focus (D8).** The native close steps restore focus to the element that was focused before the dialog opened, including a button inside another shadow root such as `au-button`. If that element is gone, focus ends on `<body>`; the component does not pick another target. `au-close` fires after the restore, so a focus move in the handler wins.
- **Close button.** A native button: Enter and Space activate it.
- **Nested dialogs.** Escape closes only the topmost dialog, and focus returns to the control inside the outer dialog that opened it.
- **Teardown (D12).** Removing the host while open removes the native dialog from the top layer. `open` stays `true` and no event fires. When the host reconnects, the dialog is re-shown in its mode with no events. Focus was lost when it was removed, so the native return target becomes `<body>`; consumers that move dialogs while they are open should focus the trigger in `au-close`.

## Accessibility

- The native `<dialog>` gives `role="dialog"`. In modal mode the platform exposes it as modal, so no `aria-modal` is written.
- **Name (D9).** A non-empty trimmed `label` becomes `aria-label` (and no `aria-labelledby`). Otherwise, if the `title` slot has content, `aria-labelledby` points at `[part="title"]` in the same shadow root. With neither, the component logs one `console.warn` per instance. There is no default `aria-describedby`.
- The close button has a visible focus ring in `--aurora-dialog-focus-color`. The dialog container shows no ring when the component focuses it, but shows one when focused from the keyboard.
- The surface is opaque in every theme, including glass (D15), and solid under `prefers-reduced-transparency: reduce`.
- Forced colors: `CanvasText` border, `Canvas` background and `CanvasText` text, a `ButtonText` close button with a `Highlight` outline.
- Reduced motion: every transition of the dialog and its backdrop is `0s`. Events never wait for `transitionend`.
- The dialog is never larger than the viewport; the body scrolls and the header and footer stay visible. While the body overflows it is a keyboard-focusable region (`tabindex="0"`), so keyboard users can scroll it; it is not a tab stop otherwise. Layout is RTL-aware.
- A non-modal dialog is not in the top layer. It floats at the block-end, inline-end corner of the viewport (`position: fixed`), so it never covers the page content that stays interactive. With a `placement` it is attached to its edge instead (see "Drawer").

## Drawer (`placement`)

`placement` turns the dialog into a drawer. It is a presentation only: the `<dialog>` element, `showModal()` or `show()`, the focus rules, Escape, `light-dismiss`, the events, the return focus and the accessible name are those of the dialog above. There is no `au-drawer` tag (spec decision X6).

```html
<au-dialog id="menu-drawer" placement="start" label="Navigation" light-dismiss>
  <au-sidebar-nav label="Documentation">…</au-sidebar-nav>
</au-dialog>
```

| `placement` | Box                                                                                                                         |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| `center`    | A dialog: centered, `size` is its maximum inline size (the default).                                                        |
| `start`     | Attached to the inline-start edge (the left in LTR, the right in RTL), the full viewport height, `size` as the inline size. |
| `end`       | The same at the inline-end edge.                                                                                            |
| `top`       | Attached to the block-start edge, the full viewport width, `--aurora-dialog-drawer-block-size` high. **`size` is ignored.** |
| `bottom`    | The same at the block-end edge.                                                                                             |

- **Live.** `placement` is pure CSS: it calls no native method and fires no event, so changing it on an open dialog moves the box at once.
- **Gutter.** `start` and `end` are clamped to `100% - var(--aurora-dialog-drawer-gutter, 3rem)`, so a strip of backdrop stays tappable on a narrow screen. With `light-dismiss`, a click in that strip closes the drawer with `reason: 'backdrop'`.
- **Shape.** Only the corners away from the edge are rounded. The header and the footer stay visible and the body scrolls.
- **Motion.** The box slides in from its edge (the `translate` property, mirrored under RTL for `start` and `end`) with the backdrop fade. Under `prefers-reduced-motion: reduce` every duration is `0s`. The exit uses the transition that the dialog has today, with no placement-specific choreography. Events never wait for a transition.
- **Non-modal.** `non-modal placement="end"` is a side panel: fixed at its edge with the full cross axis, no backdrop, and the page stays interactive. Escape closes it while focus is inside.
- **Navigation.** `au-sidebar-nav` inside `placement="start"` with a `label` is the supported drawer navigation (see the [sidebar README](../../navigation/au-sidebar-nav/README.md)). The sidebar reveals its current link inside the drawer body when it opens.
- **Keep the copies apart.** If the page also shows a desktop copy of a sidebar, give the drawer copy its own `label` and its own ids.

## Recipes

**Scroll lock.** The component does not lock page scroll. Use the same rule for a dialog and for every drawer placement:

```css
html:has(au-dialog[open]:not([non-modal])) {
  overflow: hidden;
}
```

The dialog body already has `overscroll-behavior: contain`, so scrolling to the end of a drawer's body does not chain to the page. A scripted lock belongs to the focus-management helpers of Step 8.

**`<form method="dialog">` (D11).** A slotted `<form method="dialog">` does **not** close the dialog: the form's DOM ancestors do not include the shadow `<dialog>`. Handle `submit`, call `preventDefault()`, then `hide(value)`:

```ts
form.addEventListener('submit', (event) => {
  event.preventDefault();
  dialog.hide('saved');
});
```

An `au-button type="submit"` in a slotted form submits that form (it is form-associated); close the dialog in the `submit` handler. There is no declarative close attribute in v1.

**Safe action focus.** For confirmations, put `autofocus` on a native `<button>` for the least destructive action (`autofocus` on `au-button` works too, because it delegates focus).

## Non-goals

- Page scroll lock (see the recipe above).
- Fullscreen size, draggable or resizable dialogs.
- Swipe to close, drag handles, push or overlay layouts that resize the page, a size scale for `top` and `bottom` sheets, and responsive placement (bind `placement` from a media query instead).
- Custom focus trapping, or a configurable return-focus target.
- An alert-dialog variant (`role="alertdialog"`).
- A declarative close attribute, or `<form method="dialog">` support for slotted forms.
- `closedby`, `requestClose()` and the Invoker Commands API (`commandfor` cannot cross shadow roots).
- A `toggle()` method, a `showModal()` method and a `returnValue` host property.
- Waiting for exit animations before `au-close`.
