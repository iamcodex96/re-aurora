# Aurora event conventions

Aurora exposes the platform's DOM event model. There is no Aurora-specific event-binding syntax in HTML; consumers use the listener syntax of their framework or `addEventListener`.

## 1. Prefer native events

When an element wraps a native control and the browser event already expresses the interaction, expose that event rather than dispatching a second custom event.

For example, `au-button` contains a native `<button>`. Its native `click` event bubbles and is composed across the Shadow DOM boundary. Consumers can listen on `<au-button>` directly. The event target is retargeted to the custom-element host outside the shadow tree.

```ts
const button = document.querySelector<HTMLElement>('au-button');
button?.addEventListener('click', handleClick);
```

Framework templates use their normal event syntax:

```vue
<!-- Vue -->
<au-button @click="saveChanges()">Save</au-button>
```

```ts
// Lit
html`<au-button @click=${saveChanges}>Save</au-button>`;
```

```tsx
// Stencil JSX
<au-button onClick={saveChanges}>Save</au-button>
```

`@event:on-click` is not an Aurora directive or a standard Vue/Web Components event binding. The event name is simply `click`.

`au-input`, `au-textarea`, `au-checkbox` and `au-switch` preserve the native `input` event, which is composed and crosses the Shadow DOM boundary (`au-checkbox` and `au-switch` also keep the native composed `click`). The browser's native `change` event is not composed, so they forward one equivalent bubbling, composed `change` event from the host when the inner control commits a value. This is event forwarding, not a second `input` notification or a component-specific `au-*` event.

`au-radio-group` has no native control to forward from, so it dispatches its own composed, bubbling `input` and then `change` from the host, only when the user changes the selection (arrow keys, Space or a click). Programmatic `value` changes, form reset and state restore dispatch nothing. Its `au-radio` items send the internal `au-item-update` event to the group; it is not part of the public contract.

`au-select` follows the `au-input` model: the native `input` event from its inner `<select>` is composed and reaches the host, and one equivalent bubbling, composed `change` is forwarded from the host. Programmatic `value` changes, reset and state restore dispatch nothing.

`au-button` in link mode (`href`) renders a native `<a>`, and the same rule applies: there is no navigate event and no `router` property. The native `click` is composed and cancelable, so a router cancels the navigation by calling `preventDefault()` in a listener on the host or an ancestor and then navigates itself. A router should leave modified clicks (Ctrl, Meta, Shift, Alt, a non-primary button) and non-`_self` targets to the browser; the `au-button` README has a recipe. An unavailable link (`disabled`, `loading` or a disabled fieldset) cancels and stops the click at its inner `<a>`, so listeners on the host and above receive nothing.

Do not add a Stencil `@Event()` emitter for `click`, `focus`, or `blur` when the underlying native element already emits that event. Re-emitting it can create duplicate notifications and inconsistent event targets.

## 2. Use custom events for new semantic information

Use Stencil `@Event()` / `EventEmitter<T>` when a component needs to announce a component-specific outcome or expose data that has no suitable native event contract.

Custom event conventions:

- Use kebab-case names prefixed with `au-`, for example `au-value-change` or `au-selection-change`.
- Define and export a TypeScript detail interface for non-empty payloads.
- Set `bubbles: true` and `composed: true` when consumers must observe the event outside the component's Shadow DOM.
- Set `cancelable: true` only for a deliberately cancellable, pre-action event. Name it `au-before-<action>`: the event fires synchronously before the component changes state, and calling `preventDefault()` keeps the current state. The first one is `au-before-dismiss` on `au-alert`, which fires before the alert hides; `au-toast` reuses it (see the toast section below), `au-dialog` uses `au-before-close` and `au-chip` uses `au-before-remove`. Setting the equivalent property from code dispatches nothing (this binds before-events only; see the after-event rule below).
- Document when it fires, its payload, propagation flags, and whether `preventDefault()` changes component behavior.

### Overlay events: `au-before-close`, `au-open`, `au-close`

Overlays (`au-dialog` and `au-popover`) follow these rules. `au-tooltip` has no events.

- **After-event rule.** Post-state notifications (`au-open`, `au-close`) fire on **every real transition**, including programmatic ones (`open`, `show()`, `hide()`), the same way the native dialog `close` event and the popover `toggle` event do. Only `au-before-*` events skip programmatic changes. An internal re-sync, such as re-showing an open dialog after the host was moved in the DOM, is not a transition and fires nothing. `au-open` and `au-close` bubble, are composed and are not cancelable. `au-open` has `detail` `null`. `au-close` has `detail: { reason, returnValue? }`, where `reason` is `'api'` for programmatic closes.
- **`au-before-close`** is cancelable, bubbles and is composed. It fires synchronously before a close that **the component starts** (Escape, the built-in close button, light dismiss), with `detail: { reason }` and never with `'api'`. It never fires for `open = false` or `hide()`.
- **Popover closes are never cancelable in v1.** The platform does not let a popover close be vetoed (`beforetoggle` is cancelable only when opening), so every close that `au-popover` did not request (Escape, light dismiss, a native `popovertarget` toggle) dispatches `au-before-close` with `cancelable: false`, synchronously at the closing `beforetoggle` and before `open` is synced. `detail.reason` is `'trigger'`, `'escape'` or `'light-dismiss'`. Making it cancelable later is additive.
- **Popover after-events come from `toggle`.** `au-popover` dispatches `au-open` and `au-close` from the native `toggle` event, which arrives a task after the change, and only when the state differs from the last one it reported. An open and a close in the same task coalesce and dispatch nothing. `au-close.detail` is `{ reason }` (`'api'` for `open = false` and `hide()`), with the reason fixed at the closing `beforetoggle`.
- **`au-menu` events.** `au-menu` shares the popover after-event rule: `au-open` and `au-close` come from the native `toggle`, on every real transition, and `au-close.detail` is `{ reason }` with `'escape'`, `'light-dismiss'`, `'trigger'`, `'select'`, `'tab'` or `'api'`. It has **no `au-before-close`** (menu closes are not vetoable). It adds `au-menu-select` (bubbles, composed, not cancelable, `detail: { value, item, checked }`, `checked` being `null` for a plain item), a typed custom event because no native event expresses "an item was chosen". It fires once per **user** activation (a click, or Enter or Space, which call `item.click()`), after the item's `checked` state changed and before the menu closes. Changing `checked`, `disabled` or `open` from code dispatches nothing.
- **Platform-forced closes.** When the platform does not let a close be canceled, `au-before-close` is still dispatched, with `cancelable: false`, and the close goes ahead. Check `event.cancelable` before relying on cancel. In Chromium this happens for an Escape pressed with no user activation since the last close request (CloseWatcher rules): after one Escape is canceled, a second Escape without a click or key activation in between cannot be canceled. Because the flag varies per event, `au-before-close` is dispatched by hand with the document-derived `CustomEvent` constructor instead of a Stencil `EventEmitter`.

### Toast events: `au-before-dismiss` and the internal `au-toast-request`

`au-toast` reuses `au-before-dismiss` from `au-alert`, with a payload.

- **`au-before-dismiss` on a toast** is cancelable, bubbles and is composed. It is dispatched **by `au-toast-region`, on the `au-toast` element**, by hand with the document-derived `CustomEvent` constructor. Outside the region, `event.target` is the `au-toast-region` host. `detail` is `{ reason, id }`: `reason` is `'dismiss-button'`, `'timeout'` or `'action'`, and `id` is the id of the toast's `showToast()` handle (the `key` when one was given), which is how a listener tells toasts apart. (`au-alert` keeps `detail` `null`.)
- **Cancel semantics.** A canceled `'dismiss-button'` or `'action'` keeps the toast, and its timer, if any, keeps running. A canceled `'timeout'` keeps the toast and makes it persistent until a dedupe by `key` restarts its timer.
- **No event for programmatic changes.** `handle.dismiss()`, `region.dismiss(id)`, promotion from the queue and moves of the region dispatch nothing.
- **`au-toast-request`** is internal and not part of the public contract. The buttons of an `au-toast` dispatch it on their own host (`bubbles: true`, `composed: false`, not cancelable, `detail: { reason: 'dismiss-button' | 'action' }`), and the region handles it, as `au-item-update` works for grouped components. The toast never dispatches the public event itself, because only the region knows the id, the queue and the result of the cancel.

### Tab events: `au-tab-change`

`au-tabs` dispatches `au-tab-change` from its host with a Stencil `EventEmitter`: `bubbles: true`, `composed: true`, **`cancelable: false`**. `detail` is `AuTabChangeDetail`, `{ value: string; previousValue: string | null }`, where `previousValue` is the effective selection before (`null` when there was none).

- **User-only.** It fires once per interaction that changes the effective selection: a click, Enter or Space in manual mode, arrows, Home or End in automatic mode. Programmatic `selected` writes, a consumer `tab.selected = true`, slot changes, removal of the selected tab and the blank-value default dispatch nothing, as for `au-radio-group`.
- **State at dispatch.** Before dispatch, `host.selected` and the old and new tabs' `selected` properties are already set, and the indicator custom properties are measured. The reflected attributes and `aria-selected` render in Stencil's next update, so listeners use `detail` or the properties.
- **Nested sets.** An inner set's event bubbles through the outer host. Listeners check `event.target`.
- **Cancel.** It is not cancelable. A cancelable `au-before-tab-change` would follow the `au-before-<action>` rule and is an additive later change.
- **`au-item-update`** is internal (see the grouped-components convention), shared by `au-tab` and `au-tab-panel`.

### Navbar events: `au-navbar-toggle`

`au-navbar` dispatches `au-navbar-toggle` from its host with a Stencil `EventEmitter`: `bubbles: true`, `composed: true`, **`cancelable: false`**. `detail` is `AuNavbarToggleDetail`, `{ open: boolean; reason: 'menu-button' | 'escape' | 'link' | 'outside' | 'focus-out' | 'resize' | 'api' }`.

- **After-event rule, not the user-only rule.** It follows the overlay rule (`au-open` and `au-close`), not `au-tab-change`: the panel is a disclosure overlay whose consumers sync side effects, so it fires on **every real transition**, including programmatic `open` writes (`reason: 'api'`). It is dispatched after `open` is set, so `navbar.open === detail.open` in a listener.
- **Reasons.** `menu-button` (the button toggled), `escape`, `link` (a link inside the panel was clicked, even if a router canceled it), `outside` (a pointer press outside the host), `focus-out` (focus moved outside the host; a `null` related target does not count), `resize` (the bar became expanded) and `api`.
- **Not a transition.** A `true` `open` written while the bar is expanded is reverted with no event.
- **Cancel.** Not cancelable. A cancelable `au-before-navbar-toggle` would follow the `au-before-<action>` rule and is an additive later change.
- **`au-nav-link`** dispatches the internal `au-item-update` (bubbles, not composed) when `aria-current`, `href` or `disabled` change. It is not public, and `au-navbar` ignores it. The links themselves emit only the native `click`; see the router rule above.

### Chip events: `au-chip-change` and `au-before-remove`

`au-chip` dispatches two events from its host.

- **`au-chip-change`** is a Stencil `EventEmitter`: `bubbles`, `composed`, **not cancelable**, `detail: { selected: boolean }` (the new value). It is **user-only** (the `au-tab-change` rule): a click, Enter or Space on the toggle button flips `selected` first and then dispatches, so `chip.selected === detail.selected` in a listener. Programmatic writes dispatch nothing. One per activation. The native `click` still reaches the host, retargeted.
- **`au-before-remove`** follows the `au-before-<action>` rule: `bubbles`, `composed`, **cancelable**, `detail: { reason: 'remove-button' | 'keyboard' }`, dispatched by hand with the document-derived `CustomEvent` constructor. It fires synchronously before a user removal (the remove button, or Delete or Backspace without Alt, Ctrl or Meta, not a repeat and not composing). If it is not canceled, the chip moves focus to a neighbor and sets the reflected `removed` property, which hides the host. Setting `removed` from code dispatches nothing. It is a separate name from `au-before-dismiss` on purpose: a document listener written for alerts and toasts must not also catch chip removals.
- **No after-event.** Frameworks drop the item from their data in the `au-before-remove` handler (without canceling) and their re-render removes the element; the chip never deletes its own element.

### Disclosure events: `au-toggle`

`au-accordion-item` dispatches `au-toggle` from its host with a Stencil `EventEmitter`: `bubbles: true`, `composed: true`, **`cancelable: false`**. `detail` is `AuToggleDetail`, `{ open: boolean }` (the new state). The generic name is deliberate, so other disclosures (`au-nav-group`, later) can adopt it.

- **After-event rule.** It follows the overlay rule, not the user-only rule: it fires on **every real transition** of `open`, including `item.open = true`, a single-mode close caused by a sibling and a fragment link that opens a panel (the native `toggle` event fires for programmatic changes too). The `open` state the markup arrived with is not a transition. A close by a single-mode accordion at load is one, even when the item upgrades after its accordion (the custom elements build), so it reports `{ open: false }` from the item whether or not the item had rendered.
- **Only real transitions.** The event comes from the change of the `open` property, so the coalesced native `toggle` of an `open = true; open = false` pair (the item reads `details.open` at event time and finds no change), and the native `toggle` that follows a programmatic write, dispatch nothing.
- **Order in single mode.** When the user opens B, B's `au-toggle({ open: true })` fires first and then each closed sibling's `au-toggle({ open: false })` in DOM order. `au-accordion` dispatches no event of its own: outside it, `event.target` is the item. Nested accordions bubble through the outer host; listeners check `event.target`.
- **Cancel.** Not cancelable. A cancelable `au-before-toggle` would follow the `au-before-<action>` rule and is an additive later change.
- **`au-item-update`** is internal (see the grouped-components convention): the item dispatches it after `open` or `disabled` change, and the accordion re-syncs on it.

### Segmented control events: `input` and `change`

`au-segmented-control` has no native control, so, like `au-radio-group`, it dispatches its own composed, bubbling `input` and then `change` from the host, and **only when the user changes the selection** (single mode: arrow keys, Space or a click on an unselected option; multiple mode: Space, Enter or a click, which toggle). Read `value` (single) or `values` (multiple, a new array every time) from the host. Programmatic changes (`value`, `values`, `option.selected`), switching `multiple`, form reset and state restore dispatch nothing, and neither does a click on the already-selected option in single mode. Its `au-segmented-option` items send the internal `au-item-update` to the group; it is not part of the public contract.

### Slider events: `input` and `change`

`au-slider` wraps a native `<input type="range">`, so, like `au-select`, it keeps the native events. The native `input` is composed: it reaches the host with the host as `target` and is **not** re-dispatched. The native `change` is not composed, so the component forwards **one** composed, bubbling `change` from the host. The host `value` is updated before either reaches a listener, so a listener can read `event.currentTarget.value`. Both fire on user changes only: setting `value` from code, changing `min`, `max` or `step`, form reset and state restore dispatch nothing.

### Number input events: `input` and `change`

`au-number-input` wraps a native `<input type="number">`, so, like `au-input`, it keeps the native events for typing: the native `input` is composed (the host is the `target`, `value` is updated before a listener runs) and is **not** re-dispatched, and the non-composed native `change` is forwarded **once** from the host. A **stepper click** has no native event source (native `stepUp()` dispatches nothing), so the component writes the result and dispatches one host `input` and then one host `change` (`dispatchHostInput`, `dispatchHostChange`), both composed and bubbling, with `value` already updated. A click that would not change the value (a disabled button) dispatches nothing. Setting `value`, `min`, `max` or `step` from code, form reset and state restore dispatch nothing.

`au-field` has no event.

### Combobox events: `input` and `change`

`au-combobox` has **no custom event**. Typing produces the inner input's native `input`, which is composed: it reaches the host with the host as `target` and is **not** re-dispatched, and `query` is updated before a listener runs (read `host.query`; the async recipe listens to it). A **commit** (Enter on the active option, or a click on an enabled option) dispatches **one** composed, bubbling host `change`, and only when `value` actually changed. Emptying the input and then blurring it or pressing Enter clears the value and dispatches one `change` if it was non-empty. Setting `value`, `query`, `options` or `open` from code, form reset and state restore dispatch nothing, and neither does the revert of the text on blur. There is no open or close event in v1 (`open` is reflected for CSS).

### Splitter event: `au-splitter-change`

`au-splitter` has no native control and no native event for "the boundary moved", so it has one custom event, `au-splitter-change`, with `detail: { value: number }` (the start pane's share in percent). It bubbles, is composed and is **not cancelable**. It is **user-only** and fires **once per interaction**: once per handled key that changed `value` (arrows, Home, End and Enter, including the Enter collapse and restore), and once at `pointerup` when a drag changed the value. It never fires per `pointermove` (the host `value` is live during a drag for anyone who reads it, and the panes can be observed with `ResizeObserver`), never for a programmatic write of `value`, `min`, `max` or `step`, and never for a `pointercancel`, which restores the value from before the drag. Persist the value from this event.

### Table event: `au-sort`

`au-table` fires `au-sort` after a **user** activation of a sortable header (a click, or Enter or Space on its native button) changed the sort. It is an after-event: `bubbles: true`, `composed: true`, `cancelable: false`, `detail: { key, direction }` with `direction` `'ascending'` or `'descending'`.

- **User-only.** Writing `sort-key` or `sort-direction` from code updates `aria-sort` and dispatches nothing, like `au-chip-change`.
- **State first.** The component writes `sortKey` and `sortDirection` and `aria-sort`, and then dispatches, so `table.sortKey === detail.key` inside a listener.
- **The consumer sorts.** The component never reorders a row: it reports a requested ordering that the consumer carries out (it owns the data, the comparator and the locale). That is why the name is a generic verb, like `au-toggle` and `au-copy`, and not `au-*-change`, which reports the value of a control.
- **Veto.** The click that activates a header is the native one: `preventDefault()` on the header button's click prevents the sort and the event.

### Clipboard event: `au-copy`

`copyText()` (`@re-code/aurora/clipboard`) is a service, not an element, and it reports every copy with one `au-copy` event. It is an after-event: it reports the result, and nothing can be canceled (`cancelable: false`, `bubbles: true`, `composed: true`). It is built with the document-derived `CustomEvent` constructor.

- **Once per call.** One `au-copy` is dispatched per call when a document exists, including failed and invalid calls (`empty`, `invalid`). With no document nothing is dispatched. It is dispatched synchronously once the result is known, **before** the returned promise resolves, so listeners run before code that `await`s `copyText`.
- **Target.** `options.target` when it is a connected element, else `document`, so a `document` listener sees every copy exactly once. From a shadow root, the event is retargeted to the host as usual and `composedPath()[0]` is the real button.
- **Detail.** `detail` is the `CopyResult` the promise resolves with: `{ ok: true, method }` or `{ ok: false, method, reason, error? }`. It **never contains the copied text**, because the text may be a secret.
- **A component passes its host as `target`.** `au-copy` from the host is then that component's only copy event: a component adds no second copy event (one notification per interaction, section 3). The service announces nothing; the component announces its own localized text ("Copied", "Copy failed") through the announcer. `au-code-block` passes its host, so its only copy event is `au-copy` from the `au-code-block` element, with `event.target` and `composedPath()[0]` both the host. A late result of an older click still fires its own `au-copy`, but changes neither the copy state nor the announcement.

Example for a future input-like component:

```ts
import { Component, Event as StencilEvent, EventEmitter, h } from '@stencil/core';

interface AuValueChangeDetail {
  value: string;
}

@StencilEvent({
  eventName: 'au-value-change',
  bubbles: true,
  composed: true,
}) valueChange!: EventEmitter<AuValueChangeDetail>;

private notifyValueChange(value: string): void {
  this.valueChange.emit({ value });
}
```

A consumer can listen without any framework dependency:

```ts
input.addEventListener('au-value-change', (event) => {
  const detail = (event as CustomEvent<AuValueChangeDetail>).detail;
  updateValue(detail.value);
});
```

## 3. Testing requirements

For every public event, test:

- It fires exactly when documented and only once per interaction.
- Its payload and runtime type are correct (for custom events).
- Its `bubbles`, `composed`, and `cancelable` flags match the public contract.
- It can be observed from outside Shadow DOM when promised.
- Disabled, loading, or otherwise unavailable controls do not emit activation events.
- Cancellable events actually respect `preventDefault()`.

Use real-browser Playwright coverage for event propagation across Shadow DOM. Unit tests alone are not sufficient to prove browser retargeting and composed behavior.
