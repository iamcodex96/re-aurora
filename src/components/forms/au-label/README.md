# `au-label`

A small label primitive for form composition. It renders a native `<label>` when `for` is supplied, or an inline `<span>` when it is used as label content inside a composite control.

## Usage

```html
<au-label for="email" required>Email address</au-label>
<input id="email" name="email" type="email" required />
```

A future Shadow DOM form control can own the native label-to-input relationship and slot this component as its label content:

```html
<au-input>
  <au-label slot="label">Email address</au-label>
</au-input>
```

In that composition, omit `for`: the parent control must render the native `<label>` and its internal control in the same shadow root. A `for` reference cannot cross a Shadow DOM boundary.

## Public API

| Property / attribute | Type                       | Default  | Description                                                                               |
| -------------------- | -------------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `for` (`htmlFor`)    | `string`                   | —        | Associates the native label with a labelable element in the same DOM tree scope.          |
| `required`           | `boolean`                  | `false`  | Adds a decorative asterisk. The control must separately expose its actual required state. |
| `size`               | `small \| medium \| large` | `medium` | Typography size. Invalid runtime values fall back to `medium`.                            |

The component has no custom events or keyboard behavior. It preserves native label behavior when `for` is supplied.

## Theming

- `--aurora-label-color`
- `--aurora-label-font-family`
- `--aurora-label-font-weight`
- `--aurora-label-line-height`
- `--aurora-label-font-size`
- `--aurora-label-small-font-size`
- `--aurora-label-medium-font-size`
- `--aurora-label-large-font-size`
- `--aurora-label-required-color`
- `--aurora-label-required-font-weight`

The component uses scoped light-DOM rendering intentionally so a native `label[for]` can associate with native controls in the same tree scope. It does not expose Shadow DOM CSS parts.

The component's public properties are represented in Stencil-generated component declarations. Internal TypeScript contracts are kept separate from the runtime export barrel.
