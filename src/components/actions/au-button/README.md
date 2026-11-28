# `au-button`

A themed action control built on the native HTML `<button>` element. With `href`, it renders a native `<a>` instead (see "Link mode").

## Usage

```html
<au-button variant="primary" size="medium">Save changes</au-button>
<au-button variant="outline" loading>Saving changes</au-button>
```

The default native button type is `button` to prevent accidental submission. Icon-only buttons must provide an `aria-label`.

## Form behavior

`au-button` is a form-associated custom element, so `type="submit"` and `type="reset"` work with the form that owns the button: an ancestor `<form>`, or the form named by the `form` attribute.

```html
<form id="profile">
  <au-input name="email" label="Email address" required></au-input>
  <au-button type="submit">Save</au-button>
  <au-button type="reset" variant="outline">Reset</au-button>
</form>

<au-button type="submit" form="profile">Save from outside the form</au-button>
```

- **Submit** runs the form's constraint validation, then fires a cancelable `submit` event (`form.requestSubmit()`). An invalid control blocks submission.
- **Reset** fires a cancelable `reset` event and resets the form (`form.reset()`).
- **Cancelation:** call `preventDefault()` on the `click` event, in any listener on the host or an ancestor, to stop the submit or reset. The action runs one task after the click, so every listener has had its turn. A listener that sets `loading` during `click` does not cancel the submit.
- **Disabled and loading** buttons never fire `click`, so they never submit or reset. A button inside a `<fieldset disabled>` is disabled the same way and works again when the fieldset is enabled.
- **`type="button"`** (the default), an invalid type, or a button with no form owner does nothing beyond firing `click`.
- **Submitter:** `SubmitEvent.submitter` is `null`. The button adds no entry to `FormData`, and `name`, `value`, `formaction`, `formmethod`, `formnovalidate` and `formtarget` are not supported. A custom element is not a valid submitter, so `requestSubmit` is called without one.
- **Implicit submission:** pressing Enter inside an `au-input` does not submit the form, because the input lives in Shadow DOM.

## Public API

| Property / attribute             | Type                                                 | Default                  | Description                                                                                              |
| -------------------------------- | ---------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------- |
| `variant`                        | `primary \| secondary \| outline \| ghost \| danger` | `primary`                | Visual intent. Invalid runtime values fall back to `primary`.                                            |
| `size`                           | `small \| medium \| large`                           | `medium`                 | Button density. Invalid runtime values fall back to `medium`.                                            |
| `type`                           | `button \| submit \| reset`                          | `button`                 | Native button type. Invalid runtime values fall back to `button`.                                        |
| `disabled`                       | `boolean`                                            | `false`                  | Applies native disabled behavior.                                                                        |
| `loading`                        | `boolean`                                            | `false`                  | Shows an inline indicator, sets `aria-busy`, and disables activation while preserving the slotted label. |
| `form`                           | `string`                                             | —                        | Id of the form the button belongs to, for buttons outside that form. Reflected to the host.              |
| `aria-label` (`ariaLabel`)       | `string`                                             | —                        | Accessible name for icon-only or non-textual content.                                                    |
| `popovertarget`                  | `string`                                             | —                        | Id of a popover to invoke. See "Overlay triggers". Not reflected.                                        |
| `aria-describedby`               | `string`                                             | —                        | Space-separated ids that describe the button. See "Overlay triggers". Not reflected.                     |
| `aria-pressed` (`ariaPressed`)   | `string`                                             | —                        | `true`, `false`, `mixed`. Toggle state, button mode only. See "ARIA states". Not reflected.              |
| `aria-expanded` (`ariaExpanded`) | `string`                                             | —                        | `true`, `false`. Not forwarded while `popovertarget` is in effect. Not reflected.                        |
| `aria-haspopup` (`ariaHasPopup`) | `string`                                             | —                        | `true`, `menu`, `listbox`, `tree`, `grid`, `dialog`. `false` is omitted. Not reflected.                  |
| `aria-controls` (`ariaControls`) | `string`                                             | —                        | Space-separated ids, forwarded as `ariaControlsElements`. Not reflected.                                 |
| `aria-current` (`ariaCurrent`)   | `string`                                             | —                        | `page`, `step`, `location`, `date`, `time`, `true`. `false` is omitted. Not reflected.                   |
| `href`                           | `string`                                             | —                        | A non-blank value renders a link. See "Link mode". Not reflected.                                        |
| `target`                         | `string`                                             | —                        | Link target. `_blank` adds the new-tab indicator and `rel` tokens. Not reflected.                        |
| `rel`                            | `string`                                             | —                        | Merged with `noopener noreferrer` for `_blank`. Not reflected.                                           |
| `new-tab-label` (`newTabLabel`)  | `string`                                             | `'(opens in a new tab)'` | Localizable, visually hidden new-tab text. Not reflected.                                                |

## Events

`au-button` exposes the native DOM `click` event from its internal HTML button. It does not re-emit a second custom click event: the browser's click event already bubbles and is composed across the Shadow DOM boundary. Outside listeners receive the `<au-button>` host as the retargeted `event.target`.

| Event   | Type                            | Bubbles | Composed | When                                                                           |
| ------- | ------------------------------- | ------: | -------: | ------------------------------------------------------------------------------ |
| `click` | `MouseEvent` (native DOM event) |     Yes |      Yes | The enabled button is activated by pointer, keyboard, or assistive technology. |

Disabled and loading buttons use the native `disabled` state, so they do not activate and do not dispatch `click`.

### Vanilla JavaScript

```ts
const button = document.querySelector('au-button');

button?.addEventListener('click', (event: MouseEvent) => {
  saveChanges(event);
});
```

### Vue

```vue
<au-button @click="saveChanges">Save changes</au-button>
```

Use `@click`, the standard Vue event listener shorthand. `@event:on-click` is not the event name exposed by this component.

### Lit

```ts
html`<au-button @click=${saveChanges}>Save changes</au-button>`;
```

### Stencil JSX

```tsx
<au-button onClick={(event: MouseEvent) => this.saveChanges(event)}>Save changes</au-button>
```

The native event's `target` is retargeted to the `<au-button>` host when observed outside its Shadow DOM. Use `currentTarget` when you need the listener host.

Aurora will use Stencil's `@Event()` / `EventEmitter<T>` only for component-specific custom events that add meaning beyond an existing native DOM event. Such events must have typed `detail`, documented propagation behavior, and a stable public name. Do not wrap or duplicate native events such as `click`, `focus`, or `blur`.

## Overlay triggers

`au-button` can invoke an `au-popover` and can be described by an `au-tooltip`. Its native `<button>` lives in a Shadow Root, which an `id` reference from the light DOM cannot reach, so the host forwards two attributes to the inner button as element references:

| Attribute          | Forwarded to (inner `<button>`) | Notes                                                                                         |
| ------------------ | ------------------------------- | --------------------------------------------------------------------------------------------- |
| `popovertarget`    | `popoverTargetElement`          | Only in button mode, when the effective `type` is `button`. Resolved in the host's root node. |
| `aria-describedby` | `ariaDescribedByElements`       | Space-separated ids, resolved in the host's root node, missing ids skipped, in order.         |

```html
<au-button popovertarget="filters">Filters</au-button>
<au-popover id="filters">...</au-popover>

<au-button id="save" aria-label="Save" aria-describedby="save-tip">...</au-button>
<au-tooltip id="save-tip" for="save">Saves the file</au-tooltip>
```

- **Re-resolution.** The ids are looked up again after every render, when the inner button takes focus, and at the start of the inner button's `click` (before the native activation behavior). A target added after the button, or replaced under the same id, still works.
- **Where the ids resolve.** In `host.getRootNode()`: the document, or the shadow root the button is in. A target in another tree scope is not found.
- **Not reflected.** The attributes stay on the host exactly as the consumer wrote them. `au-button` never writes or removes them, and never **adds** `aria-expanded`, `aria-controls` or `aria-haspopup` on its own: the platform implies the invoker's expanded state. It does forward values the consumer wrote (see "ARIA states").
- **`aria-expanded` with `popovertarget`.** While `popovertarget` is in effect (button mode, a non-blank `popovertarget`, effective `type` `button`), `aria-expanded` is **not** forwarded, because the platform owns the invoker's expanded state and an explicit value would only risk going stale. `aria-haspopup` and `aria-controls` are forwarded as written, but an `au-popover` disclosure should not set `aria-haspopup`.
- **Link mode.** `popovertarget` does nothing on a link (an `<a>` cannot invoke a popover), and logs one warning per document.
- **Types.** `popovertarget` is ignored for `type="submit"` and `type="reset"`, as for a native button in a form.
- **Disabled and loading** buttons cannot invoke anything: the inner button is natively disabled.
- **Without the Popover API** the `popovertarget` forward does nothing, because `popoverTargetElement` does not exist.

## ARIA states

A toggle, a disclosure or menu trigger and the current item are written on the **host**, as `aria-label` and `aria-describedby` are. The consumer is the only writer: `au-button` renders a normalized copy on its inner control and never writes, removes or reflects the host attributes.

```html
<au-button aria-pressed="true">Bold</au-button>
<au-button aria-expanded="false" aria-haspopup="menu" aria-controls="actions">Actions</au-button>
<ul id="actions" hidden>
  ...
</ul>
<au-button href="/docs" aria-current="page">Docs</au-button>
```

| Attribute       | Accepted values (trimmed, case-insensitive)         | Notes                                                                               |
| --------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `aria-pressed`  | `true`, `false`, `mixed`                            | Button mode only. `false` is kept: it is what makes the button a toggle.            |
| `aria-expanded` | `true`, `false`                                     | Not forwarded while `popovertarget` is in effect (see "Overlay triggers").          |
| `aria-haspopup` | `true`, `menu`, `listbox`, `tree`, `grid`, `dialog` | `false` is omitted.                                                                 |
| `aria-controls` | Space-separated ids                                 | Forwarded as `ariaControlsElements`, resolved like `aria-describedby`.              |
| `aria-current`  | `page`, `step`, `location`, `date`, `time`, `true`  | `false` is omitted. `au-button` gives it no visual style: navigation components do. |

- **Unset, empty and omitted values** are not rendered and log nothing. **Any other value** is not rendered and logs one `console.warn` per document and attribute, naming `au-button`, the attribute and the value.
- **`aria-controls`** ids are resolved in `host.getRootNode()` after every render, when the inner control takes focus and at the start of `click`. Missing ids are skipped. An id in another tree scope (for example inside a sibling component's shadow root) is not found. The same single resolver serves `aria-describedby` and `popovertarget`.
- **Disabled and loading** buttons keep their forwarded state: a disabled toggle still reports `pressed`.
- **Pressed visual.** The state is not shown by color alone. `aria-pressed="true"` adds an inset ring (`--aurora-button-pressed-shadow`, default `inset 0 0 0 2px currentColor`) and the variant's hover background. `aria-pressed="mixed"` adds an inset bar (`--aurora-button-mixed-shadow`). In forced colors a pressed button uses `SelectedItem` and `SelectedItemText`, and a mixed one uses a `Highlight` border plus the bar. The focus ring is an outline, so a focused pressed button shows both cues.
- **Known artifact.** A host `aria-haspopup`, `aria-controls`, `aria-describedby` or `aria-label` leaves a role-less `generic` node around the inner control in Chromium's accessibility tree (it is not focusable and axe reports nothing). It cannot be removed from the host, and a screen-reader check is a Phase 6 item. If that check finds double announcements, the fallback is non-`aria-` property names, which is a breaking change.

## Link mode

A non-blank `href` makes `au-button` render `<a part="control" class="button ...">` instead of `<button>`, with the same classes, parts and slot. A missing, empty or whitespace-only `href` means button mode, with no warning. There is one accessible name, one tab stop and one focus ring, on the `<a>`; the host is never focusable. Switching at runtime swaps the element and re-applies every forward (focus is lost, as for a button that becomes disabled).

```html
<au-button href="/docs" variant="outline">Docs</au-button>
<au-button href="https://example.com" target="_blank">Example</au-button>
<au-button
  href="https://example.com"
  target="_blank"
  new-tab-label="(s'ouvre dans un nouvel onglet)"
>
  Exemple
</au-button>
```

- **`href`** is rendered as written, with no sanitization. `::part(control)` is the `<a>` in link mode.
- **`target`** is forwarded when it is not blank. A **new tab** means `target` trims and lowercases to `_blank`. Other targets are forwarded and get no indicator.
- **`rel`** is split on whitespace, lowercased and deduplicated. For a new tab, `noopener` and `noreferrer` are appended when missing. Consumer tokens are never removed. An explicit `opener` suppresses the added `noopener`. An empty result renders no `rel`.
- **New-tab indicator.** For `_blank`, two things follow the content: a visually hidden text (`new-tab-label`, default `(opens in a new tab)`, blank falls back to the default) and an inline `aria-hidden` icon (`part="new-tab-icon"`, sized 1em, `stroke: currentColor`, no `au-icon` dependency). With an `aria-label`, the inner label becomes `` `${label} ${newTabLabel}` ``. Cross-origin links are not detected.
- **Unavailable link.** `disabled`, `loading` or a disabled ancestor fieldset render `<a role="link" aria-disabled="true">` with **no** `href`, `target`, `rel` or `tabindex`: it is not focusable and not in the tab order, like a disabled button. `loading` adds `aria-busy="true"` and the spinner. The content, the new-tab text and the icon stay, so dimensions are preserved. A `click` reaching the inner `<a>` is canceled and stopped there, so host and document listeners receive nothing. A disabled fieldset disables a link here, unlike a native `<a>`.
- **`type` and `form`.** Link mode wins: `type` is ignored, the click never calls `requestSubmit()` or `reset()`, and the `form` attribute has no effect. A submit or reset `type` with `href` logs one warning per document.
- **Attributes that do not apply.** `popovertarget` and `aria-pressed` are not forwarded, and each logs one warning per document. `aria-label`, `aria-describedby`, `aria-controls`, `aria-expanded`, `aria-haspopup` and `aria-current` are forwarded to the `<a>`.
- **Keyboard.** Native link behavior: Enter activates, Space does not.
- **Events and routers.** `click` is the native, composed, cancelable event. Calling `preventDefault()` in any listener on the host or an ancestor cancels the navigation. There is no `router` property and no custom navigate event.

```ts
// Router recipe: take over plain left clicks, leave the browser alone for everything else.
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('au-button[href]');
  if (!link || event.defaultPrevented) return;
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  const target = link.getAttribute('target');
  if (modified || event.button !== 0 || (target && target !== '_self')) return;
  event.preventDefault();
  router.push(link.getAttribute('href') ?? '/');
});
```

Not supported (each can be added later): `download`, `hreflang`, `referrerpolicy` and `ping`, URL sanitization, cross-origin detection, a slotted-anchor mode, focusable disabled links, and a visual style for `aria-current`.

## Focus

`au-button` attaches its shadow root with `delegatesFocus: true`: it has one focusable element (the inner `button`, or the `a` in link mode). `button.focus()` and the `autofocus` attribute focus that control, a click on the host's own box focuses it, and the host adds no tab stop. A disabled button or an unavailable link takes no focus.

## Composition and states

Loading is owned by `au-button`; it does not create a second view or depend on a separate skeleton component. The content stays rendered while the indicator is shown, preserving the button's accessible name and reducing layout shift.

## Theming

The component exposes CSS Custom Properties including:

- `--aurora-button-font-family`, `--aurora-button-font-weight`, `--aurora-button-radius`
- `--aurora-button-transition-duration`, `--aurora-button-content-gap`, `--aurora-button-focus-color`
- `--aurora-button-primary-*`, `--aurora-button-secondary-*`, `--aurora-button-outline-*`, `--aurora-button-ghost-*`, `--aurora-button-danger-*`
- `--aurora-button-small-font-size`, `--aurora-button-large-font-size`

The native control is exposed through `::part(control)` (the `<a>` in link mode). The loading indicator, content and new-tab icon are exposed through `::part(spinner)`, `::part(content)` and `::part(new-tab-icon)`. Also: `--aurora-button-pressed-shadow` and `--aurora-button-mixed-shadow`. The danger variant's text color is `--aurora-button-danger-color`, defaulting to `--aurora-color-danger-contrast`.

Reduced motion disables the spinner rotation and transitions. Forced-colors mode uses system colors for boundaries and focus indication.

The component's public properties are represented in Stencil-generated component declarations. Internal TypeScript contracts are kept separate from the runtime export barrel.

### Testing native disabled behavior

Component specs verify the reflected `disabled` attribute. Browser-native `HTMLButtonElement.disabled` behavior, keyboard activation and click suppression are verified in the Playwright suite.
