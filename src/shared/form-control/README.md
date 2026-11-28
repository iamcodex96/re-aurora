# Form-control helper (internal)

Shared logic for form-associated Aurora components. It is **internal**: it has no package export, and component READMEs are the public contract. It is built from a controller object plus pure functions; there is no base class and no mixin, because Stencil compiles decorators per class.

## Consumers

- `au-input`, `au-textarea`, `au-checkbox`, `au-switch`, `au-radio-group`, `au-select`, `au-segmented-control` (single and multiple mode) `au-slider` (native range input as the constraint target), `au-number-input` (native number input as the constraint target, with `dispatchHostInput` and `dispatchHostChange` for the stepper buttons) and `au-combobox` (computed validity: a selection is required, with the input as anchor).

## Modules

| Module                       | Exports                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `control-id.ts`              | `createControlId(prefix)` returns `aurora-<prefix>-<n>` (counted per prefix); `controlDescriptionIds(id)`.               |
| `described-by.ts`            | `joinIdRefs(...ids)` joins defined IDs for `aria-describedby`, or returns `undefined`.                                   |
| `attributes.ts`              | `omitUndefinedAttributes`, `syncSpellcheckAttribute(el, value)`.                                                         |
| `initial-value.ts`           | `resolveInitialValue(host, value, defaultValue)`.                                                                        |
| `restore.ts`                 | `restoredText(state)`; `restoredChecked(state)` maps `'checked'` / `'unchecked'` to a boolean.                           |
| `checkable.ts`               | `checkableFormValue(checked, value)` returns `{ value, state }`; unchecked submits nothing.                              |
| `host-events.ts`             | `dispatchHostChange(host)` and `dispatchHostInput(host)` dispatch a composed, bubbling `change` / `input` from the host. |
| `group-validity.ts`          | `requiredSelectionFlags(required, hasValue)` returns `{ valueMissing }` for controls without a native target.            |
| `validation-message.ts`      | `DEFAULT_VALIDATION_MESSAGE`, `resolveValidationMessage({ error, nativeMessage, invalidMessage })`.                      |
| `form-control-controller.ts` | `FormControlController`, `FormControlSnapshot`, `FormControlSyncResult`, `ConstraintTarget`.                             |

## Invariants

- The component owns every `@State` (`formDisabled`, `nativeInvalid`, `hasInteracted`, `focused`) and the three form callbacks. The callbacks set component state, then delegate to the controller.
- The controller holds no reactive state and never calls back into the component. `sync(snapshot)` takes the component's current facts and returns `{ nativeInvalid }`; `undefined` means "leave `nativeInvalid` unchanged".
- Construct it with a getter, `new FormControlController(() => this.internals)`, never with the `internals` value, because when `@AttachInternals` is assigned in lazy builds is not part of Stencil's public contract.
- `FormControlSnapshot.computed` (`{ flags, anchor? }`) is for controls with no native constraint target, such as a radio group. It is used only when `target` is absent, and ignored when `target` is set, so existing consumers are unchanged. With `computed` and no `target`: disabled or barred calls `setValidity({})` (result `false`); `customInvalid` calls `setValidity({ ...flags, customError: true }, message, anchor)` (result `false`); no true flag calls `setValidity({})` (result `false`); otherwise `setValidity(flags, message, anchor)` (result `true`). The `anchor` argument is omitted when there is no anchor. The message is the trimmed `error`, then the trimmed `invalid-message`, then `Please check this field.`: there is no browser-localized message to put between them.
- `FormControlSnapshot.value` and `state` also accept a `FormData` (Step 7, `au-segmented-control` multiple mode: `setFormValue(fd, fd)`, one entry per selected item). A component passes `state` only together with a non-null value, because the controller forwards `state` even when `disabled` turns the value into `null`.
- `shared` must not import from `components`.

Unit tests live in `tests/shared/form-control/`.
