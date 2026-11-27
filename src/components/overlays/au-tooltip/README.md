# au-tooltip

A short, plain-text description of a trigger, shown on hover (after a delay) and on keyboard focus. It never takes focus and is never interactive. It meets WCAG 1.4.13: it is dismissible (Escape), hoverable (the pointer can move onto it) and persistent (it stays until hover and focus are both gone, or it is dismissed).

Status: implemented. Acceptance criteria, decisions and tasks: [`docs/specs/phase5-step4-popover-tooltip.md`](../../../../docs/specs/phase5-step4-popover-tooltip.md) (Part C) and [`docs/specs/phase5-step4-overlays.md`](../../../../docs/specs/phase5-step4-overlays.md) (Part A).

## Usage

```ts
import '@re-code/aurora/overlays/au-tooltip';
import { TOOLTIP_PLACEMENT } from '@re-code/aurora/overlays/au-tooltip/constants';
```

```html
<au-button id="save-btn" aria-label="Save" aria-describedby="save-tip">
  <au-icon icon="save" decorative></au-icon>
</au-button>
<au-tooltip id="save-tip" for="save-btn">Saves the file (Ctrl+S)</au-tooltip>
```

`for` points at the trigger, so the tooltip knows where to listen. `aria-describedby` points at the tooltip, so the trigger is described. **You write both**: the tooltip only binds behavior and never writes an attribute on the trigger. The trigger is a native focusable element, or an `au-button`, which forwards `aria-describedby` to its inner button (see its README, "Overlay triggers").

### Icon-only button recipe

An icon-only button needs an accessible name and, usually, a tooltip that shows it:

```html
<au-button id="delete-btn" aria-label="Delete" aria-describedby="delete-tip">
  <au-icon icon="trash" decorative></au-icon>
</au-button>
<au-tooltip id="delete-tip" for="delete-btn">Delete</au-tooltip>
```

Framework templates should bind the constants, for example `:placement="TOOLTIP_PLACEMENT.bottom"` in Vue.

## Properties

| Property / attribute | Type               | Default | Reflected | Description                                                             |
| -------------------- | ------------------ | ------- | --------- | ----------------------------------------------------------------------- |
| `for` (`htmlFor`)    | `string`           | unset   | yes       | The `id` of the trigger, resolved in the tooltip's root node.           |
| `open`               | `boolean`          | `false` | yes       | Open state. Mutable: hover, focus and Escape change it.                 |
| `placement`          | `TooltipPlacement` | `top`   | yes       | Side and alignment relative to the trigger. Flips when it does not fit. |

`placement` is one of `top`, `top-start`, `top-end`, `bottom`, `bottom-start`, `bottom-end`, `start` and `end`. `start` and `end` are inline sides (RTL-aware). An invalid value stays reflected as written and renders as `top`.

The component writes `popover` (`hint` where supported, `manual` otherwise) and `role="tooltip"` on its own host. A consumer-set value is overwritten. The `id` is yours.

Constants (`au-tooltip.constants.ts`, published at `./overlays/au-tooltip/constants`): `TOOLTIP_PLACEMENT` (the same eight values), the alias `TOOLTIP_PLACEMENTS`, the guard `isTooltipPlacement` and the derived `TooltipPlacement` type.

## Methods and events

| Method                  | Description                                      |
| ----------------------- | ------------------------------------------------ |
| `show(): Promise<void>` | Opens the tooltip regardless of hover and focus. |
| `hide(): Promise<void>` | Closes it.                                       |

**There are no events.** A tooltip has no `au-open`, `au-close` or `au-before-close`. Adding an event later is not breaking; removing one is.

## Behavior

The tooltip tracks three flags: `hovered`, `focused` and `dismissed`.

1. **Hover.** `pointerenter` on the trigger or the tooltip, with a mouse or pen (touch is ignored), sets `hovered`. The matching `pointerleave` clears it after a **150 ms grace period**, which a new `pointerenter` on either element cancels. That grace period is what lets the pointer move onto the tooltip.
2. **Focus.** A `focusin` on the trigger sets `focused` when the newly focused element matches `:focus-visible`, so a mouse click on a button does not. A `focusout` to an element outside the trigger clears it.
3. **Visibility.** The tooltip is shown when `(hovered for at least 500 ms || focused) && !dismissed`. Focus shows it immediately. Hover waits 500 ms. It hides as soon as the condition is false (for hover, after the grace period). The delays are internal in v1.
4. **Dismissal.** `dismissed` is set by Escape, by a native close the tooltip did not request (for example `hint` light dismiss), and by a `click` on the trigger, so the tooltip does not cover what the trigger opens. It is cleared only when `hovered` and `focused` are both false.
5. **Escape.** With `popover="hint"` the platform closes the tooltip, and the component does not call `preventDefault()` (a prevented keydown would block the native close). With `popover="manual"` the component listens for Escape on the document while the tooltip is open, hides it and calls `preventDefault()`, so the same Escape does not also close an enclosing dialog or popover. Focus never moves.
6. **API.** `show()` and `open = true` open the tooltip regardless of the flags. An open from the API stays until `hide()`, `open = false`, Escape or a native dismiss: pointer leave and blur do not close it.
7. **Rebinding.** A change of `for`, or a disconnect, removes every listener from the old trigger and clears pending timers. Connecting or changing `for` binds the new trigger.

## Accessibility

- **Role and description.** `role="tooltip"` on the host. The trigger is described through your `aria-describedby`. The description is present whether the tooltip is open or closed.
- **Focus.** The tooltip is never focusable, never moves focus, and is not a Tab stop. It receives pointer events, so it is hoverable.
- **Forced colors:** a `CanvasText` border at least 1px wide, a `Canvas` background and `CanvasText` text.
- **Reduced motion:** transitions are `0s`. The hover and hide delays are unchanged.
- **Touch.** A tap does not show the tooltip, because touch hover is ignored and a tap is not `:focus-visible`. **Information that is essential on touch must not live only in a tooltip.**
- **Disabled triggers.** Native disabled controls cannot be focused, and pointer events on them are unreliable. Tooltips on disabled controls are unsupported: put the explanation in text referenced by `aria-describedby` instead.
- **Content.** Plain text only. Interactive or focusable content is unsupported: use `au-popover`.

## Warnings

At bind time (connect, `for` change, `id` change) the tooltip logs one `console.warn` per instance, naming `au-tooltip`, when: `for` does not resolve in the tooltip's root node; the tooltip has no `id`; or the trigger's `aria-describedby` does not contain the tooltip's `id`. It writes nothing on the trigger to fix it.

## Slots and styling

- **Slot:** default, plain text. The host is the surface, so there are **no CSS parts**.
- **Custom properties** (fallbacks come from the shared tokens): `--aurora-tooltip-background` (default: an inverse surface, opaque), `--aurora-tooltip-color`, `--aurora-tooltip-radius`, `--aurora-tooltip-padding`, `--aurora-tooltip-font-size`, `--aurora-tooltip-max-inline-size` (default `20rem`, the text wraps), `--aurora-tooltip-offset` (default `0.5rem`) and `--aurora-tooltip-transition-duration`.
- A closed tooltip is always `display: none`, even when a consumer writes `au-tooltip { display: flex }`.

## Placement and the trigger

The tooltip is anchored to its trigger through the platform's implicit anchor (`showPopover({ source: trigger })`), never through `anchor-name`. With no trigger it is centered in the viewport and one warning is logged. Where CSS anchor positioning is not supported, an internal helper positions it (flip, viewport shift, recomputed on scroll and resize). The gap to the trigger comes from `--aurora-tooltip-offset` in both modes.

## Inside a modal dialog

A tooltip used inside a modal `au-dialog` must be placed **inside that dialog's content**. A native modal makes everything outside it inert, so a tooltip outside the dialog is shown but cannot be hovered, which fails WCAG 1.4.13. See the "In a dialog" section of the `Usage` story.

## Degraded modes

- **No `popover="hint"`** (but the Popover API exists): the tooltip uses `popover="manual"` and handles Escape itself (rule 5).
- **No Popover API:** the host keeps `role="tooltip"` but gets no `popover` attribute. The text stays **in normal flow and visible**, so it is reachable and readable, one `console.warn` per document names `au-tooltip` and "Popover API", and `open`, `show()` and `hide()` only update the `open` property.

## Edge cases

- The same `au-button` has a tooltip and a `popovertarget`: a click opens the popover and dismisses the tooltip (rule 4). The `hint` and `auto` popovers coexist.
- The trigger is another Aurora control (`au-input`, `au-select`, ...): unsupported in v1, because only `au-button` forwards `aria-describedby`.
- Removing the tooltip or the trigger while hover is pending cancels the pending show.

## Non-goals

Rich or interactive tooltips (use `au-popover`), `interestfor`, configurable delays (v1), touch long-press, tooltips on disabled controls, and events.
