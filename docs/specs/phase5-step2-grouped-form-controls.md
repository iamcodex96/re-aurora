# Phase 5, Step 2: Grouped form controls (spec)

Status: specified, not implemented. Scope: the three boxes of "Step 2 — Grouped form controls" in `docs/ROADMAP.md`, in order:

1. The convention, plus its helper.
2. `au-radio-group` + `au-radio`.
3. `au-select`.

Each box is built, tested and kept green (`npm run check`) before the next one starts.

Test levels and naming follow the Step 1 spec (`docs/specs/phase5-step1-form-foundation.md`):

- **unit**: `*.unit.ts` under `tests/`.
- **spec**: `*.spec.tsx` under `src/components/**/tests/`, using happy-dom and the `attachInternals` recorder shim.
- **e2e**: Playwright in Chromium against a Storybook story, or against the static restore fixture.

Form submission, `FormData`, reset, constraint validation, fieldset disabling, state restore, real focus and keyboard input are **e2e only**.

**AC IDs.** Step 1 already uses `AC-2.1`…`AC-2.12` for the form-control helper, so this step uses sub-prefixes to keep test titles unique:

| Prefix    | Covers                               |
| --------- | ------------------------------------ |
| `AC-2.F*` | the roving-focus helper              |
| `AC-2.H*` | additions to the form-control helper |
| `AC-2.R*` | radio group and radio                |
| `AC-2.S*` | select                               |

Prefix every `it` / `test` title with its ID.

## Cross-cutting decisions

| #   | Decision                                                                                                                                                                                                                                                        | Reason                                                                                                                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | The parent/child and roving-focus convention is the new section "Grouped components" in `docs/COMPONENT_CONVENTIONS.md`. This spec does not restate it; it applies it.                                                                                          | Step 5 (`au-tabs`) reuses it unchanged.                                                                                                                                                                                                  |
| D2  | `au-radio` renders **no** native `<input type="radio">`. The host carries `role="radio"` and `aria-checked`. The parent owns `tabindex` and `aria-disabled`.                                                                                                    | Each shadow root is its own tree scope, so native radio grouping, arrow keys and "1 of N" do not work across items.                                                                                                                      |
| D3  | `au-radio-group` is the form-associated element. `au-radio` is not form-associated and is only supported inside a group.                                                                                                                                        | One form value per group, like a native radio set.                                                                                                                                                                                       |
| D4  | The group has no native constraint target, so `FormControlController` gets an **additive** `computed` validity input. Existing consumers are unchanged (AC-2.H4).                                                                                               | `sync` currently returns early without a `target`.                                                                                                                                                                                       |
| D5  | `au-select` wraps a native `<select>`. Options are declared as light-DOM `<option>` / `<optgroup>` children, read into descriptors and rendered by Stencil inside the shadow `<select>`. The host renders **no** slot for them. There is no `options` property. | Slotted options do not render inside a shadow `<select>`. One declarative mechanism mirrors native markup and works in plain HTML and every framework. Unslotted light children stay out of rendering and out of the accessibility tree. |
| D6  | All three components live in `forms`. `src/domains/dependencies.json` stays **unchanged**. `src/shared/roving-focus/` is admitted as shared because it is cross-domain: `forms` now and `navigation` in Step 5.                                                 | `components → shared` is already allowed.                                                                                                                                                                                                |
| D7  | Box 2 adds `dispatchHostInput(host)` to `src/shared/form-control/host-events.ts`, next to `dispatchHostChange`, with the same document-derived constructor.                                                                                                     | The group has no native control whose composed `input` event could be relied on.                                                                                                                                                         |

---

## Box 1: Convention and `src/shared/roving-focus/`

### Design

Write the module exactly as specified in `COMPONENT_CONVENTIONS.md` (the "Shared helper API" block):

- `rovingTargetIndex`
- `initialTabStop`
- `ITEM_UPDATE_EVENT`
- `dispatchItemUpdate`

Layout:

```text
src/shared/roving-focus/
├── README.md        # internal contract; points to COMPONENT_CONVENTIONS.md
├── index.ts
├── roving.ts        # rovingTargetIndex, initialTabStop, RovingOrientation, RovingKeyInput
└── item-update.ts   # ITEM_UPDATE_EVENT, dispatchItemUpdate
```

Also add a sentence to `src/shared/README.md` admitting `roving-focus/`, because it is shared across the forms and navigation domains.

### Acceptance criteria

The fixtures use 4 items with indexes 0 to 3. `skip(...)` means `isSkipped` returns true for the listed indexes. Defaults are `loop: true`, `homeEnd: false`, `rtl: false`.

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                  |
| -------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2.F1  | unit  | Given `vertical` and `current: 1`, When the key is `ArrowDown`, Then the result is `2`. When it is `ArrowUp`, Then it is `0`.                                                                                                                                                                                        |
| AC-2.F2  | unit  | Given `vertical`, When the key is `ArrowLeft`, `ArrowRight`, `Home`, `Tab` or `a`, Then the result is `null`.                                                                                                                                                                                                        |
| AC-2.F3  | unit  | Given `horizontal` and `current: 1`, When the key is `ArrowRight`, Then the result is `2`. Given `rtl: true`, Then it is `0`. `ArrowLeft` mirrors this. `ArrowUp` and `ArrowDown` return `null`.                                                                                                                     |
| AC-2.F4  | unit  | Given `both` and `current: 1`, Then all four arrows are handled. Down and Right return `2`, Up and Left return `0`. With `rtl: true`, Left returns `2` and Right returns `0`, while Up and Down are unchanged.                                                                                                       |
| AC-2.F5  | unit  | Given `loop: true` and `current: 3`, When moving to the next item, Then the result is `0`. Given `current: 0`, When moving to the previous item, Then it is `3`.                                                                                                                                                     |
| AC-2.F6  | unit  | Given `loop: false` and `current: 3`, When moving to the next item, Then the result is `3`. Given `current: 0`, When moving to the previous item, Then it is `0`.                                                                                                                                                    |
| AC-2.F7  | unit  | Given `skip(2)` and `current: 1`, When moving to the next item, Then the result is `3`. Given `skip(2, 3)`, `loop: true` and `current: 1`, Then it is `0`. Given `skip(0, 2, 3)`, `current: 1` and any arrow, Then it is `1`.                                                                                        |
| AC-2.F8  | unit  | Given every index skipped, When any handled key is pressed, Then the result is `null`.                                                                                                                                                                                                                               |
| AC-2.F9  | unit  | Given `homeEnd: true` and `skip(0, 3)`, Then `Home` returns `1` and `End` returns `2`. Given `homeEnd: false`, Then both return `null`.                                                                                                                                                                              |
| AC-2.F10 | unit  | Given `current: -1`, Then "next" returns the first eligible index and "previous" returns the last eligible index.                                                                                                                                                                                                    |
| AC-2.F11 | unit  | Given `initialTabStop`: with `selected: 2`, Then the result is `2`. With `selected: 2` and `skip(2)`, Then it is the first non-skipped index. With `selected: -1` and `skip(0)`, Then it is `1`. With every index skipped, or with `count: 0`, Then it is `-1`.                                                      |
| AC-2.F12 | spec  | Given a rendered host with a listener on its parent element, When `dispatchItemUpdate(host)` runs, Then one `au-item-update` event reaches the parent with `bubbles: true`, `composed: false`, `cancelable: false` and `target === host`. Put this in a new spec file next to an existing component, as AC-2.12 did. |

### Executer tasks (Box 1)

1. Write the unit tests AC-2.F1 to F11 in `tests/shared/roving-focus/roving.unit.ts` and AC-2.F12 in `src/components/forms/au-input/tests/roving-focus.spec.tsx`. Done when they are RED because the import fails.
2. Create the module. Done when the tests are GREEN.
3. Add `src/shared/roving-focus/README.md` and update `src/shared/README.md`. Tick the roadmap box "Decide the parent/child communication…". Done when `npm run check` passes, including `check:architecture`.

---

## Box 2: `au-radio-group` + `au-radio` (forms)

### Form-control helper additions (internal)

1. `FormControlSnapshot` gains an optional input for controls that compute their own validity:

   ```ts
   /** Validity computed by the component when there is no native constraint target. Ignored when `target` is set. */
   computed?: { flags: ValidityStateFlags; anchor?: HTMLElement };
   ```

   `sync` with no `target` but with `computed` behaves as follows:

   - Disabled or barred: call `setValidity({})`. The result is `false`.
   - `customInvalid`: call `setValidity({ ...flags, customError: true }, resolveValidationMessage({ error, invalidMessage }), anchor)`. The result is `false`.
   - No flag is true: call `setValidity({})`. The result is `false`.
   - Otherwise: call `setValidity(flags, resolveValidationMessage({ invalidMessage }), anchor)`. The result is `true`.

   Omit `anchor` from the call when it is `undefined`. With neither `target` nor `computed`, the behavior is unchanged (`undefined`).

2. Add `requiredSelectionFlags(required: boolean, hasValue: boolean): ValidityStateFlags` in `src/shared/form-control/group-validity.ts`. It returns `{ valueMissing: required && !hasValue }`.
3. Add `dispatchHostInput(host)` (D7).

There is no browser-localized message for a group's `valueMissing`. The reported message is the trimmed `error`, then the trimmed `invalid-message`, then `Please check this field.`. The README must say so.

### Design: `au-radio-group`

- `shadow: true` and `formAssociated: true`.
- Shadow structure:

  ```html
  <div part="base" class="radio-group">
    <span part="label" id="…-label">label<span aria-hidden="true">*</span></span>
    <div
      part="group"
      role="radiogroup"
      aria-labelledby
      aria-label
      aria-describedby
      aria-required
      aria-invalid
      aria-disabled
    >
      <slot></slot>
    </div>
    <p part="hint" id="…-hint"></p>
    <p part="error" id="…-error" aria-live="polite"></p>
  </div>
  ```

  - `aria-labelledby` is set only when `label` is set. `aria-label` is used only when there is no `label`.
  - The IDs come from `createControlId('radio-group')`.

- **Items.** Discovery follows the convention (D1): `au-radio` elements assigned to the default slot.
- **Source of truth.** The group `value`.
  - Each item's `checked` is written by the group as `item.value === value`.
  - When several items share a value, only the first one in DOM order is checked.
  - **Re-entrancy guard.** The group first sets `value`, then writes every item's `checked` while a private `syncing` flag is set, and ignores `au-item-update` while that flag is set. Without the guard, writing `checked = false` on a duplicate-value item would read as "the checked item was cleared" and wipe `value`.
- **Initial value.** Resolved after the first discovery:
  1. The group `value`, if it was set.
  2. Otherwise the value of the first item with a `checked` attribute.
  3. Otherwise no value.

  The **reset target** is captured at that moment, which is after children are assigned, not in `componentWillLoad`.

- **Programmatic item changes.**
  - Setting `radio.checked = true` on an enabled item sets the group `value` to that item's value.
  - Setting `checked = false` on the checked item clears the group `value`.
  - Both arrive through `au-item-update`, are programmatic and dispatch no events.
- **Form value.** The `value` of the first enabled item whose value equals `value`, otherwise `null`. It is `null` when the group is disabled or fieldset-disabled.
  - Restore state is not passed; restore uses `restoredText`.
  - A `value` that matches no item, or matches only a disabled item, keeps the group `value` property unchanged but submits nothing.
- **Validity.**
  - `computed: { flags: requiredSelectionFlags(required, formValue !== null), anchor: tab-stop item }`.
  - `customInvalid` is `invalid || error`.
  - `aria-invalid="true"` on the radiogroup follows the `au-input` rule: custom invalid, or native-invalid after interaction. As in `au-input`, `@Listen('invalid')` on the host sets `hasInteracted`, so a failed submit or `reportValidity()` shows the invalid state.
- **Disabled.**
  - The effective group disabled state is `disabled || formDisabled`.
  - Each item gets `aria-disabled="true"` when `item.disabled || groupDisabled`. Otherwise the attribute is removed.
  - Skipped items are the ones with `aria-disabled="true"`.
  - When the group is disabled, no item has `tabindex`, and the radiogroup has `aria-disabled="true"`.
- **Roving tabindex.** `initialTabStop` with `selected` set to the checked item. It is recomputed on discovery, on `au-item-update`, and on changes to `value` and `disabled`.
- **Keyboard** (delegated `keydown` on the host, from an item):
  - Arrows: `rovingTargetIndex({ orientation: 'both', loop: true, homeEnd: false, rtl })`. When the result differs from `current`:
    1. Focus the target item.
    2. Set `value`.
    3. Dispatch `input`, then `change`.
  - Space: if the focused item is not checked, select it and dispatch `input` and `change`. Always call `preventDefault()` so the page does not scroll.
  - Modifier keys follow the convention.
- **Pointer** (delegated `click`): a click on an enabled item of this group focuses it. If it was not checked, it selects it and dispatches `input` and `change`. Clicks on skipped items, or anywhere in a disabled group, do nothing.
- **Events.** `input` and `change` are dispatched from the group host with `bubbles` and `composed` set to true, and only when the user changes the value. Programmatic changes, reset and restore dispatch nothing. Clicking the already-checked item dispatches nothing.
- **Callbacks.**
  - `formDisabledCallback` sets `formDisabled`.
  - `formResetCallback` sets `value` to the reset target and clears `hasInteracted`.
  - `formStateRestoreCallback` sets `value = restoredText(state)` when it is defined.
- **`orientation`** (`vertical | horizontal`, default `vertical`, reflected) changes **layout only**, as a flex direction on `[part=group]`. It does not change the arrow keys or add `aria-orientation`.
- **`setFocus()`** focuses the tab-stop item. It does nothing when there is none.
- The group does not register `au-radio`. Consumers import both entrypoints, and the README says so.

### Design: `au-radio`

- `shadow: true`, not form-associated.
- The host renders `role="radio"` and `aria-checked="true|false"` from `checked`. It never renders `tabindex` or `aria-disabled`; the group writes those.
- Shadow structure:

  ```html
  <span part="indicator" aria-hidden="true"></span> <span part="text"><slot>label</slot></span>
  ```

  The default slot takes precedence over `label`.

- It dispatches `au-item-update` (through `dispatchItemUpdate`) from `@Watch` on `value`, `disabled` and `checked`.
- **Styles.**
  - Checked: `:host([aria-checked='true'])`.
  - Disabled: `:host([aria-disabled='true'])`, using `interactions.disabled-state` and a `GrayText` color in forced colors.
  - Focus ring: `:host(:focus-visible) [part=indicator]`.
- The checked dot is a filled inner circle, so the state is not shown by color alone.

### Public API

**`au-radio-group`**

| Prop / attribute                                 | Type                     | Default    | Notes                                                              |
| ------------------------------------------------ | ------------------------ | ---------- | ------------------------------------------------------------------ |
| `value`                                          | `string \| undefined`    | —          | Mutable, not reflected. Unset means no selection.                  |
| `name`, `form`                                   | `string`                 | —          | Reflected.                                                         |
| `label`                                          | `string`                 | —          | Visible group label, referenced by `aria-labelledby`.              |
| `orientation`                                    | `vertical \| horizontal` | `vertical` | Reflected. Layout only. An invalid value falls back to `vertical`. |
| `required`, `disabled`, `invalid`                | `boolean`                | `false`    | Reflected.                                                         |
| `hint`, `error`, `invalid-message`, `aria-label` | `string`                 | —          | As in `au-checkbox`. `aria-label` is used only without `label`.    |

- **Method:** `setFocus(options?: FocusOptions): Promise<void>`.
- **Events:** `input` and `change` from the host, both bubbling and composed, on user selection only. Read `host.value`.
- **Slots:** the default slot takes `au-radio` items only. Other content is not supported.
- **Parts:** `base`, `label`, `group`, `hint`, `error`.
- **CSS custom properties:** `--aurora-radio-group-{gap,label-color,hint-color,error-color,required-color}`.
- **Constants:** `RADIO_GROUP_ORIENTATIONS` and `isRadioGroupOrientation` in `au-radio-group.constants.ts`.

**`au-radio`**

| Prop / attribute | Type      | Default | Notes                                                                                              |
| ---------------- | --------- | ------- | -------------------------------------------------------------------------------------------------- |
| `value`          | `string`  | `'on'`  | Reflected.                                                                                         |
| `label`          | `string`  | —       | Used when the default slot is empty.                                                               |
| `disabled`       | `boolean` | `false` | Reflected. The consumer owns it; the group never writes it.                                        |
| `checked`        | `boolean` | `false` | Mutable and reflected. Written by the group; a consumer write selects or clears through the group. |

- **Slots:** the default slot is rich label content.
- **Parts:** `indicator`, `text`.
- **CSS custom properties:** `--aurora-radio-{size,gap,border,border-hover,border-invalid,background,checked-background,checked-color,label-color,disabled-opacity,focus-ring,transition-duration}`.
- **Internal event:** `au-item-update`, not public.
- **Constants:** `RADIO_DEFAULT_VALUE = 'on'`.

**Non-goals:**

- `au-radio` outside a group.
- Layout wrappers between the group and its radios.
- Per-radio hint or description.
- `readonly`.
- Home/End keys.
- Implicit submission on Enter.
- `aria-orientation`.
- A `default-value` prop. The reset target is the initial value (Q2).

### Acceptance criteria

The spec-level fixtures are a group with `label="Plan"` and three radios: `a`, `b` and `c`.

| ID              | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2.R1         | spec  | Given the fixture, When rendered, Then `[part=group]` has `role="radiogroup"` and `aria-labelledby` equal to the label's `id`. Each `au-radio` host has `role="radio"` and `aria-checked="false"`, and `[part=indicator]` is `aria-hidden="true"`.                                                                                                                                                               |
| AC-2.R2         | spec  | Given no `value`, Then radio `a` has `tabindex="0"` and `b` and `c` have `tabindex="-1"`. Given `value="b"`, Then `b` has `aria-checked="true"` and `checked`, and `b` is the only item with `tabindex="0"`.                                                                                                                                                                                                     |
| AC-2.R3         | spec  | Given no group `value` and radio `c` with a `checked` attribute, When rendered, Then the group `value` is `'c'` and `c` is the tab stop.                                                                                                                                                                                                                                                                         |
| AC-2.R4         | spec  | Given radio `a` with `disabled`, Then `a` has `aria-disabled="true"` and no `tabindex`, `b` is the tab stop, and `a.disabled` is still `true`.                                                                                                                                                                                                                                                                   |
| AC-2.R5         | spec  | Given the group with `disabled`, Then every radio has `aria-disabled="true"` and no `tabindex`, `[part=group]` has `aria-disabled="true"`, and every radio's own `disabled` prop is still `false`. When the group's `disabled` is removed, Then the tab stop is restored.                                                                                                                                        |
| AC-2.R6         | spec  | Given `value="b"`, When `value` is set to `'c'` programmatically, Then `c` is checked, `b` is not, and no `input` or `change` event fires.                                                                                                                                                                                                                                                                       |
| AC-2.R7         | spec  | Given `value="a"`, When `b.checked = true` is set, Then the group `value` is `'b'` and no `change` fires. When `b.checked = false` is set, Then the group `value` is `undefined`.                                                                                                                                                                                                                                |
| AC-2.R8         | spec  | Given `name="plan"` and `value="b"`, Then the last recorded `setFormValue` is `('b')`. Given `value="zzz"`, or `value="a"` with `a` disabled, or the group disabled, Then it is `(null)`.                                                                                                                                                                                                                        |
| AC-2.R9         | spec  | Given `required` and no value, Then the last recorded `setValidity` has `valueMissing: true`, the message `'Please check this field.'` and radio `a` as the anchor. Given `invalid-message="Bitte wählen."`, Then the message is `'Bitte wählen.'`. Given `value="a"`, Then it is `setValidity({})`.                                                                                                             |
| AC-2.R10        | spec  | Given `hint` and `error`, Then `[part=group]` has `aria-describedby` containing both IDs, `aria-invalid="true"`, and `[part=error]` has `aria-live="polite"`. Given `required`, Then it has `aria-required="true"` and the `*` marker is `aria-hidden`.                                                                                                                                                          |
| AC-2.R11        | spec  | Given no `label` but `aria-label="Plan"`, Then `[part=group]` has `aria-label="Plan"` and no `aria-labelledby`. Given `orientation="diagonal"`, Then the layout class is the vertical one.                                                                                                                                                                                                                       |
| AC-2.R12        | spec  | Given radio `b` with `label="Basic"` and no slotted content, Then `[part=text]` shows `Basic`. Given slotted content, Then the slot content is shown.                                                                                                                                                                                                                                                            |
| AC-2.R13        | spec  | Given a radio element appended to the group, When the group re-syncs (`slotchange`, or `au-item-update` from the new item), Then the new radio has `tabindex="-1"` and `aria-checked="false"`. When the checked radio is removed, Then the form value is `null` and the first remaining radio is the tab stop. Assert after awaiting `slotchange` (happy-dom 21 implements `assignedElements` and `slotchange`). |
| AC-2.R28        | spec  | Given two radios `x1` and `x2` that both have value `x`, When the group `value` is set to `'x'`, Then `x1` is checked, `x2` is not, and the group `value` stays `'x'`. The re-entrancy guard keeps `au-item-update` from clearing it.                                                                                                                                                                            |
| AC-2.R14        | e2e   | Given `Forms/Radio Group › Playground` with nothing checked, When Tab enters the group, Then focus is on the first radio. With `b` checked, Tab lands on `b`. Shift+Tab from the next control lands on the same item. Only one Tab stop exists for the whole group.                                                                                                                                              |
| AC-2.R15        | e2e   | Given focus on `a`, When ArrowDown is pressed, Then `b` is focused, `getByRole('radio', { name: 'b-label' })` is checked, and one `input` and then one `change` fire on the group host. ArrowRight behaves the same. ArrowUp and ArrowLeft go back.                                                                                                                                                              |
| AC-2.R16        | e2e   | Given focus on the last radio, When ArrowDown is pressed, Then focus and selection wrap to the first radio. ArrowUp on the first radio wraps to the last.                                                                                                                                                                                                                                                        |
| AC-2.R17        | e2e   | Given the middle radio disabled, When ArrowDown is pressed from the first radio, Then the third radio is focused and checked. Clicking the disabled radio does not focus it, does not check it and fires no event.                                                                                                                                                                                               |
| AC-2.R18        | e2e   | Given the `rtl` section of `Forms/Radio Group › Usage` with `dir="rtl"` on a wrapper and focus on the first radio, When ArrowLeft is pressed, Then the second radio is selected. ArrowRight goes back.                                                                                                                                                                                                           |
| AC-2.R19        | e2e   | Given a group with no selection and focus on its first radio (reached by Tab, so it is unchecked), When Space is pressed, Then it is checked, one `change` fires and the page does not scroll. Given a click on an unchecked radio's label text, Then it is checked and focused and one `change` fires. Clicking the checked radio fires nothing.                                                                |
| AC-2.R20        | e2e   | Given Ctrl+ArrowDown or Alt+ArrowDown on a focused radio, Then the selection does not change.                                                                                                                                                                                                                                                                                                                    |
| AC-2.R21        | e2e   | Given the form section of `Forms/Radio Group › Usage` with `name="plan"` and the user selecting `b`, When submitted through `au-button type=submit`, Then `FormData.get('plan') === 'b'`. A group with no selection, a disabled group, and a group in a disabled fieldset contribute no entry.                                                                                                                   |
| AC-2.R22        | e2e   | Given a group whose initial value is `a` and the user selecting `c`, When the form is reset, Then `a` is checked and the tab stop again, and no `change` fires. A group that started with no selection is cleared again by reset.                                                                                                                                                                                |
| AC-2.R23        | e2e   | Given a `required` group with no selection, Then `form.checkValidity()` returns `false`. `form.reportValidity()` focuses the first radio. After the user selects one, Then `checkValidity()` returns `true`. When a submit is attempted while it is invalid, Then the radiogroup has `aria-invalid="true"`.                                                                                                      |
| AC-2.R24        | e2e   | Given a disabled fieldset around the group, Then no radio is focusable by Tab or click. When the fieldset is re-enabled, Then the tab stop returns and arrows work. This is AC-2.RT6 for this component.                                                                                                                                                                                                         |
| AC-2.R25        | e2e   | Given the static restore fixture with both modules loaded, a group `name="plan"`, and the user selecting `c`, When leaving and returning through history, Then `c` is checked. Same stop-and-report rule as AC-4.17 (Step 1, Q8).                                                                                                                                                                                |
| AC-2.R26        | e2e   | Given `getByRole('radiogroup', { name: 'Plan' })`, Then it contains three `radio` roles with their label names. Through a Chromium CDP session (`Accessibility.getFullAXTree`), the second radio reports `posinset` 2 and `setsize` 3. These values are computed by the browser, not authored.                                                                                                                   |
| AC-2.R27        | e2e   | Given two adjacent groups and focus on the last radio of the first group, When ArrowDown is pressed, Then focus wraps within the first group and the second group's value and tab stop are unchanged.                                                                                                                                                                                                            |
| AC-2.RT1 to RT6 | e2e   | Common criteria T1 to T6 from Step 1, applied to the radio indicator. T3: under forced colors, the checked radio has a visible inner dot in `Highlight` / `HighlightText`, and the disabled radio uses `GrayText`.                                                                                                                                                                                               |

### Executer tasks (Box 2)

1. Helper additions, test-first.
   - AC-2.H1 (unit): `requiredSelectionFlags(true, false)` returns `{ valueMissing: true }`, and the other three combinations return `valueMissing: false`.
   - AC-2.H2 (unit): `sync` with `computed`, the `valueMissing` flag, `invalidMessage: 'X'` and an anchor calls `setValidity({ valueMissing: true }, 'X', anchor)` and returns `true`. With `customInvalid` and `error: 'E'` it passes `customError: true` and `'E'`. When disabled it calls `setValidity({})`.
   - AC-2.H3 (spec): `dispatchHostInput(host)` fires one `input` event with `bubbles`, `composed` and `target === host`. Put it in `form-control.spec.tsx`.
   - AC-2.H4 (regression): all existing `tests/shared/form-control/*.unit.ts` tests and all four existing components' specs and e2e pass unmodified.

   Done when GREEN. Update `src/shared/form-control/README.md`.

2. Write the READMEs (contract above), constants and types, and the `package.json` exports `./forms/au-radio-group` and `./forms/au-radio`. Done when both READMEs are complete before any `.tsx` exists.
3. Write specs AC-2.R1 to R13 and AC-2.R28 in `au-radio-group/tests/au-radio-group.spec.tsx` (radio-only assertions can go in `au-radio/tests/au-radio.spec.tsx`). Done when RED.
4. Implement both components and their SCSS. Done when the specs are GREEN.
5. Extend `tests/e2e/helpers/form-restore.ts` additively. `openRestoreFixture` and `leaveAndReturnThroughHistory` accept `string | string[]` component tags and import each module. Existing callers stay unchanged.
6. Write the stories under `Forms/Radio Group`:
   - `Playground`
   - `Variants` (originally `States`): default, with hint, required, a disabled radio, disabled group, and invalid with error
   - `Usage`: numbered sections `orientation`, `states`, `rtl` (originally `Horizontal and RTL`) and `form` (originally `Form Associated`: submit/reset buttons, `<output>`, a disabled group, and a disabled fieldset)

   `au-radio` has its own `Forms/Radio` stories (`Playground`, `Variants`, `Usage`); the old `Label and slot` story is the `label` and `slot` sections of its `Usage`.

   Then write e2e AC-2.R14 to R27 and RT1 to RT6 in `tests/e2e/radio-group.spec.ts`. Done when RED, then GREEN.

7. Add catalog entries and tick the roadmap box. Done when `npm run check` passes.

---

## Box 3: `au-select` (forms)

### Design

- `shadow: true` and `formAssociated: true`.
- Shadow structure, the same shell as `au-input`:

  ```html
  <label part="label" for=id>label<span aria-hidden="true">*</span></label>
  <div class="select__field">
    <select part="control" id=…>
    <span part="chevron" aria-hidden="true">
  </div>
  <p part="hint">
  <p part="error" aria-live="polite">
  ```

  The IDs come from `createControlId('select')`.

- **Options source.** The host's direct light-DOM `<option>` and `<optgroup>` children (with the `<option>` children of each `<optgroup>`). Other children are ignored. The host renders **no slot**.
  - A component-private pure reader, `readSelectOptions(host): SelectOptionNode[]`, lives in `au-select/internal/`.
  - It produces `{ kind: 'option', value, label, disabled, defaultSelected }` and `{ kind: 'optgroup', label, disabled, options }`.
  - `value` is the `value` attribute, otherwise the text with whitespace stripped and collapsed, as natively.
  - `label` is the `label` attribute, otherwise the text.
- The descriptors are kept in a `@State` and rendered with JSX inside the native `<select>`.
- **Re-reading the options.** A `MutationObserver` on the host (`childList`, `subtree`, `characterData`, `attributes` with `attributeFilter: ['value', 'label', 'disabled', 'selected']`) re-reads them. Records whose `target === host` are ignored, so reflected props and Stencil's own host classes do not cause a re-read. It is created in `connectedCallback` and disconnected in `disconnectedCallback`. After each re-render, the current `value` is re-applied to the native select.
- **Value.**
  - `value` is a mutable, unreflected string.
  - Initial value: the host `value` attribute or a non-empty `value` prop, else the first option with `selected`, else the first non-disabled option, else `''`.
  - Normalization is computed from the descriptors, not read back from `select.value` (happy-dom does not implement native select IDL semantics). The rule: keep `value` if any option descriptor, disabled or not, has that value. Otherwise `value` becomes `''` and nothing is selected, as with native `select.value = 'x'`. Normalize in `@Watch('value')` and after each option re-read, never in `componentDidRender`.
  - The **reset target** is the initial value, captured the first time the option list is non-empty (Q2).
- **Form wiring.** It uses `FormControlController` unchanged, with the native select as `target`. Native `valueMissing` applies to `required` when the selected option is the placeholder label option (the first option, `value=""`, not inside an optgroup).
  - Restore uses `restoredText`.
  - The callbacks follow `au-input`.
- **Events.**
  - The native `input` event from the select is composed and reaches the host.
  - The native `change` event is forwarded once with `dispatchHostChange(host)`.
  - Programmatic `value` changes dispatch nothing.
- `size` is Aurora **density** (`small | medium | large`). The native `size` attribute (visible rows) is a non-goal, and the README must say so.

### Public API

| Prop / attribute                                 | Type                       | Default  | Notes                                               |
| ------------------------------------------------ | -------------------------- | -------- | --------------------------------------------------- |
| `name`, `form`                                   | `string`                   | —        | Reflected.                                          |
| `label`                                          | `string`                   | —        | A native `<label for>` in the same shadow tree.     |
| `value`                                          | `string`                   | `''`     | Mutable. Normalized to the native value.            |
| `size`                                           | `small \| medium \| large` | `medium` | Reflected. An invalid value falls back to `medium`. |
| `required`, `disabled`, `invalid`                | `boolean`                  | `false`  | Reflected.                                          |
| `autocomplete`                                   | `string`                   | —        | Forwarded.                                          |
| `hint`, `error`, `invalid-message`, `aria-label` | `string`                   | —        | As in `au-input`.                                   |

- **Method:** `setFocus(options?: FocusOptions): Promise<void>`.
- **Events:** the native `input` (composed, retargeted to the host) and one forwarded host `change`.
- **Light-DOM content:** `<option>` and `<optgroup>` children. They are not a slot; they are data.
- **Parts:** `label`, `control`, `chevron`, `hint`, `error`.
- **CSS custom properties:** `--aurora-select-{background,border,border-hover,border-focus,border-invalid,radius,color,font-family,label-color,hint-color,error-color,required-color,chevron-color,disabled-background,disabled-opacity,focus-ring,transition-duration}`.
- **Constants:** `SELECT_SIZES` and `isSelectSize`.

**Non-goals:**

- `multiple`.
- The native `size` attribute (rows).
- An `options` JavaScript property.
- A `placeholder` prop (Q3). Consumers write `<option value="">Choose…</option>`.
- Customizable select (`appearance: base-select`) and a custom combobox (deferred by the roadmap).
- Rich option content, which is not representable in a native `<option>`.

### Acceptance criteria

The fixture is an `au-select` with `label="Country"` and the options `<option value="">Choose…</option>`, `<option value="de">Germany</option>`, `<option value="fr" disabled>France</option>`, and `<optgroup label="Other"><option>Italy</option></optgroup>`.

| ID              | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                  |
| --------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-2.S1         | spec  | Given the fixture, When rendered, Then the shadow `select[part=control]` contains 3 top-level options plus 1 `optgroup` with `label="Other"` and an option whose value is `Italy`. `France` has `disabled`. The host has no `<slot>` in its shadow root.                                                                             |
| AC-2.S2         | spec  | Given `label`, `hint` and `required`, Then `label[for]` equals the select `id`, `aria-describedby` contains the hint ID, the select has `required`, and the `*` is `aria-hidden`. Given `error`, Then `aria-invalid="true"` and the error ID are set.                                                                                |
| AC-2.S3         | spec  | Given no `value` and `<option value="de" selected>`, Then the host `value` is `'de'`. Given `value="it"` that matches no option, Then the host `value` is `''` after render. Given neither, Then it is the first non-disabled option's value (`''`).                                                                                 |
| AC-2.S4         | spec  | Given `size="huge"`, Then the medium size class applies. Given `disabled`, Then the select has `disabled`. Given `autocomplete="country"`, Then it is forwarded.                                                                                                                                                                     |
| AC-2.S5         | spec  | Given a native `change` on the inner select after its value changed to `de`, Then the host `value` is `'de'` and exactly one composed host `change` fires with `target === host`.                                                                                                                                                    |
| AC-2.S6         | spec  | Given an option appended to the host after first render, or an option's text changed, When the mutation observer callback has run, Then the shadow select reflects it. Await the observer flush. Given a change to an attribute of the host itself (for example `hint`), Then no option re-read happens (the reader is called once). |
| AC-2.S7         | spec  | Given `name="country"` and `value="de"`, Then the last recorded `setFormValue` is `('de')`. Given `disabled`, Then it is `(null)`. Given `invalid invalid-message="Bitte wählen."`, Then the recorded message is `'Bitte wählen.'` with `customError: true`.                                                                         |
| AC-2.S8         | spec  | Given no `label` but `aria-label`, Then the select has `aria-label`. Given both, Then it is omitted.                                                                                                                                                                                                                                 |
| AC-2.S9         | e2e   | Given `Forms/Select › Playground`, When the user calls `selectOption('de')` on `getByLabel('Country')`, Then the host `value` is `'de'` and the composed `input` and one host `change` reach a document listener.                                                                                                                    |
| AC-2.S10        | e2e   | Given the Playground, Then `getByRole('option', { name: 'France' })` is disabled. When `selectOption('fr')` is attempted with a short timeout, Then it fails and the host `value` is unchanged. Keyboard navigation inside the open picker is native and is not asserted.                                                            |
| AC-2.S11        | e2e   | Given the form section of `Forms/Select › Usage` with a selection of `de`, When submitted, Then `FormData.get('country') === 'de'`. A disabled select and one inside a disabled fieldset are absent.                                                                                                                                 |
| AC-2.S12        | e2e   | Given an option with `selected` (`de`) and the user choosing `Italy`, When the form is reset, Then the value is `de` and no `change` fires.                                                                                                                                                                                          |
| AC-2.S13        | e2e   | Given `required` with the placeholder option selected, Then `form.checkValidity()` returns `false`. After choosing `de`, Then it returns `true`. After a failed submit, `aria-invalid="true"` is set.                                                                                                                                |
| AC-2.S14        | e2e   | Given Tab from a preceding element, Then focus is in the select. `setFocus()` focuses it, and `document.activeElement` is the host.                                                                                                                                                                                                  |
| AC-2.S15        | e2e   | Given the `groups` section of `Forms/Select › Usage`, Then `getByRole('combobox', { name: 'Destination' })` exists and its options include the group's options. The light-DOM `<option>`s are not exposed a second time in the accessibility tree.                                                                                   |
| AC-2.S16        | e2e   | Given the static restore fixture, the user selecting `Italy`, and history navigation, Then `Italy` is selected again. Same stop-and-report rule as AC-4.17.                                                                                                                                                                          |
| AC-2.S17        | e2e   | Given `dir="rtl"` on a wrapper, Then the bounding box of `[part=chevron]` lies in the left half of `[part=control]`. In LTR it lies in the right half.                                                                                                                                                                               |
| AC-2.ST1 to ST6 | e2e   | Common criteria T1 to T6. T3: under forced colors, the select border uses `FieldText` (`Mark` when invalid, with a thicker border as the non-color cue), and the chevron uses `ButtonText`. T4 checks the border and box-shadow transitions.                                                                                         |

### Executer tasks (Box 3)

1. Write the README contract, constants and types, and the `./forms/au-select` export.
2. Write specs AC-2.S1 to S8. Done when RED.
3. Implement `internal/read-select-options.ts`, `au-select.tsx` and the SCSS, based on the `au-input` styles. Done when GREEN.
4. Write the stories `Playground`, `Variants` (with an RTL example) and `Usage` (with `size`, `states`, `groups`, `direction` and `form` sections), then e2e AC-2.S9 to S17 and ST1 to ST6 in `tests/e2e/select.spec.ts`. Done when RED, then GREEN.
5. Add catalog entries, tick the roadmap box and the Step 2 heading boxes. Done when `npm run check` passes. Commit on `feat/step-2-grouped-form-controls`.

---

## Theming (all three components)

- Theming is the same as in Step 1. Component tokens fall back to the global semantic tokens (`--aurora-color-surface`, `-border`, `-primary`, `-primary-contrast`, `-focus`, `-danger`, `-text`, `-text-muted`, `-surface-muted`) and then to a literal.
- There are no per-theme component entries. Default, dark, glass and minimal work through the semantic tokens.
- Forced colors use system colors:
  - `FieldText` for borders.
  - `Highlight` / `HighlightText` for the checked state.
  - `Mark` for invalid.
  - `GrayText` for disabled.
  - `interactions.focus-ring` for focus.
- `prefers-reduced-motion: reduce` sets every transition to `0ms`.
- All three use logical properties, so RTL needs no special cases.

## Open questions

- **Q1.** Should Space on an already-checked radio do nothing? This spec says yes, matching native. And should Enter inside a radio group submit the form, as native radios do implicitly? This spec says no, consistent with Step 1 Q2.
- **Q2.** The reset target is the initial value for both the group and the select, captured after the children are known. For the select this differs from native reset when a `value` attribute and a `selected` option disagree: native reset uses `selected`, while this spec uses `value`. Should there be a `default-value` prop for parity with `au-input`?
- **Q3.** Should `au-select` get a `placeholder` prop that renders a leading `<option value="">`? Today consumers write it themselves, and `required` works natively with it.
- **Q4.** Should `au-radio-group` register `au-radio` for consumers, for example by importing its module from the group entrypoint? Today both must be imported. Stencil only auto-defines components used in `render()`.
- **Q5.** Is it acceptable that radio items lose focus when the focused item becomes disabled? Removing `tabindex` moves focus to `body`. The alternative is to move focus to the new tab stop, at the risk of an unexpected focus move.
- **Q6.** Should `au-tabs` (Step 5) keep disabled tabs focusable, as APG allows? The helper supports this through `isSkipped`, but the convention's default is to skip them.
