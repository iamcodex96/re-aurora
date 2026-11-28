# au-field

A minimal field wrapper for **native and third-party controls**: a consistent label, hint and error layout, generated IDs, and the `for`, `aria-describedby` and `aria-invalid` wiring that is easy to get wrong. The spec is `docs/specs/phase5-step7-form-action.md`, section 6.2.

**Not for Aurora controls.** Every Aurora form control (`au-input`, `au-select`, `au-textarea`, `au-checkbox`, `au-slider`, `au-number-input` and the others) already owns its label, hint and error inside its own shadow root, so wrapping one in `au-field` would give it two writers. With an Aurora form control as its child, `au-field` logs one warning per document (`au-field:aurora-control`) and wires nothing.

## Usage

```html
<au-field>
  <label slot="label">Email</label>
  <input type="email" name="email" required />
  <span slot="hint">Work address</span>
  <span slot="error">Enter an address such as name@example.com.</span>
</au-field>
```

```ts
import '@re-code/aurora/forms/au-field';
```

The shadow DOM is for layout only. The label, the control, the hint and the error are the consumer's own elements, slotted from the light DOM, so they stay in the consumer's tree scope and the ID references between them are valid.

## Slots

| Slot      | Content                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `label`   | A `<label>`, or any element when the control cannot be the target of `for`.                                                  |
| (default) | Exactly **one** control element. With more than one, the first is the control and one `multiple-controls` warning is logged. |
| `hint`    | The description. Text is read by assistive technology after the name.                                                        |
| `error`   | The error text. It sits inside a polite live region owned by the field.                                                      |

## What the field writes

The wiring runs at load, on `slotchange` of any slot, and on a mutation observer of the slotted error element (text changes). It is idempotent: it rebuilds each value from the consumer's own tokens and the current IDs.

- **IDs.** An `id` on the control, the label, the hint and the error, **only when the element has none**. A consumer `id` is never changed.
- **Label.** `for` on a `<label>` that has none, when the control is labelable (a native `input`, `select`, `textarea`, `button`, `meter`, `output` or `progress`, or a form-associated custom element). Otherwise (a non-labelable control, or a label that is not a `<label>` element) `aria-labelledby` on the control, unless the control already has its own `aria-labelledby`, which is kept.
- **Description.** `aria-describedby` on the control: the consumer tokens present when the field first wired the control, then the hint ID, then the error ID while the error has text. **The field owns `aria-describedby` and `aria-invalid` on the control**: write other description IDs on the control before the field loads (they are kept), and do not change the attribute afterwards.
- **Invalid.** `aria-invalid="true"` on the control while the error slot has non-blank text, and removed when it is blank. Show an error by adding or filling the `error` element; clear it by emptying the element.
- **Required marker.** `<span part="required" aria-hidden="true">*</span>` after the label, while the control has `required` or `aria-required="true"` (re-read on an attribute observer). The marker follows the control: there is no `required` property on the field.

The field never writes `required`, `name`, `disabled` or any value, and it does not validate: use the platform's constraint validation, or your own logic, to decide when the error element has text.

## Properties and events

None in v1. `au-field` is not form-associated and has no `name`, `value`, `disabled` or `invalid` (FD-D5): its state comes from the control and the error slot. It dispatches no event.

## CSS custom properties

`--aurora-field-gap`, `--aurora-field-label-color`, `--aurora-field-hint-color`, `--aurora-field-error-color` and `--aurora-field-required-color`, each falling back to the global semantic tokens and then to a literal. The colors are set on the part wrappers and inherit into the slotted elements, so a color the consumer sets on a slotted element wins.

## CSS Shadow Parts

`base`, `label`, `required`, `control`, `hint` and `error`.

## Accessibility

- A native `<label for>` or `aria-labelledby` names the control; the hint and the error describe it. A screen reader reads the name, the role and then the description.
- The error is announced because it sits inside a polite live region that stays rendered while empty. Whether a screen reader announces content that is slotted into a live region inside a shadow root is a Phase 6 check (it follows the flat tree in Chromium's accessibility tree).
- Forced colors: the error uses `Mark`. The required marker and error are never color alone (the marker is a character, the error is text).

## Non-goals

Wrapping Aurora controls, fieldsets and groups of controls (use `fieldset` and `legend`), inline or horizontal layouts beyond the custom properties, and validation logic.
