# au-segmented-control

A compact row of mutually exclusive options (single mode) or independent toggles (`multiple`), with one tab stop and arrow-key navigation. The group owns the value, the keyboard behavior, the form value and the validity. Its items are [`au-segmented-option`](../au-segmented-option/README.md) elements placed in the light DOM. It follows the "Grouped components" convention in `docs/COMPONENT_CONVENTIONS.md` and reuses `src/shared/form-control/` and `src/shared/roving-focus/`. The spec is `docs/specs/phase5-step7-form-action.md`, section 1.

In single mode the contract is the one of [`au-radio-group`](../au-radio-group/README.md), so the two can be learned together. What differs is the presentation (one connected control with equal segments), the horizontal default, icon-only segments and the `multiple` mode with toggle semantics.

## Usage

```html
<au-segmented-control label="View" name="view" value="grid">
  <au-segmented-option value="list" label="List"></au-segmented-option>
  <au-segmented-option value="grid" label="Grid"></au-segmented-option>
  <au-segmented-option value="board" label="Board"></au-segmented-option>
</au-segmented-control>

<au-segmented-control label="Tags" name="tags" multiple>
  <au-segmented-option value="a" selected>Alpha</au-segmented-option>
  <au-segmented-option value="b">Beta</au-segmented-option>
  <au-segmented-option value="c" selected>Gamma</au-segmented-option>
</au-segmented-control>
```

Register both components through their granular package entrypoints. **The group does not register `au-segmented-option`; consumers import both:**

```ts
import '@re-code/aurora/forms/au-segmented-control';
import '@re-code/aurora/forms/au-segmented-option';
```

Items must be direct children of the group (or forwarded through a slot). Layout wrappers between the group and its options are not supported, and neither is any other content in the default slot. `au-chip` is not a supported item (see "Chip row or segmented control").

## Properties

| Property          | Type                       | Default      | Description                                                                                                                                  |
| ----------------- | -------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `multiple`        | `boolean`                  | `false`      | Reflected. Switches to toggle semantics (SG-D1). Read on every change; switching it re-syncs the items.                                      |
| `value`           | `string \| undefined`      | -            | Single mode only. Mutable, not reflected. The value of the selected option. Unset means no selection.                                        |
| `values`          | `string[]`                 | `[]`         | Multiple mode only. Mutable JS property, no attribute. A new array on every user change; never mutate it in place.                           |
| `name`            | `string`                   | -            | Form field name (reflected).                                                                                                                 |
| `form`            | `string`                   | -            | ID of an externally associated form (reflected).                                                                                             |
| `label`           | `string`                   | -            | Visible group label, referenced by the group through `aria-labelledby`.                                                                      |
| `orientation`     | `horizontal \| vertical`   | `horizontal` | Reflected. Sets the layout. In multiple mode it also chooses the arrow keys. There is no `aria-orientation`. An invalid value is horizontal. |
| `size`            | `small \| medium \| large` | `medium`     | Reflected. Density. An invalid value renders `medium`.                                                                                       |
| `required`        | `boolean`                  | `false`      | Reflected. Single mode only. In multiple mode it is ignored and one warning is logged per document.                                          |
| `disabled`        | `boolean`                  | `false`      | Reflected. Disables every option and excludes the group from submission.                                                                     |
| `invalid`         | `boolean`                  | `false`      | Reflected. Forces the invalid visual and validation state, in both modes.                                                                    |
| `hint`            | `string`                   | -            | Supporting text referenced by `aria-describedby`.                                                                                            |
| `error`           | `string`                   | -            | Error text, referenced by `aria-describedby`, announced politely (`aria-live="polite"`).                                                     |
| `invalid-message` | `string`                   | -            | Fallback validation message for the invalid state. Not rendered.                                                                             |
| `aria-label`      | `string`                   | -            | Accessible name, used only when there is no `label`.                                                                                         |

In single mode `values` reads `[]`, and in multiple mode `value` reads `undefined`. A write to the other mode's property is ignored. Switching `multiple` at runtime converts the state (single to multiple: `values = value ? [value] : []`; multiple to single: `value = values[0]`) and dispatches nothing.

## Slots

The default slot takes `au-segmented-option` items only.

## Events

`input` and `change` are dispatched **from the group host**, bubbling and composed, and **only when the user changes the selection** (arrow keys in single mode, Space or Enter in multiple mode, or a click). `input` fires first, then `change`. Read `value` or `values` from the host. The group has no native control, so it dispatches both itself.

Programmatic changes (`group.value = …`, `group.values = …`, `option.selected = …`), switching `multiple`, form reset and state restore dispatch nothing. Clicking the already-selected option in single mode dispatches nothing. See `docs/EVENTS.md`.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the tab-stop option. It does nothing when no option is focusable.

## Selection model

- **Single mode.** The group `value` is the single source of truth. The group writes every option's `selected` as `option.value === group.value`; with duplicate values only the first option in DOM order is selected. Initial value: the group `value` if set, otherwise the value of the first option with a `selected` attribute, otherwise none.
- **Multiple mode.** `values` is the source of truth. Its initial value is the `values` property when it is set before the first discovery, otherwise the `value` of every option with a `selected` attribute, in DOM order. With duplicate values the first option wins.
- Setting `option.selected = true` on an enabled option selects it through the group (single mode: sets `value`; multiple mode: adds it to `values`). Setting `selected = false` clears it. Neither dispatches an event.
- `disabled` on an option is owned by the consumer; the group never writes it.

## Ownership of option attributes

Each attribute on an `au-segmented-option` host has exactly one writer.

| Written by | On the option host                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Option     | `role`, `aria-checked` (single) or `aria-pressed` (multiple), and its reflected props `value`, `disabled`, `selected`               |
| Parent     | `tabindex`, `aria-disabled`, the `selected` prop value, and the **`mode` prop** (`radio` in single mode, `toggle` in multiple mode) |

**`mode` is parent-owned.** Consumers do not set it. The option renders its `role` and state attribute from `mode` and `selected`, so the group never writes either.

## Form behavior

The element is always form-associated.

- **Single mode:** `FormData` contains `name=value` for the first **enabled** option whose value equals `value`. No selection, a value that matches no option or only a disabled option, a disabled group and a group in a disabled `fieldset` contribute nothing.
- **Multiple mode:** when `name` is a non-blank string, the form value is a `FormData` with one `name` entry per selected, enabled option, in DOM order, as same-named checkboxes submit. Read it with `FormData.getAll(name)`. With no `name`, or nothing selected, nothing is submitted. A change of `name` rebuilds the value.
- **Reset:** the group returns to the state it had when it first discovered its options (`value`, or `values` in multiple mode).
- **State restore:** single mode restores `value`. Multiple mode restores `values` from the saved `FormData` entries under `name`.
- **Validation:** `required` applies to single mode only: the group is invalid while the form value is empty. In multiple mode `required` is ignored (there is no native "at least one" constraint for a checkbox set either) and `au-segmented-control:required-multiple` is logged once per document. `invalid` and `error` apply in both modes. The reported message is the trimmed `error`, then the trimmed `invalid-message`, then `Please check this field.`. When `reportValidity()` runs, the browser focuses the tab-stop option.

## Keyboard

One tab stop.

- **Single mode** is the radio-group policy: **Tab** enters on the selected option, else the first enabled one. **Arrow keys** (all four, whatever the `orientation`) move to the next or previous enabled option, wrap at the ends and **select** it. **Space** selects the focused option when it is not selected. Home and End are not handled. In right-to-left layouts the horizontal arrows are swapped.
- **Multiple mode:** the arrows that match the `orientation` (Left and Right, or Up and Down) move **focus only**, wrap, and Home and End go to the first and last enabled option. **Space** and **Enter** toggle the focused option. The tab stop is the first enabled option at first, then the last option that had focus; when that option is skipped or removed it is the first enabled one.
- Keys pressed with Alt, Ctrl or Meta are ignored. Disabled options are skipped and cannot be focused by Tab or by click.

## CSS custom properties

Each falls back to the global semantic tokens and then to a literal.

`--aurora-segmented-control-background`, `-border-color`, `-radius`, `-gap`, `-padding`, `-selected-background`, `-selected-color`, `-selected-border-color`, `-color`, `-hover-background`, `-label-color`, `-hint-color`, `-error-color`, `-focus-ring-color`, `-transition-duration`.

All four themes work through the global semantic tokens; no per-theme component tokens exist.

## CSS Shadow Parts

`base`, `label`, `group` (the element with `role="radiogroup"` or `role="group"`), `hint` and `error`.

## Constants

`SEGMENTED_CONTROL_ORIENTATION`, `SEGMENTED_CONTROL_SIZE` and `SEGMENTED_OPTION_MODE`, with the guards `isSegmentedControlOrientation`, `isSegmentedControlSize` and `isSegmentedOptionMode`, are published at `@re-code/aurora/forms/au-segmented-control/constants`.

## Accessibility

- Single mode renders `<div part="group" role="radiogroup">` around the slot and every option host is `role="radio"` with `aria-checked`. Multiple mode renders `role="group"` and every option host is `role="button"` with `aria-pressed` (and no `aria-checked`). `aria-required` is set on the radiogroup only (it is not allowed on `group`). `aria-labelledby` (visible label) or `aria-label`, `aria-describedby` (hint and error), `aria-invalid` and `aria-disabled` are on the same element.
- The selected segment is shown by a raised surface, a 2px inset border and a heavier font weight, not by color alone. Under `forced-colors: active` the group border is `ButtonText`, a segment is `ButtonText` on `ButtonFace`, a selected one is `SelectedItem` / `SelectedItemText`, a disabled one is `GrayText` and the focus outline is `Highlight`.
- Every segment is at least 24 by 24 CSS px at `small` (WCAG 2.5.8). Under `prefers-reduced-motion: reduce` every transition is `0s`. In RTL the layout is logical.
- Position in set ("2 of 3") is computed by the browser in single mode.

## Chip row or segmented control

A set of **selection-only** chips that needs one tab stop, a group name or a form value **is** `au-segmented-control multiple`. `au-chip` is not a supported item: its inner native toggle button is its own tab stop and would fight the roving tabindex. A row of chips that mixes removable and static pills, or wraps freely as a list of independent filters, stays a list of `au-chip`. See the [`au-chip` README](../../data-display/au-chip/README.md).

## Non-goals

A sliding animated indicator (Step 8), `au-chip` items, layout wrappers between the group and its options, per-option hints, `readonly`, a `required` for multiple mode, overflow scrolling of many segments, links as segments (use `au-tabs` or navigation), and a cancelable change.
