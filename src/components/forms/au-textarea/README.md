# au-textarea

A themeable, form-associated multi-line text-entry component backed by a native `<textarea>` inside Shadow DOM. It reuses the internal form-control helper in `src/shared/form-control/` and behaves like `au-input` for value, validation, reset and state restoration.

## Usage

```html
<au-textarea
  name="message"
  label="Message"
  placeholder="Write your message"
  rows="5"
  required
  hint="Plain text only."
></au-textarea>
```

Register the component through its granular package entrypoint:

```ts
import '@re-code/aurora/forms/au-textarea';
```

## Properties

| Property                         | Type                                     | Default         | Description                                                                              |
| -------------------------------- | ---------------------------------------- | --------------- | ---------------------------------------------------------------------------------------- |
| `name`                           | `string`                                 | -               | Form field name (reflected).                                                             |
| `label`                          | `string`                                 | -               | Visible label, a native `<label for>` in the same shadow tree.                           |
| `value`                          | `string`                                 | `''`            | Mutable current value.                                                                   |
| `default-value` (`defaultValue`) | `string`                                 | -               | Initial value when `value` is absent, and the reset target.                              |
| `placeholder`                    | `string`                                 | -               | Empty-value hint.                                                                        |
| `rows`                           | `number`                                 | `3`             | Visible text rows. A value that is not a positive integer falls back to `3`.             |
| `resize`                         | `none \| vertical \| horizontal \| both` | `vertical`      | CSS `resize` of the control (reflected). An unsupported value falls back to `vertical`.  |
| `size`                           | `small \| medium \| large`               | `medium`        | Control density (reflected). An unsupported value falls back to `medium`.                |
| `required`                       | `boolean`                                | `false`         | Enables native required validation (reflected).                                          |
| `disabled`                       | `boolean`                                | `false`         | Disables the control and excludes it from submission (reflected).                        |
| `invalid`                        | `boolean`                                | `false`         | Forces the invalid visual and validation state (reflected).                              |
| `readonly` (`readOnly`)          | `boolean`                                | `false`         | Prevents editing, keeps the value submitted, bars constraint validation (reflected).     |
| `minlength`, `maxlength`         | `number`                                 | -               | Native text-length constraints.                                                          |
| `autocomplete`                   | `string`                                 | -               | Native autocomplete tokens.                                                              |
| `spellcheck`                     | `boolean`                                | browser default | Rendered as the enumerated `"true"` / `"false"`; omitted unless explicitly supplied.     |
| `hint`                           | `string`                                 | -               | Supporting text referenced by `aria-describedby`.                                        |
| `error`                          | `string`                                 | -               | Error text, referenced by `aria-describedby`, announced politely (`aria-live="polite"`). |
| `invalid-message`                | `string`                                 | -               | Fallback validation message for the custom invalid state. Not rendered.                  |
| `form`                           | `string`                                 | -               | ID of an externally associated form (reflected).                                         |
| `aria-label`                     | `string`                                 | -               | Accessible name, used only when no visible `label` is supplied.                          |

Unsupported `rows`, `resize` and `size` values are rejected at runtime and fall back to `3`, `vertical` and `medium`. The reflected attribute keeps whatever the consumer wrote.

## Events

The native `input` event bubbles and crosses the Shadow DOM boundary; its `target` is retargeted to the `<au-textarea>` host. The native `change` event is not composed, so `au-textarea` forwards one equivalent bubbling, composed `change` event from the host when the inner control commits a value. Both events have the host as their target. Read the current value from the host's `value` property.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the internal native textarea.

## Slots

None. Prefix and suffix adornments are a non-goal.

## Form behavior

`au-textarea` is a form-associated custom element. Its `name` and `value` participate in `FormData` (newlines are preserved); `required`, `minlength` and `maxlength` participate in constraint validation. It supports form reset (back to `default-value`) and browser form-state restoration. `disabled` and a disabled ancestor `fieldset` exclude the component from submission; `readonly` keeps its value submitted but bars constraint validation. Pressing Enter inserts a newline and never submits the form.

When `invalid` or `error` puts the field in the custom invalid state, the message reported through constraint validation is chosen in this order: the trimmed `error`, then the browser-localized native message, then the trimmed `invalid-message`, then `Please check this field.`. `invalid-message` is **not rendered**; visible text is the job of `error`.

Use the `form` attribute on the host to associate it with an external form. Do not add `name` to a nested native control; the form value belongs to the host through `ElementInternals`.

## CSS custom properties

Each falls back to the global semantic tokens (`--aurora-color-surface`, `-border`, `-primary`, `-focus`, `-danger`, `-text`, `-text-muted`, `-surface-muted`) and then to a literal.

`--aurora-textarea-background`, `--aurora-textarea-border`, `--aurora-textarea-border-hover`, `--aurora-textarea-border-focus`, `--aurora-textarea-border-invalid`, `--aurora-textarea-radius`, `--aurora-textarea-color`, `--aurora-textarea-placeholder-color`, `--aurora-textarea-font-family`, `--aurora-textarea-label-color`, `--aurora-textarea-hint-color`, `--aurora-textarea-error-color`, `--aurora-textarea-required-color`, `--aurora-textarea-disabled-background`, `--aurora-textarea-disabled-opacity`, `--aurora-textarea-readonly-background`, `--aurora-textarea-focus-ring`, `--aurora-textarea-transition-duration`, `--aurora-textarea-min-height`.

All four themes (default, dark, glass, minimal) work through the global semantic tokens; no per-theme component tokens exist.

## CSS Shadow Parts

`label`, `control` (the native textarea), `hint` and `error`.

## Accessibility

- The visible label is a native `<label>` associated with the native textarea in the same shadow tree. Without a visible label, provide `aria-label`.
- Hint and error text are connected through an internal `aria-describedby`. ID-based ARIA references cannot cross Shadow DOM, so external `aria-labelledby` / `aria-describedby` are intentionally not exposed.
- Required, disabled and readonly use native semantics. Invalid state is exposed with `aria-invalid` and `ElementInternals` validity.
- Keyboard: Tab focuses the textarea; Enter inserts a newline.
- Focus ring, `prefers-reduced-motion: reduce` (all transitions `0ms`) and `forced-colors: active` (system colors; the invalid state uses `Mark` and a thicker border so it is not conveyed by color alone) are supported.

## Non-goals

Auto-grow, a character counter, `cols`, `wrap`, `dirname`, and prefix/suffix adornments.
