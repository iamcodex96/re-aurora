# `au-button`

A themed action control built on the native HTML `<button>` element.

## Usage

```html
<au-button variant="primary" size="medium">Save changes</au-button>
<au-button variant="outline" loading>Saving changes</au-button>
<au-button type="submit">Submit form</au-button>
```

Use the native button type explicitly when submitting or resetting a form. The default is `button` to prevent accidental submission. Icon-only buttons must provide an `aria-label`.

## Public API

| Property / attribute | Type | Default | Description |
|---|---|---|---|
| `variant` | `primary \| secondary \| outline \| ghost \| danger` | `primary` | Visual intent. Invalid runtime values fall back to `primary`. |
| `size` | `small \| medium \| large` | `medium` | Button density. Invalid runtime values fall back to `medium`. |
| `type` | `button \| submit \| reset` | `button` | Native button type. Invalid runtime values fall back to `button`. |
| `disabled` | `boolean` | `false` | Applies native disabled behavior. |
| `loading` | `boolean` | `false` | Shows an inline indicator, sets `aria-busy`, and disables activation while preserving the slotted label. |
| `aria-label` (`ariaLabel`) | `string` | — | Accessible name for icon-only or non-textual content. |

The component emits no custom events. Native click and form behavior remain available through the internal native button.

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
