# Phase 5, Step 1: Form foundation (spec)

Status: specified, not implemented. Scope: the six boxes of "Step 1 — Form foundation" in `docs/ROADMAP.md`, in order. Each box is built, tested and kept green (`npm run check`) before the next one starts.

Test levels:

- **unit**: `*.unit.ts`, Vitest node environment, pure functions.
- **spec**: `*.spec.tsx`, `@stencil/vitest` plus happy-dom and the `attachInternals` shim.
- **e2e**: Playwright in Chromium against a Storybook story.

Form behavior (FormData, submit, reset, constraint validation, fieldset disabling, state restore) is **e2e only**. The happy-dom shim does not simulate it (`docs/TESTING.md`).

Test names follow `Given <component>` / `When ..., Then ...`. Prefix each `it`/`test` title with its AC ID, for example `AC-1.3 When ..., Then ...`.

## Cross-cutting decisions

| #   | Decision                                                                                                                                                                                                                                                                              | Reason                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Form logic is shared through a **controller object plus pure functions** in `src/shared/form-control/`. There is no base class and no mixin.                                                                                                                                          | Stencil compiles decorators per class, so inherited `@Prop`/`@State`/lifecycle members are fragile. `check-component-outputs` requires the decorated module to export exactly one class. |
| D2  | Each component keeps every `@State` it owns (`formDisabled`, `nativeInvalid`, `hasInteracted`, `focused`) and the three form callbacks (`formDisabledCallback`, `formResetCallback`, `formStateRestoreCallback`). The callbacks set component state, then delegate to the controller. | Reactivity stays visible to Stencil. The controller holds no reactive state and never calls back into the component.                                                                     |
| D3  | The controller is constructed with a getter, `new FormControlController(() => this.internals)`, never with the `internals` value itself.                                                                                                                                              | When `@AttachInternals` is assigned in lazy builds is not part of Stencil's public contract.                                                                                             |
| D4  | `sync(snapshot)` takes a snapshot and returns a result. The component passes its current facts and receives `{ nativeInvalid }`.                                                                                                                                                      | The helper is easy to test as a unit and has no hidden coupling.                                                                                                                         |
| D5  | The helper is **internal**: it gets no package export. The public surface (props, events, form-value semantics) is the part that is hard to reverse, so each new component's README is its contract.                                                                                  | Keeps refactors cheap.                                                                                                                                                                   |
| D6  | Native platform first. `au-button` keeps its native `<button>`. `au-textarea` wraps `<textarea>`. `au-checkbox` and `au-switch` wrap `<input type="checkbox">`; the switch adds `role="switch"`. Every component is `shadow: true` and `formAssociated: true`.                        | Native keyboard, focus, label, validity and accessibility-tree semantics.                                                                                                                |
| D7  | `src/domains/dependencies.json` stays **unchanged**. All new components are in `forms`, `au-button` stays in `actions`, and `src/shared` is not a domain edge.                                                                                                                        | `check-architecture.mjs` already allows `components → shared` and forbids `shared → components`.                                                                                         |

---

## Box 1: `au-button` `type="submit"` / `type="reset"` in ancestor forms

### Design

- `@Component({ ..., formAssociated: true })` plus `@AttachInternals() internals!: ElementInternals`, and `@Element() host`.
- New prop: `@Prop({ reflect: true }) form?: string`. The browser resolves the form owner natively from the host's `form` content attribute.
- New state: `@State() formDisabled = false`, set by `formDisabledCallback(disabled)`. This fires for a disabled ancestor fieldset **and** for the host's own `disabled` attribute.
- The inner native `<button>` is disabled when `disabled || loading || formDisabled`.
- The inner `type` attribute keeps reflecting `safeType`. Existing specs assert `type="button"`, and the attribute has no effect inside the shadow root because that tree has no form.
- Activation goes through an `onClick` handler on the inner native button:
  1. If `safeType === 'button'` or `internals.form` is `null`, do nothing.
  2. Otherwise, wait one task (`setTimeout(..., 0)`) so every ancestor listener has run. Then, if `event.defaultPrevented`, do nothing.
  3. Otherwise call `form.requestSubmit()` for `submit`, or `form.reset()` for `reset`. Use the form captured at click time.
- The decision depends on the state at activation time. A consumer that sets `loading = true` inside its `click` listener still gets the submission. Disabled or loading buttons never fire `click`, so they never submit or reset.
- `requestSubmit()` runs constraint validation and fires a cancelable `submit` event, natively. Call it **without a submitter**: `requestSubmit(host)` throws `TypeError` because a custom element is not a submit button.
- No `setFormValue` call. The button contributes nothing to `FormData`.
- No new events. The native `click` contract is unchanged.

### Non-goals

- Submitter `name`/`value` (and `formaction`, `formmethod`, `formnovalidate`, `formtarget`). `SubmitEvent.submitter` is `null`. See open question Q1.
- Implicit submission when Enter is pressed in an `au-input` (open question Q2).

### Acceptance criteria

| ID      | Level | Given / When / Then                                                                                                                                                                                                                            |
| ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1.1  | spec  | Given `au-button`, When rendered, Then the host is form-associated (`AuButton` component metadata / `customElements.get('au-button').formAssociated === true`) and the inner button still has `type="button"` by default.                      |
| AC-1.2  | spec  | Given `au-button` with `form="external"`, When rendered, Then the host reflects `form="external"`.                                                                                                                                             |
| AC-1.3  | e2e   | Given the form section of story `Actions/Button › Usage` with a form containing a valid `au-input name="email"` and `<au-button type="submit">`, When the button is clicked, Then exactly one `submit` event fires and `FormData` has `email`. |
| AC-1.4  | e2e   | Given that story, When the submit button is focused and Enter is pressed, and separately when Space is pressed, Then one `submit` event fires each time.                                                                                       |
| AC-1.5  | e2e   | Given that story, When submitted, Then `SubmitEvent.submitter` is `null`, the button adds no entry to `FormData`, and no exception is logged to the console. This documents the non-goal.                                                      |
| AC-1.6  | e2e   | Given a form with a required, empty `au-input` and a submit `au-button`, When the button is clicked, Then no `submit` event fires and the input shows `aria-invalid="true"`.                                                                   |
| AC-1.7  | e2e   | Given an `au-input` whose `default-value` is `person@example.com` and that was edited, When `<au-button type="reset">` is clicked, Then the input value returns to `person@example.com` and one `reset` event fires on the form.               |
| AC-1.8  | e2e   | Given a consumer `click` listener on an ancestor that calls `preventDefault()`, When the submit (or reset) button is clicked, Then no `submit` (or `reset`) event fires.                                                                       |
| AC-1.9  | e2e   | Given a `submit` listener that calls `preventDefault()`, When the submit button is clicked, Then the page does not navigate and the listener ran once.                                                                                         |
| AC-1.10 | e2e   | Given a submit `au-button` with `disabled`, or with `loading`, When it is clicked, Then no `submit` event fires.                                                                                                                               |
| AC-1.11 | e2e   | Given a submit `au-button` inside a `<fieldset disabled>`, When it is clicked, Then the inner button is disabled and no `submit` event fires. When the fieldset is enabled again, Then a click submits.                                        |
| AC-1.12 | e2e   | Given `<au-button type="submit" form="external">` outside `<form id="external">`, When clicked, Then that form fires `submit`.                                                                                                                 |
| AC-1.13 | e2e   | Given `type="button"` (default) or an invalid `type`, inside a form, When clicked, Then neither `submit` nor `reset` fires.                                                                                                                    |
| AC-1.14 | e2e   | Given an `au-button` with no form owner and `type="submit"`, When clicked, Then nothing throws and `click` still reaches listeners.                                                                                                            |
| AC-1.15 | e2e   | Regression: all existing `au-button` specs and e2e tests (disabled/loading click suppression, `click` composed and retargeted, token override, axe) pass unchanged.                                                                            |
| AC-1.16 | e2e   | Given the form section of the `Usage` story, When axe runs, Then it reports no serious or critical violations.                                                                                                                                 |

### Docs

- In the `au-button` README, replace the "not yet implemented" caveat with a **Form behavior** section. It covers submit and reset, the `form` attribute, fieldset disabling, cancelation, the null submitter, and the non-goals.
- Add `form` to the props table.

### Executer tasks (Box 1)

1. Add the form section to the `Usage` story in `au-button.stories.ts` (originally a separate `Form Associated` story, folded into `Usage` by the story convention). It needs a form with `au-input`, a submit and a reset `au-button`, an `<output>` that logs events, an external-form case and a disabled-fieldset case. Done when it renders in Storybook.
2. Write AC-1.1, 1.2 (spec) and AC-1.3 to 1.16 (e2e, in `tests/e2e/button-form.spec.ts` or the existing `au-button` describe block). Done when they are RED for the right reason.
3. Implement the design. Done when everything is GREEN and the existing button tests are untouched.
4. Update the `au-button` README and tick roadmap Step 1 box 1 and the Phase 4 item "Implement and browser-test form-associated `au-button`…". Done when `npm run check` passes.

---

## Box 2: Shared form-control helper (extracted from `au-input`)

### Module layout (internal, not exported from the package)

```text
src/shared/form-control/
├── README.md                     # internal contract, consumers, invariants
├── index.ts                      # internal barrel used by components
├── control-id.ts                 # createControlId(prefix) → `aurora-${prefix}-${n}`; controlDescriptionIds(id) → { hint, error }
├── described-by.ts               # joinIdRefs(...ids: (string|undefined)[]) → string | undefined
├── attributes.ts                 # omitUndefinedAttributes (moved verbatim from au-input); syncSpellcheckAttribute(el, value)
├── initial-value.ts              # resolveInitialValue(host, value, defaultValue): string
├── restore.ts                    # restoredText(state): string | undefined; restoredChecked(state): boolean | undefined
├── host-events.ts                # dispatchHostChange(host): dispatches composed, bubbling `change` via host.ownerDocument constructor
├── validation-message.ts         # (Box 3) DEFAULT_VALIDATION_MESSAGE, resolveValidationMessage(...)
└── form-control-controller.ts    # FormControlController
```

Unit tests go in `tests/shared/form-control/*.unit.ts`. The Vitest `unit` project only includes `tests/**/*.unit.{ts,tsx}`, and the `component` project only includes `src/components/**/tests/**/*.spec.{ts,tsx}`. Any DOM-dependent shared test, such as AC-2.12, goes in a **new** spec file, `src/components/forms/au-input/tests/form-control.spec.tsx`. `au-input.spec.tsx` itself must stay byte-identical (AC-2.13). Do not change `vitest.config.mts`.

### Controller contract (exact)

```ts
export type ConstraintTarget = HTMLElement & {
  readonly validity: ValidityState;
  readonly validationMessage: string;
};

export interface FormControlSnapshot {
  /** Value to submit; `null` = contribute nothing. */
  value: string | null;
  /** Restore state passed as setFormValue's 2nd argument (checkables). Omit for text controls. */
  state?: string;
  /** disabled || formDisabled */
  disabled: boolean;
  /** Barred from constraint validation (readonly text controls). */
  barred: boolean;
  /** invalid || error present */
  customInvalid: boolean;
  error?: string;
  invalidMessage?: string; // Box 3
  target?: ConstraintTarget;
}

export interface FormControlSyncResult {
  /** undefined = leave the component's nativeInvalid unchanged. */
  nativeInvalid: boolean | undefined;
}

export class FormControlController {
  constructor(getInternals: () => ElementInternals | undefined);
  sync(snapshot: FormControlSnapshot): FormControlSyncResult;
}
```

`sync` must reproduce `au-input.syncFormState` exactly:

1. No internals: return `{ nativeInvalid: undefined }`.
2. Call `setFormValue(disabled ? null : value)`. When `state` is defined, call `setFormValue(disabled ? null : value, state)` instead.
3. No target, or `setValidity` is not a function: return `undefined`.
4. `disabled || barred`: call `setValidity({})` and return `false`.
5. `customInvalid`: call `setValidity({...all ten native flags from target.validity, customError: true}, message, target)` and return `false`. `message` comes from `resolveValidationMessage` (Box 3). Until Box 3, it is `error || target.validationMessage || 'Please check this field.'`.
6. `target.validity.valid`: call `setValidity({})` and return `false`.
7. Otherwise call `setValidity(target.validity, target.validationMessage, target)` and return `true`.

`au-input` after the refactor:

- Its public API, rendered DOM, IDs (`aurora-input-N`, `-hint`, `-error`), events and parts stay identical.
- `componentWillLoad` uses `resolveInitialValue`.
- `syncFormState` becomes a thin wrapper that builds the snapshot, calls `controller.sync` and applies `nativeInvalid` when it is not `undefined`.
- `formStateRestoreCallback` uses `restoredText`, and `handleChange` uses `dispatchHostChange`.

Also update `src/shared/README.md`. Add a sentence that `form-control/` is admitted because there are four form-associated consumers. That is the roadmap decision recorded in `COMPONENT_CATALOG.md` ("form-value utilities").

### Acceptance criteria

| ID      | Level | Given / When / Then                                                                                                                                                                                                                           |
| ------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-2.1  | unit  | Given `createControlId('input')` called twice, Then both IDs match `/^aurora-input-\d+$/` and differ.                                                                                                                                         |
| AC-2.2  | unit  | Given `joinIdRefs('a', undefined, 'b')`, Then it returns `'a b'`. Given only `undefined` values, Then it returns `undefined`.                                                                                                                 |
| AC-2.3  | unit  | Given `omitUndefinedAttributes({a: undefined, b: false, c: 0, d: '', e: null})`, Then only `a` is removed.                                                                                                                                    |
| AC-2.4  | unit  | Given `resolveInitialValue`: When the host has no `value` attribute, `value` is empty and `defaultValue` is defined, Then it returns `defaultValue`. When the host has the `value` attribute or a non-empty `value`, Then it returns `value`. |
| AC-2.5  | unit  | Given `restoredText`, When the state is a string, Then it returns that string. When the state is a `File`, `FormData` or `null`, Then it returns `undefined`.                                                                                 |
| AC-2.6  | unit  | Given a controller whose getter returns `undefined`, When `sync` runs, Then it returns `{ nativeInvalid: undefined }` and does not throw.                                                                                                     |
| AC-2.7  | unit  | Given fake internals and `disabled: true`, When `sync` runs, Then `setFormValue(null)` and `setValidity({})` are called and the result is `false`.                                                                                            |
| AC-2.8  | unit  | Given `barred: true`, When `sync` runs, Then the value is submitted, `setValidity({})` is called and the result is `false`.                                                                                                                   |
| AC-2.9  | unit  | Given `customInvalid: true` and `error: 'Bad'`, When `sync` runs, Then `setValidity` receives `customError: true`, the target's native flags, the message `'Bad'` and the target as anchor. The result is `false`.                            |
| AC-2.10 | unit  | Given a target with `validity.valid === false` and `customInvalid: false`, When `sync` runs, Then `setValidity(target.validity, target.validationMessage, target)` is called and the result is `true`.                                        |
| AC-2.11 | unit  | Given a snapshot with `state: 'checked'`, When `sync` runs, Then `setFormValue(value, 'checked')` is called.                                                                                                                                  |
| AC-2.12 | spec  | Given a rendered host and a `change` listener, When `dispatchHostChange(host)` runs, Then one event fires with `bubbles` and `composed` true and `target === host`. It lives in `form-control.spec.tsx`.                                      |
| AC-2.13 | spec  | Regression: every existing `au-input.spec.tsx` test passes **without modification**.                                                                                                                                                          |
| AC-2.14 | e2e   | Regression: every existing `tests/e2e/input.spec.ts` test passes **without modification**.                                                                                                                                                    |

### Executer tasks (Box 2)

1. Write unit tests AC-2.1 to 2.12 against the not-yet-existing modules. Done when they are RED because the import fails.
2. Create the modules. Done when AC-2.1 to 2.12 are GREEN.
3. Refactor `au-input` onto the helper. Done when AC-2.13 and 2.14 are GREEN, the spec file is unchanged (`git diff` empty), and `grep -n "inputSequence\|function omitUndefinedAttributes\|patternMismatch" src/components/forms/au-input/au-input.tsx` returns nothing.
4. Update `src/shared/README.md`, add `src/shared/form-control/README.md` and tick box 2. Done when `npm run check` passes, including `check:architecture`.

---

## Box 3: Overridable validation fallback message

### Design

- New public prop on every helper consumer (`au-input`, `au-textarea`, `au-checkbox`, `au-switch`): `@Prop({ attribute: 'invalid-message' }) invalidMessage?: string`.
- It is deliberately **not** named `validationMessage`. That name is the conventional read-only getter of form controls and form-associated custom elements, and a future exposure of it would collide.
- Pure resolver in `validation-message.ts`:

  ```ts
  export const DEFAULT_VALIDATION_MESSAGE = 'Please check this field.';
  export function resolveValidationMessage(input: {
    error?: string;
    nativeMessage?: string;
    invalidMessage?: string;
  }): string;
  ```

  Precedence: trimmed `error` > `nativeMessage` (browser-localized) > trimmed `invalidMessage` > `DEFAULT_VALIDATION_MESSAGE`. Blank or whitespace-only values are skipped.

- The message is used only on the custom-invalid path (step 5 of `sync`). Native constraint failures without a custom state keep the browser's localized message.
- It is visual-neutral: `invalid-message` is **not** rendered. Visible text remains the `error` prop's job, and the README says so.
- There is no global/default setter in this step (open question Q3).

### Acceptance criteria

| ID     | Level | Given / When / Then                                                                                                                                                                                                                                                                                 |
| ------ | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-3.1 | unit  | Given `error: 'E'`, `nativeMessage: 'N'` and `invalidMessage: 'I'`, Then the result is `'E'`.                                                                                                                                                                                                       |
| AC-3.2 | unit  | Given `error` blank, `nativeMessage: 'N'` and `invalidMessage: 'I'`, Then the result is `'N'`.                                                                                                                                                                                                      |
| AC-3.3 | unit  | Given `error` and `nativeMessage` empty and `invalidMessage: ' Bitte prüfen. '`, Then the result is `'Bitte prüfen.'`.                                                                                                                                                                              |
| AC-3.4 | unit  | Given all three empty or whitespace, Then the result is `'Please check this field.'`.                                                                                                                                                                                                               |
| AC-3.5 | spec  | Given `au-input invalid invalid-message="Bitte prüfen."` with a valid native value, When rendered, Then the last `setValidity` call on its internals has message `'Bitte prüfen.'` and `customError: true`. The shim records calls (see the task below). Nothing is rendered for `invalid-message`. |
| AC-3.6 | spec  | Given `au-input invalid error="Visible" invalid-message="Hidden"`, Then the recorded message is `'Visible'`.                                                                                                                                                                                        |
| AC-3.7 | e2e   | Given `au-input invalid invalid-message="Bitte prüfen."` in a form, When `form.checkValidity()` runs, Then it returns `false`. When the host's `invalid` attribute is removed, Then it returns `true`.                                                                                              |

### Executer tasks (Box 3)

1. Extend `tests/helpers/form-associated-custom-elements.ts`. Record `setValidity`/`setFormValue` calls and export `getTestInternals(host)`, which returns the recorded calls. It stays test-only and must not simulate validation. Update the shim paragraph in `docs/TESTING.md`.
2. Write AC-3.1 to 3.7 (RED). Implement the resolver, wire it into `sync`, and add the `invalidMessage` prop to `au-input` (props table, types, README) (GREEN).
3. Tick box 3. Done when `npm run check` passes.

---

## Boxes 4 to 6: shared requirements for new form components

These apply to `au-textarea`, `au-checkbox` and `au-switch`.

**Files.** Each component gets the full directory per `COMPONENT_CONVENTIONS.md`: `.tsx` (exports only the class), `.scss`, `.constants.ts`, `.types.ts`, `index.ts`, `README.md`, `tests/<tag>.spec.tsx` and `stories/<tag>.stories.ts`.

**Wiring.** For each component, all of the following:

1. Hand-add `"./forms/<tag>": { "types": "./dist/types/components/forms/<tag>/<tag>.d.ts", "import": "./dist/components/<tag>.js" }` to `package.json` `exports`. `generate-component-exports.mjs` only rewrites existing entries. Storybook registration is generated from these entries, so never edit `.storybook/register-components.mjs` by hand.
2. Add a "Implemented forms components" entry to `docs/COMPONENT_CATALOG.md`.
3. Do **not** add a `./forms/<tag>/constants` sidecar export unless open question Q5 is answered yes. `au-input` has none.
4. Leave `dependencies.json` unchanged.
5. No checker script changes are expected. `check-storybook.mjs`, `check-styles.mjs` and `check-package.mjs` hard-code no component lists, and `check-architecture.mjs` / `check-component-outputs.mjs` discover components from the file system. If a check fails anyway, stop and report rather than editing a checker.

**Theming.**

- Component tokens are `--aurora-<name>-*`, and each falls back to the global semantic tokens (`--aurora-color-surface`, `-border`, `-primary`, `-primary-contrast`, `-focus`, `-danger`, `-text`, `-text-muted`, `-surface-muted`) and then to a literal, following the `au-input.scss` pattern.
- No per-theme component entries are needed: themes only redefine semantic tokens under `[data-aurora-theme]`.

**Forced colors.** Use system colors:

- Borders use `FieldText` / `ButtonText`.
- Checked indicators use `Highlight` with a `HighlightText` mark.
- Invalid state uses `Mark`.
- Focus uses `interactions.focus-ring`.
- Checked versus unchecked must not depend on color alone. That means a check glyph, a thumb position, and a dash for indeterminate.

**Reduced motion.** Under `prefers-reduced-motion: reduce`, every transition duration is `0ms`.

**Common acceptance criteria per component.** Here `<C>` is the component and `<S>` its story title.

| ID      | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                   |
| ------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-x.T1 | e2e   | Given `<S> › Playground`, When `data-aurora-theme` is set on `<html>` to each of `default`, `dark`, `glass` and `minimal`, Then the control's computed border color equals the computed `border-color` of a probe element styled `border: 1px solid var(--aurora-color-border)` under the same theme. Compare computed colors, not raw token strings. |
| AC-x.T2 | e2e   | Given a consumer sets `--aurora-<name>-border: rgb(1, 2, 3)` on the host, Then the native control or its visual indicator inside Shadow DOM computes that color.                                                                                                                                                                                      |
| AC-x.T3 | e2e   | Given `page.emulateMedia({ forcedColors: 'active' })`, When the control is checked (or invalid, for the textarea), Then the indicator or border computes a system-color value and the state stays distinguishable through a non-color cue (a visible check, dash or thumb offset).                                                                    |
| AC-x.T4 | e2e   | Given `page.emulateMedia({ reducedMotion: 'reduce' })`, When the state toggles, Then the computed `transition-duration` of the animated parts is `0s`.                                                                                                                                                                                                |
| AC-x.T5 | e2e   | Given `<S> › Playground` and `<S> › States`, When axe runs, Then it reports no serious or critical violations, and the expected control is asserted present first.                                                                                                                                                                                    |
| AC-x.T6 | e2e   | Given the form section of `<S> › Usage`, When the disabled fieldset is re-enabled, Then the control becomes enabled.                                                                                                                                                                                                                                  |

Each component instantiates these as `AC-4.T1…`, `AC-5.T1…` and `AC-6.T1…`.

**Stories (titles are stable; e2e depends on them):**

- `Playground`
- `Variants` (originally `States`): default, with hint, required, disabled, invalid with error, plus readonly for the textarea, and checked/indeterminate for the checkbox.
- `Usage`: a form-association section (originally the `Form Associated` story) with submit/reset `au-button`s, an `<output>`, a disabled control and a disabled fieldset, next to the other numbered sections. Every component has exactly `Playground`, `Variants` and `Usage` (see `docs/COMPONENT_CONVENTIONS.md`).
- Additional stories are listed per component below.

---

## Box 4: `au-textarea` (forms)

### Public API

| Prop / attribute                  | Type                                     | Default    | Notes                                                                                      |
| --------------------------------- | ---------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `name`                            | `string`                                 | —          | reflect                                                                                    |
| `label`                           | `string`                                 | —          | native `<label for>` in the same shadow tree                                               |
| `value`                           | `string`                                 | `''`       | mutable                                                                                    |
| `default-value` (`defaultValue`)  | `string`                                 | —          | same rules as `au-input` (`resolveInitialValue`); reset target                             |
| `placeholder`                     | `string`                                 | —          |                                                                                            |
| `rows`                            | `number`                                 | `3`        | a value that is not a positive integer falls back to `3`                                   |
| `resize`                          | `none \| vertical \| horizontal \| both` | `vertical` | reflect; an invalid value falls back to `vertical`; applied as CSS `resize` on the control |
| `size`                            | `small \| medium \| large`               | `medium`   | reflect; an invalid value falls back to `medium`                                           |
| `required`, `disabled`, `invalid` | `boolean`                                | `false`    | reflect                                                                                    |
| `readonly` (`readOnly`)           | `boolean`                                | `false`    | reflect; still submitted, barred from validation                                           |
| `minlength`, `maxlength`          | `number`                                 | —          | forwarded                                                                                  |
| `autocomplete`                    | `string`                                 | —          | forwarded                                                                                  |
| `spellcheck`                      | `boolean`                                | —          | enumerated `"true"` / `"false"` (shared `syncSpellcheckAttribute`)                         |
| `hint`, `error`                   | `string`                                 | —          | `aria-describedby`; error has `aria-live="polite"`                                         |
| `invalid-message`                 | `string`                                 | —          | Box 3                                                                                      |
| `form`                            | `string`                                 | —          | reflect                                                                                    |
| `aria-label`                      | `string`                                 | —          | used only without `label`                                                                  |

- **Method:** `setFocus(options?: FocusOptions): Promise<void>`.
- **Events:** the native `input` (composed, retargeted to the host) and one forwarded host `change`, as in `au-input`.
- **Slots:** none. Prefix and suffix adornments are a non-goal.
- **Parts:** `label`, `control` (the native textarea), `hint`, `error`.
- **CSS custom properties:** `--aurora-textarea-{background,border,border-hover,border-focus,border-invalid,radius,color,placeholder-color,font-family,label-color,hint-color,error-color,required-color,disabled-background,disabled-opacity,readonly-background,focus-ring,transition-duration,min-height}`.
- **IDs:** `createControlId('textarea')`.
- **Constants:** `TEXTAREA_SIZES`, `TEXTAREA_RESIZE`, `TEXTAREA_DEFAULT_ROWS`, `isTextareaSize` and `isTextareaResize` in `au-textarea.constants.ts`.

**Non-goals:** auto-grow, a character counter, `cols`, `wrap`, `dirname`.

### Acceptance criteria

| ID            | Level | Given / When / Then                                                                                                                                                                                                                                                                                |
| ------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-4.1        | spec  | Given defaults, Then a native `textarea` with `rows="3"`, the class/style resize `vertical` and size `medium` renders, and its value is `''`.                                                                                                                                                      |
| AC-4.2        | spec  | Given `rows=6` and `resize="both"`, Then `rows="6"` and resize `both` apply. Given `rows=0`, `rows=-2` or `rows="abc"`, and `resize="diagonal"`, Then `rows="3"` and `vertical` apply.                                                                                                             |
| AC-4.3        | spec  | Given `label`, `hint` and `required`, Then `label[for]` equals the textarea `id`, `aria-describedby` contains the hint id, the textarea has `required`, and the `*` marker is `aria-hidden`.                                                                                                       |
| AC-4.4        | spec  | Given `error`, Then `aria-invalid="true"` is set and `aria-describedby` contains the error id.                                                                                                                                                                                                     |
| AC-4.5        | spec  | Given `disabled`, Then the textarea has the `disabled` attribute. Given `readonly`, Then it has `readonly` and is not disabled.                                                                                                                                                                    |
| AC-4.6        | spec  | Given `minlength`, `maxlength`, `placeholder`, `autocomplete` and `spellcheck=false`, Then they are forwarded, and `spellcheck` is the literal `"false"`.                                                                                                                                          |
| AC-4.7        | spec  | Given `default-value` without `value`, Then the textarea shows the default. Given both, Then `value` wins.                                                                                                                                                                                         |
| AC-4.8        | spec  | Given a native `input` event after editing, Then the host `value` updates. Given a native `change`, Then exactly one composed host `change` fires with `target === host`.                                                                                                                          |
| AC-4.9        | spec  | Given no `label` but `aria-label`, Then the textarea has `aria-label`. Given both, Then `aria-label` is omitted.                                                                                                                                                                                   |
| AC-4.10       | e2e   | Given `Forms/Textarea › Playground`, When the user types, Then `getByLabel(label)` has the text and the host `value` matches. The native `input` event reaches the host composed.                                                                                                                  |
| AC-4.11       | e2e   | Given the form section of `Usage`, When submitted via `au-button type=submit`, Then `FormData` contains the named textarea value, including newlines, and the readonly value. Disabled and fieldset-disabled values are absent.                                                                    |
| AC-4.12       | e2e   | Given edited text, When `au-button type=reset` is clicked, Then the value returns to `default-value`.                                                                                                                                                                                              |
| AC-4.13       | e2e   | Given a required empty textarea, When `form.checkValidity()` runs, Then it returns `false`. After the user interacts, `aria-invalid="true"` is set.                                                                                                                                                |
| AC-4.14       | e2e   | Given `maxlength=5`, When typing 8 characters, Then the value length is 5.                                                                                                                                                                                                                         |
| AC-4.15       | e2e   | Given Tab from a preceding element, Then focus lands in the textarea. Given `setFocus()`, Then `document.activeElement` is the host and the textarea is focused in the shadow root. Enter inserts a newline and does not submit.                                                                   |
| AC-4.16       | e2e   | Given `resize="none"`, Then the computed `resize` of `::part(control)` is `none`. Given the default, Then it is `vertical`.                                                                                                                                                                        |
| AC-4.17       | e2e   | Given form state restore (page navigated away and back via `page.goBack()` with bfcache disabled), Then the edited value is restored. **If Chromium restore cannot be reproduced deterministically, the executer stops and reports (Q8). Do not use `fixme` or skip, and do not weaken the test.** |
| AC-4.T1 to T6 | e2e   | Common criteria (theme, token override, forced colors, reduced motion, axe, fieldset).                                                                                                                                                                                                             |

### Executer tasks (Box 4)

1. Write the README contract, constants and types, and the package.json export entry. Done when the README is complete before any `.tsx`.
2. Write the specs AC-4.1 to 4.9. Done when they are RED (the element is undefined or assertions fail).
3. Implement `au-textarea.tsx` on the shared helper, plus the SCSS. Done when the specs are GREEN.
4. Write the stories `Playground`, `Variants` and `Usage` (with `size`, `rows`, `resize`, `states` and `form` sections), then the e2e tests AC-4.10 to 4.17 and AC-4.T\* in `tests/e2e/textarea.spec.ts`. Done when they go RED and then GREEN.
5. Update the catalog and tick box 4. Done when `npm run check` passes.

---

## Box 5: `au-checkbox` (forms)

### Design

- The host is form-associated. Inside the shadow root:

  ```html
  <label part="label">
    <input type="checkbox" part="control">
    <span part="indicator" aria-hidden="true">
    <span part="text">
      <slot>label</slot>
    </span>
  </label>
  ```

  Hint and error follow, joined through `aria-describedby`.

- The native input stays the focusable, hit-testable element. It uses `appearance: none` or covers the indicator with `opacity: 0`. Either way, native Space toggling, label clicks and accessibility-tree `checkbox` semantics with the mixed state come for free.
- The `indeterminate` **property** is set on the native input from the prop after each render. When the user activates the control, the native behavior clears indeterminate, and the component sets `indeterminate = false` (mutable) in the `input`/`change` handling.
- Form value: `checked && !disabled ? value : null`, with state `'checked' | 'unchecked'`. It uses the shared `checkableFormValue(checked, value)` (in `src/shared/form-control/checkable.ts`) plus `sync`.
- Reset restores `checked` to the value captured in `componentWillLoad`. Indeterminate is **not** touched, mirroring native reset.
- Restore applies `restoredChecked(state)`.
- `required` uses native `valueMissing` when unchecked.

### Public API

| Prop / attribute                                 | Type      | Default | Notes                                                                            |
| ------------------------------------------------ | --------- | ------- | -------------------------------------------------------------------------------- |
| `checked`                                        | `boolean` | `false` | mutable, reflect                                                                 |
| `indeterminate`                                  | `boolean` | `false` | mutable, reflect; visual dash plus native mixed state; does not change `checked` |
| `value`                                          | `string`  | `'on'`  | empty string is allowed and submitted as `''`                                    |
| `name`, `form`                                   | `string`  | —       | reflect                                                                          |
| `label`                                          | `string`  | —       | used when the default slot is empty                                              |
| `required`, `disabled`, `invalid`                | `boolean` | `false` | reflect                                                                          |
| `hint`, `error`, `invalid-message`, `aria-label` | `string`  | —       | as `au-input`                                                                    |

- **Slot:** the default slot is rich label content, and it takes precedence over `label`.
- **Method:** `setFocus()`.
- **Events:** native `click` and `input` (composed); one forwarded host `change`.
- **Parts:** `label`, `control`, `indicator`, `text`, `hint`, `error`.
- **CSS custom properties:** `--aurora-checkbox-{size,radius,border,border-hover,border-invalid,background,checked-background,checked-color,label-color,hint-color,error-color,disabled-opacity,focus-ring,gap,transition-duration}`.
- **IDs:** `createControlId('checkbox')`.

**Non-goals:** `readonly` (native checkboxes ignore it), a tri-state cycling API, and group semantics (Step 2).

### Acceptance criteria

| ID            | Level | Given / When / Then                                                                                                                                                                                                                              |
| ------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-5.1        | spec  | Given defaults, Then a native `input[type=checkbox]` renders unchecked, the host `value` is `'on'`, and `[part=indicator]` has `aria-hidden="true"`.                                                                                             |
| AC-5.2        | spec  | Given `checked`, Then the native input has `checked` and the host reflects `checked`.                                                                                                                                                            |
| AC-5.3        | spec  | Given `indeterminate`, Then the host reflects the `indeterminate` attribute. The native property and the `mixed` state are verified only in e2e (AC-5.13). Add no test-only DOM markers.                                                         |
| AC-5.4        | spec  | Given `label="Accept"` and no slotted content, Then the label text renders. Given slotted content, Then the slot content is the label.                                                                                                           |
| AC-5.5        | spec  | Given `hint`/`error`, Then `aria-describedby` and `aria-invalid` are set as in `au-input`.                                                                                                                                                       |
| AC-5.6        | spec  | Given `disabled`, Then the native input has `disabled`. Given `required`, Then it has `required`.                                                                                                                                                |
| AC-5.7        | spec  | Given a native `change` dispatched on the inner input after its `checked` changed, Then the host `checked` mirrors it and exactly one composed host `change` fires.                                                                              |
| AC-5.8        | spec  | Given `checked` toggled through `setProps`, Then the recorded `setFormValue` value and state follow: `('on','checked')` when checked, `(null,'unchecked')` when unchecked. Uses the shim recorder from Box 3.                                    |
| AC-5.9        | e2e   | Given `Forms/Checkbox › Playground`, When the checkbox is focused and Space is pressed, Then `getByRole('checkbox', { name })` is checked and one host `change` fires. Press again: unchecked, two changes total.                                |
| AC-5.10       | e2e   | Given an unchecked checkbox, When its label text is clicked, Then it is checked and exactly one host `change` fires.                                                                                                                             |
| AC-5.11       | e2e   | Given the form section of `Usage` with `name="terms"` and `value="yes"` checked, and `name="news"` unchecked, When submitted, Then `FormData.get('terms') === 'yes'` and `FormData.has('news') === false`. With no `value`, the value is `'on'`. |
| AC-5.12       | e2e   | Given an initially unchecked checkbox that the user checked, When the form resets, Then it is unchecked. Given an initially checked one that the user unchecked, Then reset checks it again.                                                     |
| AC-5.13       | e2e   | Given `indeterminate`, Then `getByRole('checkbox')` reports `checked: 'mixed'`. When it is clicked, Then it is checked, the host `indeterminate` is `false` and the attribute is removed.                                                        |
| AC-5.14       | e2e   | Given `required` and unchecked, Then `form.checkValidity()` returns `false`. When checked, Then it returns `true`.                                                                                                                               |
| AC-5.15       | e2e   | Given `disabled`, When clicked or when Space is pressed, Then the state is unchanged, it is excluded from `FormData` and no `change` fires. Disabled-fieldset exclusion is covered too.                                                          |
| AC-5.16       | e2e   | Given Tab navigation, Then the checkbox receives focus and the focus ring is visible on `[part=indicator]` (non-`none` outline or box-shadow).                                                                                                   |
| AC-5.17       | e2e   | Given form state restore (as AC-4.17), Then the checked state is restored. Same stop-and-report rule (Q8).                                                                                                                                       |
| AC-5.T1 to T6 | e2e   | Common criteria.                                                                                                                                                                                                                                 |

### Executer tasks (Box 5)

1. Add the shared `checkable.ts` (`checkableFormValue`, plus `restoredChecked` if it is not yet in `restore.ts`) with unit tests:
   - `AC-5.U1`: given `checked: true` and value `'yes'`, the result is `{ value: 'yes', state: 'checked' }`.
   - `AC-5.U2`: given `checked: false`, the result is `{ value: null, state: 'unchecked' }`.
   - `AC-5.U3`: `restoredChecked('checked')` is `true`, `restoredChecked('unchecked')` is `false`, and any other input returns `undefined`.
     They go RED, then GREEN.
2. Write the README contract, constants and types, and the export entry.
3. Write the specs AC-5.1 to 5.8 (RED), then implement (GREEN).
4. Write the stories `Playground`, `Variants` (including indeterminate) and `Usage` (with `states`, `content`, `validation` and `form` sections), then the e2e tests AC-5.9 to 5.17 and T\* in `tests/e2e/checkbox.spec.ts`.
5. Update the catalog and tick box 5. Done when `npm run check` passes.

---

## Box 6: `au-switch` (forms)

### Design

- Same model and helper usage as `au-checkbox`.
- The native control is `<input type="checkbox" role="switch">`. The checked state is exposed **natively**, so the component does **not** set `aria-checked`. This is a deliberate deviation from the brief: ARIA in HTML says authors should not set `aria-checked` on a native checkbox, and it risks conflicting state and axe findings.
- Visual: a track and thumb (`aria-hidden`) driven by `:checked`. The thumb moves to the inline-end in both LTR and RTL by using logical properties.
- No `indeterminate`.

### Public API

The same as `au-checkbox`, minus `indeterminate`.

- **Parts:** `label`, `control`, `track`, `thumb`, `text`, `hint`, `error`.
- **CSS custom properties:** `--aurora-switch-{width,height,track-background,track-checked-background,track-border,thumb-background,thumb-size,label-color,hint-color,error-color,disabled-opacity,focus-ring,gap,transition-duration}`.
- **IDs:** `createControlId('switch')`.

**Non-goals:** indeterminate, `readonly`, on/off text inside the track, and immediate-action semantics (it stays a form value).

### Acceptance criteria

| ID            | Level | Given / When / Then                                                                                                                                                                                             |
| ------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6.1        | spec  | Given defaults, Then a native `input[type=checkbox][role=switch]` renders without an `aria-checked` attribute, the host `value` is `'on'`, and track and thumb are `aria-hidden`.                               |
| AC-6.2        | spec  | Given `checked`, Then the native input has `checked` and the host reflects it. Still no `aria-checked`.                                                                                                         |
| AC-6.3        | spec  | Given `indeterminate` set as an attribute, Then it has no effect: no mixed state and the native `indeterminate` property is not set.                                                                            |
| AC-6.4        | spec  | Label slot/prop, hint/error, disabled and required: same as AC-5.4 to 5.6.                                                                                                                                      |
| AC-6.5        | spec  | Change forwarding and `setFormValue` value/state: same as AC-5.7 and 5.8.                                                                                                                                       |
| AC-6.6        | e2e   | Given `Forms/Switch › Playground`, Then `getByRole('switch', { name })` exists with `checked: false`. When Space is pressed, Then `getByRole('switch', { checked: true })` matches and one host `change` fires. |
| AC-6.7        | e2e   | Given a label click, Then it toggles once with one `change`.                                                                                                                                                    |
| AC-6.8        | e2e   | `FormData` (checked only, default `'on'`), reset to the initial state, required validity, disabled and fieldset exclusion: same as AC-5.11, 5.12, 5.14 and 5.15.                                                |
| AC-6.9        | e2e   | Given `checked`, Then the thumb's computed inline offset differs from the unchecked state. With `dir="rtl"` on a wrapper, Then the direction is mirrored.                                                       |
| AC-6.10       | e2e   | Given Tab focus, Then the focus ring is visible on `[part=track]`.                                                                                                                                              |
| AC-6.T1 to T6 | e2e   | Common criteria. T3 requires the thumb position to be the non-color cue.                                                                                                                                        |

### Executer tasks (Box 6)

1. Write the README contract (stating the `aria-checked` rationale), constants and types, and the export entry.
2. Write the specs AC-6.1 to 6.5 (RED), then implement (GREEN).
3. Write the stories `Playground`, `Variants` and `Usage` (with `states`, `content`, `rtl` and `form` sections), then the e2e tests AC-6.6 to 6.10 and T\* in `tests/e2e/switch.spec.ts`.
4. Update the catalog and tick box 6. Done when `npm run check` passes. Commit on `feat/phase5-step1-form-foundation`.

---

## Open questions

- **Q1.** Should submitter `name`/`value` be supported later? One option is a temporary hidden `<input>` appended to the form during `requestSubmit()`. It has side effects (a light-DOM mutation and `FormData` listeners), so it is deferred. It would be a roadmap item if consumers need it.
- **Q2.** Implicit submission when Enter is pressed in `au-input` doesn't happen because the input is in shadow DOM. Propose a new roadmap item: on Enter, `au-input` calls `internals.form.requestSubmit()` when the form has a submit control. Not part of Step 1.
- **Q3.** Should there be a global or default localization hook for `invalid-message`? First verify whether a module-level setter exported from the package root shares one module instance with the `dist-custom-elements` component bundles. If it does not, the setter silently fails, so a per-instance prop is the only safe mechanism for now.
- **Q4.** Should the form-associated components expose the standard read-only form-associated custom element surface (`form`, `validity`, `validationMessage`, `willValidate`, `checkValidity()`, `reportValidity()`) on the host? That would make Box 3 browser-testable directly. It needs a check that Stencil 4.45 proxies getters, or that `@Method` async wrappers are acceptable.
- **Q5.** Should the new components get `./forms/<tag>/constants` sidecar exports, as badge, card and container have? `au-input` has none today.
- **Q6.** Should `au-checkbox` and `au-switch` get a `default-checked` prop for parity with `default-value`? Today the reset target is the `checked` value at first load.
- **Q8.** Can Chromium form-state restore (AC-4.17, AC-5.17) be reproduced deterministically in Playwright, for example with history navigation and bfcache disabled? If not, these criteria need a different observable or must move to manual verification. That decision belongs to the user.
- **Q7.** The default `rows` for `au-textarea` is `3`, while the native default is `2`. Confirm.
