# au-input

A themeable, form-associated text-entry component backed by a native `<input>` inside Shadow DOM.

**Need visible stepper buttons for a number?** `au-input type="number"` has only the browser's tiny, unnamed spin buttons (and none on most touch devices). Use `au-number-input` for a touch-sized, named, themeable stepper that also dispatches `input` and `change` when it steps.

## Usage

```html
<au-input
  name="email"
  type="email"
  label="Email address"
  placeholder="you@example.com"
  autocomplete="email"
  required
  hint="We'll only use this to contact you."
></au-input>
```

Register the component through its granular package entrypoint:

```ts
import '@re-code/aurora/forms/au-input';
```

## Properties

| Property                 | Type                       | Default         | Description                                                             |
| ------------------------ | -------------------------- | --------------- | ----------------------------------------------------------------------- |
| `type`                   | `InputType`                | `text`          | Native text-like input type.                                            |
| `size`                   | `small \| medium \| large` | `medium`        | Control density.                                                        |
| `name`                   | `string`                   | —               | Form field name.                                                        |
| `label`                  | `string`                   | —               | Visible, programmatically associated label.                             |
| `value`                  | `string`                   | `''`            | Mutable current value.                                                  |
| `defaultValue`           | `string`                   | —               | Attribute `default-value`. Initial value (no `value`) and reset target. |
| `placeholder`            | `string`                   | —               | Empty-value hint.                                                       |
| `required`               | `boolean`                  | `false`         | Enables native required validation.                                     |
| `disabled`               | `boolean`                  | `false`         | Disables and excludes the field from submission.                        |
| `readOnly`               | `boolean`                  | `false`         | Prevents editing while retaining submission.                            |
| `invalid`                | `boolean`                  | `false`         | Forces the invalid visual and validation state.                         |
| `invalid-message`        | `string`                   | -               | Fallback validation message for the custom invalid state. Not rendered. |
| `hint`                   | `string`                   | —               | Supporting text referenced by `aria-describedby`.                       |
| `error`                  | `string`                   | —               | Error text, referenced by `aria-describedby`.                           |
| `autocomplete`           | `string`                   | —               | Native autocomplete tokens.                                             |
| `autocapitalize`         | `string`                   | —               | Native autocapitalize hint.                                             |
| `inputMode`              | `InputMode`                | —               | Native virtual-keyboard hint.                                           |
| `spellcheck`             | `boolean`                  | browser default | Native spell-check setting; omitted unless explicitly supplied.         |
| `min`, `max`, `step`     | `number \| string`         | —               | Native numeric/date constraints.                                        |
| `minLength`, `maxLength` | `number`                   | —               | Native text-length constraints.                                         |
| `pattern`                | `string`                   | —               | Native regular-expression constraint.                                   |
| `form`                   | `string`                   | —               | ID of an externally associated form.                                    |
| `aria-label`             | `string`                   | —               | Accessible name when no visible label is supplied.                      |

Unsupported `type`, `size`, and `inputmode` values are rejected at runtime and safely fall back to `text`, `medium`, or no input mode respectively.

## Events

The native `input` event bubbles and crosses the Shadow DOM boundary; its `target` is retargeted to the `<au-input>` host. The browser's native `change` event bubbles only within the shadow tree, so `au-input` forwards one equivalent `change` event from the host when the inner input commits a value. Both public events are observable on `<au-input>` and have the host as their target. Read the current value from `event.currentTarget.value` / the host's `value` property.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the internal native input.

`au-input` also attaches its shadow root with `delegatesFocus: true`, so `input.focus()` and the `autofocus` attribute reach the inner input, and the host adds no tab stop. A disabled input takes no focus.

## Form behavior

`au-input` is a form-associated custom element. Its `name` and `value` participate in `FormData`; `required`, `min`, `max`, `step`, `minlength`, `maxlength`, and `pattern` participate in constraint validation. It supports form reset and browser form-state restoration. `disabled` and disabled fieldsets exclude the component from submission; `readonly` keeps its value submitted but bars constraint validation.

When `invalid` or `error` puts the field in the custom invalid state, the message reported through constraint validation (`validationMessage`, `reportValidity()`) is chosen in this order: the trimmed `error`, then the browser-localized native message, then the trimmed `invalid-message`, then `Please check this field.`. Blank values are skipped. `invalid-message` lets you localize that fallback per instance. It is **not rendered**: visible text remains the job of `error`. Native constraint failures without a custom invalid state keep the browser's localized message.

Use the `form` attribute on the host to associate it with an external form. Do not add `name` to a nested native input; the form value belongs to the custom-element host through `ElementInternals`.

## Slots

- `prefix`: content displayed before the input.
- `suffix`: content displayed after the input.

Slotted icons should normally be decorative (`<au-icon decorative>`); accessible names belong on interactive controls, not their decorative adornments.

## CSS custom properties

The component exposes these component-level override tokens (global semantic tokens remain the fallback):

- Surface and borders: `--aurora-input-background`, `--aurora-input-border`, `--aurora-input-border-hover`, `--aurora-input-border-focus`, `--aurora-input-border-invalid`, `--aurora-input-disabled-border`, `--aurora-input-radius`.
- Text and typography: `--aurora-input-color`, `--aurora-input-placeholder-color`, `--aurora-input-font-family`, `--aurora-input-label-color`, `--aurora-input-label-font-size`, `--aurora-input-label-font-weight`, `--aurora-input-small-font-size`, `--aurora-input-medium-font-size`, `--aurora-input-large-font-size`, `--aurora-input-description-font-size`.
- Supporting states: `--aurora-input-required-color`, `--aurora-input-hint-color`, `--aurora-input-error-color`, `--aurora-input-disabled-background`, `--aurora-input-disabled-opacity`, `--aurora-input-readonly-background`.
- Adornments and motion: `--aurora-input-adornment-gap`, `--aurora-input-adornment-color`, `--aurora-input-focus-ring`, `--aurora-input-invalid-focus-ring`, `--aurora-input-transition-duration`.

## CSS Shadow Parts

`label`, `control-wrap`, `control`, `prefix`, `suffix`, `hint`, and `error` are exposed as parts for scoped consumer styling.

## Accessibility

- Visible labels use a native `<label>` associated with the native input within the same shadow tree.
- Without a visible label, provide `aria-label`.
- Hint and error text are connected to the native input through an internal `aria-describedby` relationship.
- ID-based ARIA references cannot cross Shadow DOM boundaries, so external `aria-labelledby` / `aria-describedby` IDs are intentionally not exposed as component properties; use `label`, `aria-label`, `hint`, or `error` instead.
- Required and disabled state use native input semantics. Invalid state is exposed with `aria-invalid` and ElementInternals validity.
- Focus indication, reduced-motion preferences, and forced-colors mode are supported.
