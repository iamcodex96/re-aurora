# au-menu

The APG menu button pattern: a trigger opens a list of commands (and optionally checkable or radio choices), focus moves into the list, arrows and typeahead move between the items, and activating an item runs a command and closes the menu. It is its own `popover="auto"` host, so the platform provides the top layer, Escape, light dismiss and focus return.

It is not a popover (use [`au-popover`](../au-popover/README.md) for rich or interactive content), not a navigation list (use `au-sidebar-nav`), and has no submenus.

Status: implemented. Acceptance criteria and decisions: [`docs/specs/phase5-step7-form-action.md`](../../../../docs/specs/phase5-step7-form-action.md), section 3.

## Usage

**The menu does not register its items; import both entrypoints:**

```ts
import '@re-code/aurora/overlays/au-menu';
import '@re-code/aurora/overlays/au-menu-item';
import { MENU_CLOSE_REASON } from '@re-code/aurora/overlays/au-menu/constants';
```

```html
<au-button id="row-trigger" popovertarget="row-actions" aria-haspopup="menu">Actions</au-button>
<au-menu id="row-actions" aria-labelledby="row-trigger">
  <au-menu-item value="rename">Rename</au-menu-item>
  <au-menu-item value="duplicate">Duplicate</au-menu-item>
  <hr />
  <au-menu-item type="checkbox" value="pin" checked>Pinned</au-menu-item>
  <au-menu-item value="delete" disabled>Delete</au-menu-item>
</au-menu>
```

```ts
document.querySelector('au-menu').addEventListener('au-menu-select', (event) => {
  const { value, checked } = event.detail; // checked is null for a plain item
});
```

### Wiring the trigger (the consumer writes it)

The menu is wired from the trigger side, exactly as in HTML and exactly as `au-popover`: write `popovertarget="<menu id>"` and `aria-haspopup="menu"` on the trigger (a native `<button>` or an `au-button`, which forwards both). The platform toggles the menu on Enter, Space and click and gives the trigger its expanded state. **The menu never writes an attribute on the trigger.** It does bind a `keydown` listener on it: ArrowDown opens the menu and focuses the first item, ArrowUp opens it and focuses the last item (both ignored with Alt, Ctrl or Meta held, or while the menu is open).

The menu resolves its trigger at connect and when its `id` changes: the first element in the host's root node whose `popovertarget` equals the host `id`. Render the trigger before or together with the menu.

### Naming the menu (the consumer writes it)

Write `aria-labelledby="<trigger id>"` (the default) or `aria-label` on the menu host. The menu never writes a name. It logs one warning per instance (`au-menu:missing-label`) when the host has neither. A missing `aria-haspopup="menu"` on the trigger (`au-menu:haspopup`) and a missing trigger (`au-menu:trigger`) also log one warning per instance each.

## Properties

| Property / attribute | Type            | Default        | Reflected | Description                                                             |
| -------------------- | --------------- | -------------- | --------- | ----------------------------------------------------------------------- |
| `open`               | `boolean`       | `false`        | yes       | Open state. Mutable: the component syncs it from native toggles.        |
| `placement`          | `MenuPlacement` | `bottom-start` | yes       | Side and alignment relative to the trigger. Flips when it does not fit. |

`placement` is one of `top`, `top-start`, `top-end`, `bottom`, `bottom-start`, `bottom-end`, `start` and `end` (the same values as `au-popover`). An invalid value stays reflected as written and renders as `bottom-start`.

`popover` and `role="menu"` are written by the component on its own host: a consumer-set value is overwritten. When the menu has no item, the host renders `tabindex="-1"` so it can take focus.

Constants (`au-menu.constants.ts`, published at `./overlays/au-menu/constants`, literals only):

- `MENU_CLOSE_REASON` = `{ escape, lightDismiss: 'light-dismiss', trigger, select, tab, api }`.
- `MENU_ITEM_TYPE` = `{ item, checkbox, radio }`, and `MENU_PLACEMENT` (the eight placements).
- Guards `isMenuCloseReason`, `isMenuItemType` and `isMenuPlacement`, and the derived `MenuCloseReason`, `MenuItemType` and `MenuPlacement` types.

The detail types `AuMenuSelectDetail` and `AuMenuCloseDetail` are exported from `au-menu.types.ts`.

## Methods

| Method                  | Description                                            |
| ----------------------- | ------------------------------------------------------ |
| `show(): Promise<void>` | Sets `open = true`. Does nothing when already open.    |
| `hide(): Promise<void>` | Sets `open = false`. Does nothing when already closed. |

## Events

| Event            | Detail                                                                                                   | Bubbles | Composed | Cancelable | When                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------- | ------: | -------: | ---------- | ---------------------------------------------------------------------------------- |
| `au-menu-select` | `AuMenuSelectDetail` `{ value: string; item: HTMLElement; checked: boolean \| null }`                    |     yes |      yes | no         | Once per user activation of an enabled item, before the menu closes. User-only.    |
| `au-open`        | `null`                                                                                                   |     yes |      yes | no         | At the native `toggle` to open, for every real open (invoker, trigger key or API). |
| `au-close`       | `AuMenuCloseDetail` `{ reason: 'escape' \| 'light-dismiss' \| 'trigger' \| 'select' \| 'tab' \| 'api' }` |     yes |      yes | no         | At the native `toggle` to closed.                                                  |

- **`au-menu-select`** is the one notification of an activation (the name avoids confusion with the `au-select` tag). `checked` is the state **after** the activation (`null` for a plain item). Enter and Space call `item.click()`, so a `click` listener on an item also fires for keyboard activation, as on a native button. Changing `checked`, `disabled` or `open` from code dispatches nothing.
- **There is no `au-before-close`.** Menu closes are not vetoable.
- **Close reason.** `select`: an item was activated. `tab`: Tab or Shift+Tab was pressed inside. `api`: `open = false` or `hide()`. Otherwise the platform's: `trigger` (the invoker was activated while it was open), `escape`, or `light-dismiss` (an outside click).
- **After-events** come from the native `toggle` event, as in `au-popover`: an open and a close in the same task coalesce and dispatch nothing.

## Slots and styling

- **Slot:** default. Allowed children are `au-menu-item` and separators (`au-divider`, `hr` or any element with `role="separator"`). `role="group"` and layout wrappers are not supported. Other slotted elements render but are not items and get no keyboard handling.
- The host is the surface, so there are **no CSS parts** on the menu. Style the host and the custom properties.
- **Custom properties** (component fallbacks come from the shared tokens): `--aurora-menu-background` (opaque in every theme), `--aurora-menu-color`, `--aurora-menu-border-width`, `--aurora-menu-border-color`, `--aurora-menu-radius`, `--aurora-menu-shadow`, `--aurora-menu-padding`, `--aurora-menu-min-inline-size`, `--aurora-menu-max-inline-size`, `--aurora-menu-max-block-size`, `--aurora-menu-offset` (default `0.25rem`), `--aurora-menu-transition-duration`, and for the items `--aurora-menu-item-padding-block`, `--aurora-menu-item-padding-inline`, `--aurora-menu-item-gap`, `--aurora-menu-item-radius`, `--aurora-menu-item-color`, `--aurora-menu-item-hover-background`, `--aurora-menu-item-focus-background`, `--aurora-menu-item-disabled-opacity` and `--aurora-menu-item-check-color`.
- **Display.** The closed menu is always `display: none`. A consumer `display` is honored only while it is open.

## Keyboard

| Key                    | Where       | Behavior                                                                                                                                                                                          |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enter, Space, click    | the trigger | The platform opens the menu. Focus moves to the first item.                                                                                                                                       |
| ArrowDown / ArrowUp    | the trigger | Opens the menu and focuses the first / last item.                                                                                                                                                 |
| ArrowDown / ArrowUp    | an item     | Next / previous item, wrapping. Disabled items are not skipped.                                                                                                                                   |
| Home / End             | an item     | First / last item.                                                                                                                                                                                |
| A printable character  | an item     | Typeahead: focuses the next item whose text starts with the typed characters (case-insensitive). The buffer resets 500 ms after the last key. Repeating one character cycles through the matches. |
| Enter                  | an item     | Activates it (a `click`), runs `au-menu-select` and closes the menu.                                                                                                                              |
| Space                  | an item     | The same, except on a `checkbox` or `radio` item, which toggles and **keeps the menu open** (APG).                                                                                                |
| Escape                 | inside      | Closes the menu (reason `escape`). Focus returns to the trigger.                                                                                                                                  |
| Tab / Shift+Tab        | an item     | Closes the menu (reason `tab`). Focus moves to the element after / before the trigger. The key is not prevented.                                                                                  |
| ArrowLeft / ArrowRight | an item     | Nothing (no submenus).                                                                                                                                                                            |

Modifier keys (Alt, Ctrl, Meta) are ignored. A disabled item is focusable and takes part in arrows and typeahead, but cannot be activated: Enter and Space do nothing and keep the menu open.

## Accessibility

- **Roles:** `menu` on the host (a deviation from "Grouped components": see `docs/COMPONENT_CONVENTIONS.md`), and `menuitem`, `menuitemcheckbox` or `menuitemradio` on the items. The trigger has the expanded state (platform) and `haspopup: menu` (consumer).
- **Focus:** a focused item shows a background **and** a focus ring, so focus is not conveyed by color alone. The menu is never in the Tab sequence: every item has `tabindex="-1"`.
- **Forced colors:** the surface is `Canvas` with a `CanvasText` border, a focused item is `Highlight` / `HighlightText`, a disabled item is `GrayText`.
- **Reduced motion:** the entry opacity transition is `0s`.
- **Target size:** items are at least 24px high.
- **RTL:** placements are logical, and the `start` and `end` slots of an item mirror.

## In a modal dialog

A menu used inside a modal `au-dialog` must be placed **inside that dialog's content**. A native modal makes everything outside it inert. Escape closes only the menu; a second Escape closes the dialog.

## Degraded mode: no Popover API

The Popover API is a hard minimum. When it is missing the component does not set `popover`, the content stays in normal flow, one `console.warn` per document names `au-menu`, and `open` only updates the property.

## Non-goals

Submenus, a menubar, context menus (`contextmenu`), items that are links (use `au-sidebar-nav` or a popover with links), `role="group"` sections with labels, vetoable closes, a `for` attribute, a hover-opened menu, keeping the menu open after a plain item, and a `selected` value on the menu (checked state lives on the items).
