# Forms components

Public Stencil components owned by the `forms` domain live in individual `au-*` directories here.

- `au-label`: a light-DOM label primitive for native controls in the same tree scope.
- `au-input`: a form-associated text-entry control with native input events, constraint validation, accessible labels/descriptions, and reset support.
- `au-textarea`: a form-associated multi-line text control that reuses the shared form-control helper and adds `rows` and `resize`.
- `au-checkbox`: a form-associated checkbox with checked and indeterminate states that submits its value only while checked.
- `au-switch`: a form-associated switch (a native checkbox with `role="switch"`) that shares the checkbox model.
- `au-radio-group` and `au-radio`: a form-associated radio group with one tab stop and arrow-key selection. The group owns the value and the form value; `au-radio` is its item and is only supported inside a group. Import both entrypoints.
- `au-segmented-control` and `au-segmented-option`: a form-associated row of mutually exclusive options (single, radio semantics) or independent toggles (`multiple`, button semantics) with one tab stop and arrow-key navigation. The group owns the value (`value`, or `values` in multiple mode) and the form value; `au-segmented-option` is its item and is only supported inside a group. Import both entrypoints.
- `au-slider`: a form-associated single-value range control on a native `<input type="range">`, with a visible readout, a JS-only value-text `formatter`, decorative marks and a vertical orientation. It keeps the native `input` event and forwards one `change`.
- `au-combobox`: a form-associated editable combobox with a popup listbox (ARIA 1.2, list autocomplete with automatic selection). Options are data set by a property, filtered locally or loaded asynchronously, result counts are announced and the selected option's value is the form value. It keeps the native `input` event and dispatches one `change` per commit.
- `au-number-input`: a form-associated number field on a native `<input type="number">` with visible, named stepper buttons that are not tab stops. It keeps the native `input` event for typing, forwards one `change`, and a stepper click dispatches `input` then `change`. Use `au-input type="number"` when no stepper is wanted.
- `au-field`: a minimal wrapper for **native and third-party** controls that wires ids, `for` or `aria-labelledby`, `aria-describedby` and `aria-invalid` on the consumer's slotted elements. It has no properties or events and does not wrap Aurora controls (they own their label, hint and error).
- `au-select`: a form-associated select that wraps a native `<select>`. Options are declared as light-DOM `<option>` / `<optgroup>` children and read into the shadow select; it keeps the native `input` event and forwards one `change`.

Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.
