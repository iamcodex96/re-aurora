# au-select

A themeable, form-associated select component backed by a native `<select>` inside Shadow DOM. It wraps the platform control first: the picker, keyboard behavior and option semantics are the browser's. A filterable list with a popup listbox is `au-combobox`; `au-select` stays the choice for short, unfiltered lists.

## Usage

```html
<au-select name="country" label="Country" hint="Where do you live?" required>
  <option value="">Choose…</option>
  <option value="de" selected>Germany</option>
  <option value="fr" disabled>France</option>
  <optgroup label="Other">
    <option>Italy</option>
  </optgroup>
</au-select>
```

Register the component through its granular package entrypoint:

```ts
import '@re-code/aurora/forms/au-select';
```

## Options are data, not a slot

Declare options as light-DOM `<option>` and `<optgroup>` children, exactly as for a native select. `au-select` reads them and renders them inside its own native `<select>`; the host renders **no `<slot>`**. Options slotted into a shadow `<select>` would not render, so reading them is what makes one declarative mechanism work in plain HTML and in every framework.

- Only direct `<option>` and `<optgroup>` children (and the `<option>` children of each `<optgroup>`) are read. Other children are ignored.
- An option's `value` is its `value` attribute, otherwise its text with whitespace stripped and collapsed. Its visible label is the `label` attribute, otherwise its text. `disabled` and `selected` work as natively; `<optgroup label disabled>` works as natively.
- The options are read again when children are added, removed or edited, and when an option's `value`, `label`, `disabled` or `selected` attribute changes. Property writes to the host (for example `value`) do not cause a re-read.
- The original light-DOM options stay in the DOM but are not rendered and are not exposed a second time to assistive technology.

## Properties

| Property          | Type                       | Default  | Description                                                                         |
| ----------------- | -------------------------- | -------- | ----------------------------------------------------------------------------------- |
| `name`            | `string`                   | —        | Form field name. Reflected.                                                         |
| `form`            | `string`                   | —        | ID of an externally associated form. Reflected.                                     |
| `label`           | `string`                   | —        | Visible label, a native `<label for>` in the same Shadow DOM.                       |
| `value`           | `string`                   | `''`     | Mutable current value. Normalized to the native value (see below). Not reflected.   |
| `size`            | `small \| medium \| large` | `medium` | Control density (**not** the native `size` attribute). Reflected.                   |
| `required`        | `boolean`                  | `false`  | Enables native required validation. Reflected.                                      |
| `disabled`        | `boolean`                  | `false`  | Disables the control and excludes it from submission. Reflected.                    |
| `invalid`         | `boolean`                  | `false`  | Forces the invalid visual and validation state. Reflected.                          |
| `invalid-message` | `string`                   | —        | Fallback validation message for the custom invalid state. Not rendered.             |
| `hint`            | `string`                   | —        | Supporting text referenced by `aria-describedby`.                                   |
| `error`           | `string`                   | —        | Error text, referenced by `aria-describedby`; puts the control in the invalid state |
| `autocomplete`    | `string`                   | —        | Native autocomplete tokens, forwarded to the select.                                |
| `aria-label`      | `string`                   | —        | Accessible name when no visible `label` is supplied (omitted when `label` is set).  |

An unsupported `size` falls back to `medium`.

### Value

- **Initial value:** the host `value` attribute or a non-empty `value` property, otherwise the first option with `selected`, otherwise the first non-disabled option, otherwise `''`.
- **Normalization:** `value` is kept when any option (disabled or not) has that value. Otherwise it becomes `''` and nothing is selected, as with native `select.value = 'x'`. While there are no options yet, `value` is left alone.
- **Reset target:** the initial value, captured the first time the option list is non-empty. When a `value` attribute and a `selected` option disagree, reset goes to the `value` attribute (native reset would use `selected`). There is no `default-value` property.
- **Submitted value:** the selected option's value. When no option is selected (`value` is `''` and no option has an empty value) nothing is submitted, as natively.

### Placeholder

There is no `placeholder` property. Write the placeholder as the first option: `<option value="">Choose…</option>`. With `required`, selecting that option fails native validation, as in a native select. The placeholder option is the first option with `value=""` and not inside an `<optgroup>`.

## Events

- The native `input` event bubbles and crosses the Shadow DOM boundary; its `target` is retargeted to the `<au-select>` host.
- The native `change` event is not composed, so `au-select` forwards one equivalent bubbling, composed `change` event from the host when the user commits a choice.
- Programmatic `value` changes, form reset and state restore dispatch nothing.

Read the current value from the host's `value` property (`event.currentTarget.value`).

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the internal native select.

## Form behavior

`au-select` is a form-associated custom element. Its `name` and `value` participate in `FormData`; `required` participates in constraint validation (native `valueMissing` on the placeholder option). It supports form reset and browser form-state restoration. `disabled` and disabled fieldsets exclude the component from submission. Use the `form` attribute on the host to associate it with an external form. Do not add `name` to the inner select; the form value belongs to the host through `ElementInternals`.

When `invalid` or `error` puts the control in the custom invalid state, the message reported through constraint validation is chosen in this order: the trimmed `error`, then the browser-localized native message, then the trimmed `invalid-message`, then `Please check this field.`.

## Slots

None. Options are declared as light-DOM `<option>` / `<optgroup>` children, which are data and not slotted content.

## CSS custom properties

Component-level override tokens (global semantic tokens remain the fallback):

`--aurora-select-background`, `--aurora-select-border`, `--aurora-select-border-hover`, `--aurora-select-border-focus`, `--aurora-select-border-invalid`, `--aurora-select-radius`, `--aurora-select-color`, `--aurora-select-font-family`, `--aurora-select-label-color`, `--aurora-select-hint-color`, `--aurora-select-error-color`, `--aurora-select-required-color`, `--aurora-select-chevron-color`, `--aurora-select-disabled-background`, `--aurora-select-disabled-opacity`, `--aurora-select-focus-ring`, `--aurora-select-transition-duration`.

## CSS Shadow Parts

`label`, `control`, `chevron`, `hint` and `error`.

## Accessibility

- A visible `label` is a native `<label for>` associated with the native select in the same shadow tree. Without a visible label, provide `aria-label`.
- Hint and error text are connected to the select through an internal `aria-describedby`. The `*` required marker is `aria-hidden`; `required` is exposed natively.
- Invalid state is exposed with `aria-invalid` and `ElementInternals` validity. The error text is a polite live region.
- The chevron is decorative (`aria-hidden`). It is positioned with logical properties, so it sits at the inline-end edge (the left edge in right-to-left layouts).
- Keyboard behavior inside the picker is the browser's.
- Focus indication, reduced-motion preferences and forced-colors mode are supported (border `FieldText`, invalid `Mark` with a thicker border, chevron `ButtonText`).

## Non-goals

- `multiple`.
- The native `size` attribute (visible rows). `size` here is Aurora density.
- An `options` JavaScript property.
- A `placeholder` property.
- Customizable select (`appearance: base-select`) and a custom combobox (deferred).
- Rich option content, which a native `<option>` cannot represent.
