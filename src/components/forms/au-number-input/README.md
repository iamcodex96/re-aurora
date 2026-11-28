# au-number-input

A themeable, form-associated number field with **visible, named stepper buttons**. It is a thin component on a native `<input type="number" inputmode="decimal">` inside Shadow DOM, in the same shell as `au-input`: the native input keeps the `spinbutton` role, typing, the arrow keys, `min`, `max`, `step`, and native validity with browser-localized messages. `au-number-input` adds what a native spin button lacks: touch-sized, themeable and named steppers, and the `input` and `change` events that native `stepUp()` and `stepDown()` never dispatch. The spec is `docs/specs/phase5-step7-form-action.md`, section 6.1.

**When to use it.** Use `au-number-input` for a quantity field or a playground parameter, where the user steps up and down by pointer or touch. Use `au-input type="number"` when the native spin buttons are enough or no stepper is wanted, and `au-slider` when the value is a position in a range.

## Usage

```html
<au-number-input
  name="qty"
  label="Quantity"
  min="0"
  max="10"
  step="1"
  value="2"
  hint="Up to ten per order."
></au-number-input>
```

```ts
import '@re-code/aurora/forms/au-number-input';
```

## Properties

| Property          | Type                       | Default    | Description                                                                                                          |
| ----------------- | -------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `name`            | `string`                   | -          | Form field name (reflected).                                                                                         |
| `form`            | `string`                   | -          | ID of an externally associated form (reflected).                                                                     |
| `label`           | `string`                   | -          | Visible label, a native `<label for>` in the same shadow tree.                                                       |
| `value`           | `string`                   | `''`       | The native number string, `''` when empty. Mutable, not reflected.                                                   |
| `default-value`   | `string`                   | -          | Initial value when `value` is not supplied. The form reset target.                                                   |
| `min`, `max`      | `number \| string`         | -          | Native limits. The decrement button is disabled at `min`, the increment button at `max`.                             |
| `step`            | `number \| string`         | -          | Native step. A non-positive or invalid step means `1` for the buttons, `'any'` means a step of `1` with no snapping. |
| `placeholder`     | `string`                   | -          | Empty-value hint.                                                                                                    |
| `required`        | `boolean`                  | `false`    | Reflected. Native required validation.                                                                               |
| `disabled`        | `boolean`                  | `false`    | Reflected. Disables the field and both steppers and excludes it from submission.                                     |
| `readonly`        | `boolean`                  | `false`    | Reflected. Prevents editing and stepping, keeps the value in submission, and bars constraint validation.             |
| `invalid`         | `boolean`                  | `false`    | Reflected. Forces the invalid visual and validation state (a custom invalid).                                        |
| `hint`            | `string`                   | -          | Supporting text referenced by `aria-describedby`.                                                                    |
| `error`           | `string`                   | -          | Error text, referenced by `aria-describedby`, announced politely.                                                    |
| `invalid-message` | `string`                   | -          | Fallback validation message for the custom invalid state. Not rendered.                                              |
| `size`            | `small \| medium \| large` | `medium`   | Reflected. Density. An unsupported value renders `medium`.                                                           |
| `decrement-label` | `string`                   | `Decrease` | Accessible name of the decrement button. A blank value uses the default. Localize it here.                           |
| `increment-label` | `string`                   | `Increase` | Accessible name of the increment button. A blank value uses the default.                                             |
| `aria-label`      | `string`                   | -          | Accessible name, used only when there is no `label`.                                                                 |

## Events

As in `au-input` (NI-D5). The native `input` event from typing and from the arrow keys is composed, so it reaches the host with the host as `target`; the component does not re-dispatch it. The native `change` is not composed, so `au-number-input` forwards **one** composed, bubbling `change` from the host. A **stepper click** writes the result and dispatches one host `input` and then one host `change` (`dispatchHostInput`, `dispatchHostChange`), with `value` already updated. Setting `value` from code, changing `min`, `max` or `step`, form reset and state restore dispatch nothing. A click that would not change the value (a disabled button) dispatches nothing. See `docs/EVENTS.md`.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the native input.

## The steppers

- `button[part=decrement]` and `button[part=increment]`, `type="button"`, **`tabindex="-1"`**: the arrow keys already step from the input (APG spinbutton), so the buttons are reached by pointer, touch and screen-reader browse mode and are not extra Tab stops. Each holds a decorative `au-icon` (`minus`, `plus`) and is named by `decrement-label` and `increment-label`.
- A `pointerdown` on a button is canceled so focus stays where it is, and a click focuses the input when it was not focused.
- The hit area is at least 24 by 24 CSS px (the stepper is as tall as the field and 2rem, 2.5rem or 3rem wide for `small`, `medium` and `large`; `--aurora-number-input-stepper-size` overrides it).
- Stepping follows the native `stepUp()` rules (the pure `stepNumber` helper, because happy-dom has no `stepUp`): an empty or invalid value steps from `0`, and a `min` above `0` pulls it to `min`; a value off the step grid (counted from `min`, else `0`) snaps to the grid in the step direction; the result is clamped to `[min, max]` and rounded to the decimals of its inputs, so `0.1 + 0.2` never shows `0.30000000000000004`.
- Both buttons are natively `disabled` when the control is `disabled` or `readonly`. The decrement button is also disabled when the numeric value is at or below `min`, and the increment button when it is at or above `max`.
- In RTL the decrement button sits at the inline start and the increment button at the inline end.

## Form behavior

`au-number-input` is a form-associated custom element. `name` and `value` participate in `FormData`. `required`, `min`, `max` and `step` use native constraint validation on the inner input (`valueMissing`, `badInput`, `rangeUnderflow`, `rangeOverflow`, `stepMismatch`) with the browser's localized messages. `disabled` and a disabled ancestor `fieldset` exclude it from submission and disable the steppers. `readonly` keeps the value submitted and bars validation. Reset restores the initial value (`default-value` when no `value` was given); state restore (history navigation) restores the user's value. `invalid` or `error` is a custom invalid, with the message order `error`, then the browser message, then `invalid-message`, then `Please check this field.`.

## CSS custom properties

The `au-input` set under the `--aurora-number-input-` prefix, each falling back to the global semantic tokens and then to a literal: `-background`, `-border`, `-border-hover`, `-border-focus`, `-border-invalid`, `-color`, `-placeholder-color`, `-radius`, `-font-family`, `-label-color`, `-label-font-size`, `-label-font-weight`, `-small-font-size`, `-medium-font-size`, `-large-font-size`, `-description-font-size`, `-required-color`, `-hint-color`, `-error-color`, `-disabled-background`, `-disabled-border`, `-disabled-opacity`, `-readonly-background`, `-invalid-focus-ring`, `-transition-duration`, plus `-stepper-background`, `-stepper-hover-background`, `-stepper-color` and `-stepper-size`.

## CSS Shadow Parts

`label`, `field` (the bordered row that holds the buttons and the input), `control` (the native input), `decrement`, `increment`, `hint` and `error`.

## Constants

`NUMBER_INPUT_SIZE`, its guard `isNumberInputSize`, and the default labels `NUMBER_INPUT_DECREMENT_LABEL` and `NUMBER_INPUT_INCREMENT_LABEL` are published at `@re-code/aurora/forms/au-number-input/constants`.

## Accessibility

- The native role is `spinbutton` with its value, minimum and maximum, named by the label (or `aria-label`), and described by the hint and error IDs. `aria-invalid="true"` marks the invalid state.
- The steppers are named buttons that are not Tab stops; a screen-reader user can also use the arrow keys on the input.
- Forced colors: the steppers are `ButtonText` on `ButtonFace` and `GrayText` when disabled; the field border is `FieldText`, invalid `Mark`, and focus `Highlight`.
- Under `prefers-reduced-motion: reduce` every transition is `0s`.

## Non-goals

Locale-formatted display (decimal comma, digit grouping), units inside the field (use the hint, or a suffix part later), press-and-hold auto-repeat, wheel stepping, and big-number precision.
