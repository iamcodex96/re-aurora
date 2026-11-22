# au-radio

One option of an [`au-radio-group`](../au-radio-group/README.md). It is **only supported inside a group**: the group owns the selection, the keyboard behavior, `tabindex`, `aria-disabled` and the form value. The radio renders no native `<input type="radio">`, because every shadow root is its own tree scope and native radio grouping, arrow keys and "1 of N" do not work across items.

## Usage

```html
<au-radio-group name="plan" label="Plan">
  <au-radio value="a" label="Basic"></au-radio>
  <au-radio value="b"><strong>Pro</strong> (recommended)</au-radio>
  <au-radio value="c" label="Legacy" disabled></au-radio>
</au-radio-group>
```

Both components must be imported; see the [`au-radio-group` README](../au-radio-group/README.md).

```ts
import '@re-code/aurora/forms/au-radio-group';
import '@re-code/aurora/forms/au-radio';
```

## Properties

| Property   | Type      | Default | Description                                                                                                    |
| ---------- | --------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `value`    | `string`  | `'on'`  | The value the group takes when this radio is selected (reflected).                                             |
| `label`    | `string`  | -       | Label text, used when the default slot has no content.                                                         |
| `disabled` | `boolean` | `false` | Excludes the radio from selection and navigation (reflected). The consumer owns it; the group never writes it. |
| `checked`  | `boolean` | `false` | Mutable, reflected. Written by the group. Setting it yourself selects (or clears) through the group.           |

## Slots

The default slot is rich label content. It takes precedence over the `label` property.

## Events

None are public. The radio dispatches the internal `au-item-update` event (bubbling, not composed) when `value`, `disabled` or `checked` changes, so its group can re-sync. Do not depend on it. Selection events (`input`, `change`) come from the group.

## Host semantics

- `role="radio"` and `aria-checked="true|false"` are rendered by the radio from `checked`.
- The radio never renders `tabindex` or `aria-disabled`. The group writes them: `aria-disabled="true"` when the radio or the whole group is disabled, `tabindex="0"` on the single tab stop, `tabindex="-1"` on the other enabled radios, and no `tabindex` on disabled ones.

## CSS custom properties

Each falls back to the global semantic tokens (`--aurora-color-surface`, `-border`, `-primary`, `-primary-contrast`, `-focus`, `-danger`, `-text`) and then to a literal.

`--aurora-radio-size`, `--aurora-radio-gap`, `--aurora-radio-border`, `--aurora-radio-border-hover`, `--aurora-radio-border-invalid`, `--aurora-radio-background`, `--aurora-radio-checked-background`, `--aurora-radio-checked-color`, `--aurora-radio-label-color`, `--aurora-radio-disabled-opacity`, `--aurora-radio-focus-ring`, `--aurora-radio-transition-duration`.

All four themes (default, dark, glass, minimal) work through the global semantic tokens.

## CSS Shadow Parts

`indicator` (the circle, `aria-hidden`) and `text` (the label content).

## Accessibility

- The indicator is `aria-hidden`; the accessible name comes from the label content.
- The focus ring is drawn on the indicator when the radio host is focused by keyboard.
- The checked state is a filled inner dot, so it is not shown by color alone. Under `forced-colors: active` it uses `Highlight` / `HighlightText`, and disabled radios use `GrayText`.

## Non-goals

Use outside an `au-radio-group`, and a per-radio hint.
