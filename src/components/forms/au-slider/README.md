# au-slider

A themeable, form-associated single-value range control backed by a native `<input type="range">` inside Shadow DOM, with the Aurora label, hint and error shell, an optional visible value readout, optional decorative marks and a vertical orientation. The native input gives the `slider` role, the arrow, Page Up, Page Down, Home and End keys, and `min`, `max` and `step`; `au-slider` adds a track fill that works across engines, localized value text and form-control parity (reset, restore, custom invalid). The spec is `docs/specs/phase5-step7-form-action.md`, section 2.

## Usage

```html
<au-slider
  name="volume"
  label="Volume"
  min="0"
  max="100"
  step="5"
  value="30"
  show-value
  hint="Applies to every track."
></au-slider>
```

```ts
import '@re-code/aurora/forms/au-slider';

const slider = document.querySelector('au-slider');
slider.formatter = (value) => `${value} %`;
slider.marks = [0, 50, { value: 100, label: 'Max' }];
```

## Properties

| Property          | Type                        | Default           | Description                                                                                                            |
| ----------------- | --------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `name`            | `string`                    | -                 | Form field name (reflected).                                                                                           |
| `form`            | `string`                    | -                 | ID of an externally associated form (reflected).                                                                       |
| `label`           | `string`                    | -                 | Visible label, a native `<label for>` in the same shadow tree.                                                         |
| `value`           | `number`                    | sanitized default | Mutable, not reflected. Sanitized like a native range (below). The attribute is parsed as a number.                    |
| `default-value`   | `number`                    | -                 | Reset target. Without it the reset target is the initial `value`, else the sanitized default.                          |
| `min`, `max`      | `number`                    | `0`, `100`        | Bounds. A non-finite value falls back to the default. `max < min` makes the value `min`.                               |
| `step`            | `number \| 'any'`           | `1`               | A positive step. `<= 0` or invalid means `1`. `'any'` means no snapping.                                               |
| `orientation`     | `horizontal \| vertical`    | `horizontal`      | Reflected. An invalid value renders `horizontal`. In `vertical` the minimum is at the bottom.                          |
| `show-value`      | `boolean`                   | `false`           | Reflected. Renders the visual readout `[part=value]` (`aria-hidden`, never a live region).                             |
| `formatter`       | `(value: number) => string` | -                 | **JS only.** Formats the readout and the input's `aria-valuetext`.                                                     |
| `marks`           | `SliderMark[]`              | `[]`              | **JS only.** Decorative marks: `number` or `{ value, label? }`. Values outside `[min, max]` or not finite are dropped. |
| `disabled`        | `boolean`                   | `false`           | Reflected. Disables the slider and excludes it from submission.                                                        |
| `invalid`         | `boolean`                   | `false`           | Reflected. Forces the invalid visual and validation state (a custom invalid: a range has no native failure).           |
| `hint`            | `string`                    | -                 | Supporting text referenced by `aria-describedby`.                                                                      |
| `error`           | `string`                    | -                 | Error text, referenced by `aria-describedby`, announced politely.                                                      |
| `invalid-message` | `string`                    | -                 | Fallback validation message for the invalid state. Not rendered.                                                       |
| `aria-label`      | `string`                    | -                 | Accessible name, used only when there is no `label`.                                                                   |

**Value sanitizing (SL-D2).** The component does not read the native input back as its source of truth (happy-dom does not sanitize a range). The default is `min + (max - min) / 2`; a value is clamped to `[min, max]` and snapped to the nearest step counted from `min`, with ties going up; the result never lands above `max` (`{ value: 10, max: 10, step: 3 }` is `9`). Changing `min`, `max` or `step` re-sanitizes `value` and dispatches nothing. The form value is `String(value)`.

## Events

The native `input` event is composed, so it reaches the host and its `target` is the `<au-slider>`; the component does not re-dispatch it. The native `change` is not composed, so `au-slider` forwards **one** composed, bubbling `change` from the host. The host `value` is updated **before** either event reaches a listener. Both fire on user changes only: setting `value` from code, form reset and state restore dispatch nothing. See `docs/EVENTS.md`.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the native range input.

## Value text and readout

- Without `formatter`, the readout is `Intl.NumberFormat` of the value in the closest `lang`, with as many fraction digits as the step has decimals, and the input has no `aria-valuetext` (the browser announces the number).
- With `formatter`, its trimmed result is the readout and the input's `aria-valuetext`. An empty result removes `aria-valuetext`. A formatter that throws logs one warning per document (`au-slider:formatter`) and the default text is used.
- The readout is `aria-hidden` and visual only, so an arrow key press does not announce twice. It is not a live region.

## Marks

Marks are decorative: `div[part=marks][aria-hidden=true]` holds one `[part=mark]` tick per valid mark, and a `[part=mark-label]` when the mark has a label, positioned by percentage along the track (the inline axis, or the block axis from the bottom when vertical; RTL-aware). There is no `datalist` and values do not snap to marks. **To restrict the values, use `step`.**

## Vertical orientation

`orientation="vertical"` sets `writing-mode: vertical-lr; direction: rtl` on the input, so the minimum is at the bottom. The track length is the input's `inline-size`, set by `--aurora-slider-vertical-size` (default `10rem`). In Chromium the native input reports `orientation: vertical`, ArrowUp increases the value and a click near the bottom gives `min` (measured, spec SL-D8a), so the component adds no `aria-orientation` and handles no key.

## Form behavior

`au-slider` is a form-associated custom element. `name` and `String(value)` participate in `FormData`. `disabled` and a disabled ancestor `fieldset` exclude it from submission. There is no `required` (a range always has a value) and no `readonly` (the platform does not support it on a range). Reset restores `default-value`, else the initial value; state restore (history navigation) restores the user's value. `invalid` or `error` is a custom invalid: the message is the trimmed `error`, then the trimmed `invalid-message`, then `Please check this field.`.

## Keyboard

Native, and no key is handled by the component: arrows move by `step`, Page Up and Page Down by a larger, engine-defined amount, Home and End go to `min` and `max`. A horizontal range runs right to left under `dir="rtl"`.

## CSS custom properties

Each falls back to the global semantic tokens and then to a literal.

`--aurora-slider-track-size`, `-track-background`, `-fill-background`, `-thumb-size` (at least 24px), `-thumb-background`, `-thumb-border`, `-radius`, `-vertical-size`, `-mark-color`, `-label-color`, `-value-color`, `-hint-color`, `-error-color`, `-focus-ring-color`, `-disabled-opacity`, `-transition-duration`.

The component writes the private `--_aurora-slider-fill` (a percentage) on the input for the track gradient. It is not public.

## CSS Shadow Parts

`label`, `value`, `control` (the native input), `marks`, `mark`, `mark-label`, `hint` and `error`.

## Constants

`SLIDER_ORIENTATION` and its guard `isSliderOrientation` are published at `@re-code/aurora/forms/au-slider/constants`. The types `SliderMark` and `SliderFormatter` are exported from the entrypoint.

## Accessibility

- The native role is `slider`, named by the label (or `aria-label` when there is no `label`) and described by the hint and error IDs. `aria-invalid="true"` marks the invalid state.
- Contrast: the fill against the track and the thumb border against the canvas reach 3:1 in the six themes. The thumb is at least 24 by 24 CSS px.
- Forced colors: the track is `ButtonText`, the fill `Highlight`, the thumb `ButtonText` on `ButtonFace`, disabled `GrayText`, invalid `Mark` with a thicker border and focus `Highlight`.
- Under `prefers-reduced-motion: reduce` every transition is `0s`. In RTL the marks use logical insets.

## Non-goals

A dual-thumb range (deferred; it needs two inputs and a group), snapping to marks, tooltips on the thumb, `readonly`, `required`, a `datalist`, an editable number field next to the slider (compose `au-number-input`), and vertical mark labels on both sides.
