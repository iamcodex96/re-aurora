# au-radio-group

A themeable, form-associated radio group. The group owns the value, the keyboard behavior, the form value and the validity. Its items are [`au-radio`](../au-radio/README.md) elements placed in the light DOM. It follows the "Grouped components" convention in `docs/COMPONENT_CONVENTIONS.md` and reuses the internal helpers in `src/shared/form-control/` and `src/shared/roving-focus/`.

## Usage

```html
<au-radio-group name="plan" label="Plan" value="b" required>
  <au-radio value="a" label="Basic"></au-radio>
  <au-radio value="b" label="Pro"></au-radio>
  <au-radio value="c"><strong>Team</strong> (up to 10 seats)</au-radio>
</au-radio-group>
```

Register both components through their granular package entrypoints. **The group does not register `au-radio`; consumers import both:**

```ts
import '@re-code/aurora/forms/au-radio-group';
import '@re-code/aurora/forms/au-radio';
```

Items must be direct children of the group (or forwarded through a slot). Layout wrappers between the group and its radios are not supported, and neither is any other content in the default slot.

## Properties

| Property          | Type                     | Default    | Description                                                                                                                           |
| ----------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `value`           | `string \| undefined`    | -          | Mutable, not reflected. The value of the selected radio. Unset means no selection.                                                    |
| `name`            | `string`                 | -          | Form field name (reflected).                                                                                                          |
| `form`            | `string`                 | -          | ID of an externally associated form (reflected).                                                                                      |
| `label`           | `string`                 | -          | Visible group label, referenced by the radiogroup through `aria-labelledby`.                                                          |
| `orientation`     | `vertical \| horizontal` | `vertical` | Reflected. **Layout only**: it does not change the arrow keys and adds no `aria-orientation`. Invalid values fall back to `vertical`. |
| `required`        | `boolean`                | `false`    | A required group with no selected, enabled radio is invalid (reflected).                                                              |
| `disabled`        | `boolean`                | `false`    | Disables every radio and excludes the group from submission (reflected).                                                              |
| `invalid`         | `boolean`                | `false`    | Forces the invalid visual and validation state (reflected).                                                                           |
| `hint`            | `string`                 | -          | Supporting text referenced by `aria-describedby`.                                                                                     |
| `error`           | `string`                 | -          | Error text, referenced by `aria-describedby`, announced politely (`aria-live="polite"`).                                              |
| `invalid-message` | `string`                 | -          | Fallback validation message for the invalid state. Not rendered; use `error` for visible text.                                        |
| `aria-label`      | `string`                 | -          | Accessible name, used only when there is no `label`.                                                                                  |

## Slots

The default slot takes `au-radio` items only.

## Events

`input` and `change` are dispatched **from the group host**, bubbling and composed, and **only when the user changes the selection** (arrow keys, Space or a click on an unchecked radio). `input` fires first, then `change`. Read the selection from the host's `value` property. The group does not forward any native event: it has no native control.

Programmatic changes (`group.value = …`, `radio.checked = …`), form reset and state restore dispatch nothing. Clicking the already-checked radio dispatches nothing. See `docs/EVENTS.md`.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the tab-stop radio (the checked one, else the first enabled one). It does nothing when no radio is focusable.

## Selection model

The group `value` is the single source of truth.

- The group writes every radio's `checked` as `radio.value === group.value`. When several radios share a value, only the first one in DOM order is checked.
- Initial value: the group `value` if set, otherwise the value of the first radio that has a `checked` attribute, otherwise no selection. It is resolved after the group has discovered its radios.
- Setting `radio.checked = true` on an enabled radio sets the group `value` to that radio's value. Setting `checked = false` on the checked radio clears the group `value`. Neither dispatches an event.
- `disabled` on a radio is owned by the consumer; the group never writes it.

## Form behavior

`au-radio-group` is a form-associated custom element. `au-radio` is not.

- **Value:** `FormData` contains `name=value` for the first **enabled** radio whose value equals the group `value`. A group with no selection, a `value` that matches no radio, a `value` that matches only a disabled radio, a disabled group, and a group in a disabled `fieldset` all contribute nothing. In the last two cases the `value` property is left unchanged.
- **Reset:** the group returns to the value it had when it first discovered its radios. There is no `default-value` property.
- **State restore:** browser form-state restoration (back/forward navigation, autofill) restores `value`.
- **Validation:** `required` is computed by the group (there is no native control): it is invalid while the form value is empty. Use the `form` attribute on the host to associate it with an external form. When `reportValidity()` or a failed submit runs, the browser focuses the tab-stop radio.
- **Message:** there is no browser-localized message for a group's missing selection. The reported message is the trimmed `error`, then the trimmed `invalid-message`, then `Please check this field.`. `invalid-message` is **not rendered**; use it to localize the default.
- **Enter** does not submit the form (unlike native radios). Add a submit button.

## Keyboard

- **Tab** moves into the group once: to the checked radio, otherwise to the first enabled radio. Shift+Tab returns to the same radio.
- **Arrow keys** (all four, as native radios, regardless of `orientation`) move focus to the next or previous enabled radio, wrap at the ends, and **select** the radio they land on. In right-to-left layouts the horizontal arrows are swapped.
- **Space** selects the focused radio when it is not checked. On a checked radio it does nothing.
- Home and End are not handled (they are not part of the APG radio pattern). Keys pressed with Alt, Ctrl or Meta are ignored.
- Disabled radios are skipped by the arrow keys and cannot be focused by Tab or by click.

If a focused radio becomes disabled, it loses its `tabindex` and focus moves to the document body.

## CSS custom properties

Each falls back to the global semantic tokens and then to a literal.

`--aurora-radio-group-gap`, `--aurora-radio-group-label-color`, `--aurora-radio-group-hint-color`, `--aurora-radio-group-error-color`, `--aurora-radio-group-required-color`.

The radio indicator is themed through the `--aurora-radio-*` properties documented in the [`au-radio` README](../au-radio/README.md). When the group is invalid, it sets the radios' border to `--aurora-radio-border-invalid`.

All four themes (default, dark, glass, minimal) work through the global semantic tokens; no per-theme component tokens exist.

## CSS Shadow Parts

`base`, `label` (the visible group label), `group` (the element with `role="radiogroup"`), `hint` and `error`.

## Accessibility

- The group renders `<div role="radiogroup">` in its own shadow root around the slot, with `aria-labelledby` (to the visible label) or `aria-label`, `aria-describedby` (hint and error), `aria-required`, `aria-invalid` and `aria-disabled`. Label, hint and error IDs stay in one tree scope.
- Each `au-radio` host carries `role="radio"` and `aria-checked`. The group writes `tabindex` and `aria-disabled` on the radios. Position ("2 of 3") is computed by the browser; it is not authored.
- Without a visible label, provide `aria-label`.
- ID-based ARIA references cannot cross Shadow DOM, so external `aria-labelledby` / `aria-describedby` are intentionally not exposed.
- `prefers-reduced-motion: reduce` sets every transition duration to `0ms`. Under `forced-colors: active` the radios use system colors; the checked state is shown by a filled inner dot, not by color alone, and an invalid group draws its radios with the `Mark` color and a thicker border.

## Non-goals

`au-radio` outside a group, layout wrappers between the group and its radios, per-radio hint or description, `readonly`, Home/End keys, implicit submission on Enter, `aria-orientation`, and a `default-value` property.
