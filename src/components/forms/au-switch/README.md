# au-switch

A themeable, form-associated switch backed by a native `<input type="checkbox" role="switch">` inside Shadow DOM. It shares the checkbox model: the value is submitted only while the switch is on, and it reuses the internal form-control helper in `src/shared/form-control/`. It is a form value, not an immediate action: toggling it does not submit anything.

## Usage

```html
<au-switch name="alerts" value="yes" label="Enable alerts"></au-switch>
<au-switch name="digest"><strong>Weekly</strong> digest</au-switch>
```

Register the component through its granular package entrypoint:

```ts
import '@re-code/aurora/forms/au-switch';
```

## Properties

| Property          | Type      | Default | Description                                                                                           |
| ----------------- | --------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `checked`         | `boolean` | `false` | Mutable, reflected. Whether the switch is on. Updated when the user toggles the control.              |
| `value`           | `string`  | `'on'`  | Form value submitted while on. An empty string is allowed and submitted as `''`.                      |
| `name`            | `string`  | -       | Form field name (reflected).                                                                          |
| `form`            | `string`  | -       | ID of an externally associated form (reflected).                                                      |
| `label`           | `string`  | -       | Label text, used when the default slot has no content.                                                |
| `required`        | `boolean` | `false` | Native required validation: an off required switch is invalid (reflected).                            |
| `disabled`        | `boolean` | `false` | Disables the control and excludes it from submission (reflected).                                     |
| `invalid`         | `boolean` | `false` | Forces the invalid visual and validation state (reflected).                                           |
| `hint`            | `string`  | -       | Supporting text referenced by `aria-describedby`.                                                     |
| `error`           | `string`  | -       | Error text, referenced by `aria-describedby`, announced politely (`aria-live="polite"`).              |
| `invalid-message` | `string`  | -       | Fallback validation message for the custom invalid state. Not rendered; use `error` for visible text. |
| `aria-label`      | `string`  | -       | Accessible name, used only when there is neither a `label` nor slotted label content.                 |

There is no `indeterminate` property: an `indeterminate` attribute has no effect.

## Slots

The default slot is rich label content. It takes precedence over the `label` property.

## Events

The native `click` and `input` events are composed, cross the Shadow DOM boundary and are retargeted to the `<au-switch>` host. The native `change` event is not composed, so `au-switch` forwards one equivalent bubbling, composed `change` event from the host when the user toggles the control. Read the state from the host's `checked` property.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the internal native control.

## Form behavior

`au-switch` is a form-associated custom element with the same model as `au-checkbox`.

- **Value:** `FormData` contains `name=value` only while the switch is on and enabled. An off, disabled or fieldset-disabled switch contributes nothing. With no `value` the submitted value is `on`; `value=""` submits `''`.
- **Reset:** the switch returns to the `checked` value it had when it first loaded. There is no `default-checked` property yet.
- **State restore:** browser form-state restoration restores `checked`.
- **Validation:** `required` uses the native `valueMissing` constraint while off. When `invalid` or `error` puts the switch in the custom invalid state, the reported message is the trimmed `error`, then the browser-localized native message, then the trimmed `invalid-message`, then `Please check this field.`. `invalid-message` is **not rendered**.

Use the `form` attribute on the host to associate it with an external form. Do not add `name` to a nested native control; the form value belongs to the host through `ElementInternals`.

## CSS custom properties

Each falls back to the global semantic tokens (`--aurora-color-surface`, `-border`, `-primary`, `-primary-contrast`, `-focus`, `-danger`, `-text`, `-text-muted`) and then to a literal.

`--aurora-switch-width`, `--aurora-switch-height`, `--aurora-switch-track-background`, `--aurora-switch-track-checked-background`, `--aurora-switch-track-border`, `--aurora-switch-thumb-background`, `--aurora-switch-thumb-size`, `--aurora-switch-label-color`, `--aurora-switch-hint-color`, `--aurora-switch-error-color`, `--aurora-switch-disabled-opacity`, `--aurora-switch-focus-ring`, `--aurora-switch-gap`, `--aurora-switch-transition-duration`.

All four themes (default, dark, glass, minimal) work through the global semantic tokens; no per-theme component tokens exist.

## CSS Shadow Parts

`label` (the native label wrapping the control), `control` (the native switch), `track` and `thumb` (both `aria-hidden`), `text`, `hint` and `error`.

## Accessibility

- The native input is a checkbox with `role="switch"`, so the on/off state is exposed natively through its `checked` state. The component deliberately does **not** set `aria-checked`: ARIA in HTML says authors should not set it on a native checkbox, and doing so risks conflicting state and automated-accessibility findings.
- The native input stays the focusable, hit-testable element, so Space toggling and label clicks come from the platform. Track and thumb are `aria-hidden`.
- Without a visible label or slotted content, provide `aria-label`.
- Hint and error text are connected through an internal `aria-describedby`; ID-based ARIA references cannot cross Shadow DOM, so external `aria-labelledby` / `aria-describedby` are intentionally not exposed.
- Keyboard: Tab focuses the switch, Space toggles it. The focus ring is drawn on the track.
- The thumb moves to the inline-end when on, using logical properties, so it mirrors in right-to-left layouts.
- `prefers-reduced-motion: reduce` sets every transition duration to `0ms`. Under `forced-colors: active` the track uses system colors, and on versus off stays distinguishable through the thumb position, not color alone.

## Non-goals

`indeterminate`, `readonly`, on/off text inside the track, and immediate-action semantics.
