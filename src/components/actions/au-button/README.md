# `au-button`

A themed action control built on the native HTML `<button>` element.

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

| Property / attribute       | Type                                                 | Default   | Description                                                                                              |
| -------------------------- | ---------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------- |
| `variant`                  | `primary \| secondary \| outline \| ghost \| danger` | `primary` | Visual intent. Invalid runtime values fall back to `primary`.                                            |
| `size`                     | `small \| medium \| large`                           | `medium`  | Button density. Invalid runtime values fall back to `medium`.                                            |
| `type`                     | `button \| submit \| reset`                          | `button`  | Native button type. Invalid runtime values fall back to `button`.                                        |
| `disabled`                 | `boolean`                                            | `false`   | Applies native disabled behavior.                                                                        |
| `loading`                  | `boolean`                                            | `false`   | Shows an inline indicator, sets `aria-busy`, and disables activation while preserving the slotted label. |
| `form`                     | `string`                                             | —         | Id of the form the button belongs to, for buttons outside that form. Reflected to the host.              |
| `aria-label` (`ariaLabel`) | `string`                                             | —         | Accessible name for icon-only or non-textual content.                                                    |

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

## Composition and states

Loading is owned by `au-button`; it does not create a second view or depend on a separate skeleton component. The content stays rendered while the indicator is shown, preserving the button's accessible name and reducing layout shift.

## Theming

The component exposes CSS Custom Properties including:

- `--aurora-button-font-family`, `--aurora-button-font-weight`, `--aurora-button-radius`
- `--aurora-button-transition-duration`, `--aurora-button-content-gap`, `--aurora-button-focus-color`
- `--aurora-button-primary-*`, `--aurora-button-secondary-*`, `--aurora-button-outline-*`, `--aurora-button-ghost-*`, `--aurora-button-danger-*`
- `--aurora-button-small-font-size`, `--aurora-button-large-font-size`

The native button is exposed through `::part(control)`. The loading indicator and content are exposed through `::part(spinner)` and `::part(content)`.

Reduced motion disables the spinner rotation and transitions. Forced-colors mode uses system colors for boundaries and focus indication.

The component's public properties are represented in Stencil-generated component declarations. Internal TypeScript contracts are kept separate from the runtime export barrel.

### Testing native disabled behavior

Component specs verify the reflected `disabled` attribute. Browser-native `HTMLButtonElement.disabled` behavior, keyboard activation and click suppression are verified in the Playwright suite.
