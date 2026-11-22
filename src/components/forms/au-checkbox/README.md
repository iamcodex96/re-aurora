# au-checkbox

A themeable, form-associated checkbox backed by a native `<input type="checkbox">` inside Shadow DOM. It supports a checked and a mixed (indeterminate) state and submits its value only when checked. It reuses the internal form-control helper in `src/shared/form-control/`.

## Usage

```html
<au-checkbox name="terms" value="yes" label="I accept the terms" required></au-checkbox>
<au-checkbox name="news"><strong>Send me</strong> the newsletter</au-checkbox>
```

Register the component through its granular package entrypoint:

```ts
import '@re-code/aurora/forms/au-checkbox';
```

## Properties

| Property          | Type      | Default | Description                                                                                           |
| ----------------- | --------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `checked`         | `boolean` | `false` | Mutable, reflected. Updated when the user toggles the control.                                        |
| `indeterminate`   | `boolean` | `false` | Mutable, reflected. A visual dash plus the native mixed state. Does not change `checked`.             |
| `value`           | `string`  | `'on'`  | Form value submitted when checked. An empty string is allowed and submitted as `''`.                  |
| `name`            | `string`  | -       | Form field name (reflected).                                                                          |
| `form`            | `string`  | -       | ID of an externally associated form (reflected).                                                      |
| `label`           | `string`  | -       | Label text, used when the default slot has no content.                                                |
| `required`        | `boolean` | `false` | Native required validation: an unchecked required checkbox is invalid (reflected).                    |
| `disabled`        | `boolean` | `false` | Disables the control and excludes it from submission (reflected).                                     |
| `invalid`         | `boolean` | `false` | Forces the invalid visual and validation state (reflected).                                           |
| `hint`            | `string`  | -       | Supporting text referenced by `aria-describedby`.                                                     |
| `error`           | `string`  | -       | Error text, referenced by `aria-describedby`, announced politely (`aria-live="polite"`).              |
| `invalid-message` | `string`  | -       | Fallback validation message for the custom invalid state. Not rendered; use `error` for visible text. |
| `aria-label`      | `string`  | -       | Accessible name, used only when there is neither a `label` nor slotted label content.                 |

## Slots

The default slot is rich label content. It takes precedence over the `label` property.

## Events

The native `click` and `input` events are composed, cross the Shadow DOM boundary and are retargeted to the `<au-checkbox>` host. The native `change` event is not composed, so `au-checkbox` forwards one equivalent bubbling, composed `change` event from the host when the user toggles the control. Read the state from the host's `checked` property.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the internal native checkbox.

## Form behavior

`au-checkbox` is a form-associated custom element.

- **Value:** `FormData` contains `name=value` only while the checkbox is checked and enabled. An unchecked, disabled or fieldset-disabled checkbox contributes nothing. With no `value` the submitted value is `on`; `value=""` submits `''`.
- **Reset:** the checkbox returns to the `checked` value it had when it first loaded. `indeterminate` is not touched, mirroring native reset. There is no `default-checked` property yet.
- **State restore:** browser form-state restoration (back/forward navigation, autofill) restores `checked`.
- **Validation:** `required` uses the native `valueMissing` constraint while unchecked. When `invalid` or `error` puts the checkbox in the custom invalid state, the reported message is the trimmed `error`, then the browser-localized native message, then the trimmed `invalid-message`, then `Please check this field.`. `invalid-message` is **not rendered**.
- **Indeterminate:** the `indeterminate` _property_ is set on the native input after each render, so assistive technology reports `mixed`. When the user toggles the control, the native behavior clears it and the host `indeterminate` becomes `false` (and the attribute is removed). It never changes `checked` by itself.

Use the `form` attribute on the host to associate it with an external form. Do not add `name` to a nested native control; the form value belongs to the host through `ElementInternals`.

## CSS custom properties

Each falls back to the global semantic tokens (`--aurora-color-surface`, `-border`, `-primary`, `-primary-contrast`, `-focus`, `-danger`, `-text`, `-text-muted`) and then to a literal.

`--aurora-checkbox-size`, `--aurora-checkbox-radius`, `--aurora-checkbox-border`, `--aurora-checkbox-border-hover`, `--aurora-checkbox-border-invalid`, `--aurora-checkbox-background`, `--aurora-checkbox-checked-background`, `--aurora-checkbox-checked-color`, `--aurora-checkbox-label-color`, `--aurora-checkbox-hint-color`, `--aurora-checkbox-error-color`, `--aurora-checkbox-disabled-opacity`, `--aurora-checkbox-focus-ring`, `--aurora-checkbox-gap`, `--aurora-checkbox-transition-duration`.

All four themes (default, dark, glass, minimal) work through the global semantic tokens; no per-theme component tokens exist.

## CSS Shadow Parts

`label` (the native label wrapping the control), `control` (the native checkbox), `indicator` (the visual box, `aria-hidden`), `text`, `hint` and `error`.

## Accessibility

- The native input stays the focusable, hit-testable element, so Space toggling, label clicks and the `checkbox` role with its mixed state come from the platform. The visual indicator is `aria-hidden`.
- Without a visible label or slotted content, provide `aria-label`.
- Hint and error text are connected through an internal `aria-describedby`; ID-based ARIA references cannot cross Shadow DOM, so external `aria-labelledby` / `aria-describedby` are intentionally not exposed.
- Keyboard: Tab focuses the checkbox, Space toggles it. The focus ring is drawn on the indicator.
- `prefers-reduced-motion: reduce` sets every transition duration to `0ms`. Under `forced-colors: active` the indicator uses system colors and checked, indeterminate and unchecked stay distinguishable through a check glyph, a dash and an empty box.

## Non-goals

`readonly` (native checkboxes ignore it), a tri-state cycling API, and group semantics (Step 2).
