# au-popover

A non-modal disclosure surface, anchored to a trigger, for interactive or rich content: filters, a short form, extra details. It is opened by a native `popovertarget` trigger or by API. The platform provides Escape, light dismiss, the top layer and focus return. It is not a menu (no `role="menu"` and no arrow-key navigation), not a dialog, and not hover-triggered.

Status: implemented. Acceptance criteria, decisions and tasks: [`docs/specs/phase5-step4-popover-tooltip.md`](../../../../docs/specs/phase5-step4-popover-tooltip.md) (Part C) and [`docs/specs/phase5-step4-overlays.md`](../../../../docs/specs/phase5-step4-overlays.md) (Part A).

## Usage

```ts
import '@re-code/aurora/overlays/au-popover';
import { POPOVER_PLACEMENT } from '@re-code/aurora/overlays/au-popover/constants';
```

```html
<au-button popovertarget="filters">Filters</au-button>
<au-popover id="filters">
  <h3>Filters</h3>
  <label><input type="checkbox" /> Only open issues</label>
</au-popover>
```

Consumers wire a popover from the trigger side, exactly as in HTML: `<button popovertarget="menu">` or `<au-button popovertarget="menu">`. `au-button` forwards the attribute to its inner `<button>` (see its README, "Overlay triggers"). The platform then owns toggling, the invoker's expanded state, Escape, light dismiss, focus return and the anchor. `au-popover` has no `for` attribute.

The `id` is yours: the component never generates or writes it.

Framework templates should bind the constants, for example `:placement="POPOVER_PLACEMENT.bottomEnd"` in Vue.

## Properties

| Property / attribute | Type               | Default        | Reflected | Description                                                            |
| -------------------- | ------------------ | -------------- | --------- | ---------------------------------------------------------------------- |
| `open`               | `boolean`          | `false`        | yes       | Open state. Mutable: the component syncs it from native toggles.       |
| `placement`          | `PopoverPlacement` | `bottom-start` | yes       | Side and alignment relative to the anchor. Flips when it does not fit. |

`placement` is one of `top`, `top-start`, `top-end`, `bottom`, `bottom-start`, `bottom-end`, `start` and `end`. `start` and `end` are inline sides (RTL-aware). An invalid value stays reflected as written and renders as `bottom-start`.

`popover` is written by the component on its own host (`popover="auto"`): a consumer-set value is overwritten. There are no disabled, readonly, invalid or loading states: it is a container.

Constants (`au-popover.constants.ts`, published at `./overlays/au-popover/constants`):

- `POPOVER_PLACEMENT`, with the eight values above, and the plural alias `POPOVER_PLACEMENTS`.
- `POPOVER_CLOSE_REASON` = `{ escape, lightDismiss: 'light-dismiss', trigger, api }`.
- Guards `isPopoverPlacement` and `isPopoverCloseReason`, and the derived `PopoverPlacement` and `PopoverCloseReason` types.

The detail types `AuPopoverBeforeCloseDetail` and `AuPopoverCloseDetail` are exported from `au-popover.types.ts`.

## Methods

| Method                  | Description                                            |
| ----------------------- | ------------------------------------------------------ |
| `show(): Promise<void>` | Sets `open = true`. Does nothing when already open.    |
| `hide(): Promise<void>` | Sets `open = false`. Does nothing when already closed. |

Both are sugar over `open`. Calling `showPopover()`, `hidePopover()` or `togglePopover()` on the host directly is unsupported: the component syncs, but a close reason may read `'light-dismiss'`.

## Events

| Event             | Detail                                                                                 | Bubbles | Composed | Cancelable   | When                                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------- | ------: | -------: | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `au-before-close` | `AuPopoverBeforeCloseDetail` `{ reason: 'escape' \| 'light-dismiss' \| 'trigger' }`    |     yes |      yes | **no** in v1 | Synchronously at the native closing `beforetoggle` of a close the component did not request, before `open` is synced. |
| `au-open`         | `null`                                                                                 |     yes |      yes | no           | At the native `toggle` to open, for every real open (invoker or API).                                                 |
| `au-close`        | `AuPopoverCloseDetail` `{ reason: 'escape' \| 'light-dismiss' \| 'trigger' \| 'api' }` |     yes |      yes | no           | At the native `toggle` to closed.                                                                                     |

- **Closes are not vetoable.** The platform does not let a popover close be canceled (`beforetoggle` is cancelable only when opening), so `au-before-close` always has `cancelable: false` in v1. It tells you why the popover is about to close. Making it cancelable later is additive.
- **Reason.** In order: the component requested the close (`open = false`, `hide()`): no before-event and `au-close` reason `'api'`. Otherwise a native invoker toggled it: `'trigger'`. Otherwise an Escape key press was pending: `'escape'`. Otherwise `'light-dismiss'`, which also covers a non-nested `auto` popover opening and closing this one.
- **After-events** come from the native `toggle` event, which arrives a task after the change. Only real transitions are reported: an open and a close in the same task coalesce and dispatch nothing.
- **Open state sync.** A native invoker is a supported second way to open and close the popover. The component syncs `open` from the native `beforetoggle`, so `open` stays truthful.

## Slots and styling

- **Slot:** default (the content). The host is the surface, so there are **no CSS parts**: style the host directly.
- **Custom properties** (component fallbacks come from the shared tokens): `--aurora-popover-background` (opaque in every theme), `--aurora-popover-color`, `--aurora-popover-border-width`, `--aurora-popover-border-color`, `--aurora-popover-radius`, `--aurora-popover-shadow`, `--aurora-popover-padding`, `--aurora-popover-max-inline-size` (default `min(24rem, 100vw - 16px)`), `--aurora-popover-offset` (default `0.5rem`, the gap to the anchor in both positioning modes) and `--aurora-popover-transition-duration`.
- **Display.** The closed popover is always `display: none`, even when a consumer writes `au-popover { display: flex }`. A consumer `display` is honored only while it is open.

## Focus and keyboard

The popover adds **no focus management**. Native behavior applies:

- Enter and Space on the trigger toggle the popover.
- No focus move on open, except to a slotted descendant with `autofocus`.
- Tab from the trigger enters the popover. Tab past the end leaves to the element after the trigger.
- Escape closes it. Focus returns to the trigger when it was inside. `hide()` with focus inside also returns it to the trigger.
- Light dismiss (an outside click) leaves focus on the clicked element.
- A consumer focus move in an `au-close` handler wins.

## Accessibility

- **Role:** none on the host. The content supplies semantics, for example a heading, a form or a list. The invoker gets its expanded state and a `details` relation from the platform.
- **Forced colors:** a `CanvasText` border at least 1px wide, a `Canvas` background and `CanvasText` text.
- **Reduced motion:** every transition is `0s`. Events are unchanged.
- **Reflow:** the maximum inline size is clamped to the viewport, and the content scrolls when it is taller than the viewport.
- **RTL:** placements are logical.

## Placement

Placement uses the platform's implicit anchor: the popover is shown with `showPopover({ source })`, so no `anchor-name` is needed. Anchor names are tree-scoped and do not cross shadow roots, which is why Aurora overlays never use them.

The source of an open is, in order: the last native invoker of the popover (if it is still connected); otherwise the first element in the host's root node, in document order, whose `popovertarget` equals the host `id`; otherwise none. With no source the popover is centered in the viewport and the component logs one `console.warn` naming `au-popover` and "anchor".

Where CSS anchor positioning is supported, placement is pure CSS (`position-area`, with `position-try-fallbacks: flip-block, flip-inline`). Where it is not, an internal helper computes `top` and `left` (flip, viewport shift, recomputed on scroll and resize while open). The gap to the anchor comes from `--aurora-popover-offset` in both modes.

## Inside a modal dialog

A popover used inside a modal `au-dialog` must be placed **inside that dialog's content**. A native modal makes everything outside it inert, so a popover outside the dialog is shown but cannot be hovered or clicked. See the "In a dialog" section of the `Usage` story.

## Degraded mode: no Popover API

The Popover API is a hard minimum. When it is missing:

- the component does not set `popover`, and the content stays **in normal flow and visible**, so it is reachable and readable;
- it logs one `console.warn` per document naming `au-popover` and "Popover API";
- `open`, `show()` and `hide()` only update the `open` property and dispatch nothing;
- `au-button`'s `popovertarget` forward does nothing.

The top layer, light dismiss and Escape are not available in this mode.

## Edge cases

- Two triggers point at the same popover: each is an invoker. The source of the last opening wins for anchoring.
- `popovertarget` on an `au-button` with `type="submit"` or `type="reset"` is ignored, as native buttons in a form ignore it.
- A disabled or loading `au-button` cannot open it (the inner button is natively disabled).
- A nested popover, opened from an invoker inside another `au-popover`: native stacking. Escape closes only the inner one. An outside click closes both, and the outer one's reason is `'light-dismiss'`.
- The host is removed while open: `open` stays `true`, no event fires, and focus goes to `<body>`. When the host is added again it is re-shown with no events. The consumer may focus the trigger itself.

## Non-goals

Menus and menu buttons (`role="menu"`), comboboxes, hover-opened popovers and `interestfor`, arrows and carets, `popovertargetaction` forwarding (toggle only), vetoable closes, modal popovers, a `for` attribute, and focus trapping.
