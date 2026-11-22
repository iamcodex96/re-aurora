# Aurora roadmap

## Working agreement

These rules apply to every phase and step below.

**1. TDD, always in this order**

1. **Acceptance criteria** first: numbered (`AC-1`, `AC-2`…), observable, in Given / When / Then form, each naming its test level (unit, component spec, or Playwright e2e).
2. **Tests** second: one per criterion, named after it, and seen failing (RED) for the right reason.
3. **Code** last: the minimum that turns the tests green, then refactor with the tests green.

No implementation is written before a failing test exists for it, and tests are never weakened or deleted to get green.

**2. Agents (`.claude/agents/`)**

| Agent      | Model                              | Role                                                                         |
| ---------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `designer` | Opus 5.5, medium (advisor if hard) | Writes the spec and the acceptance criteria. Does not implement.             |
| `explorer` | Haiku 5.5                          | Read-only search and reporting.                                              |
| `executer` | Sonnet 5.5, high                   | Writes tests from the criteria (RED), then the code (GREEN), then refactors. |

**3. One new session per phase**

- Each phase, and each numbered step of the "Phase 5 rollout", is done in its own **new session**. Do not carry a session from one phase into the next.
- A new session starts cold: it reads this file, `docs/COMPONENT_CONVENTIONS.md` and the previous step's spec, and does nothing outside its phase or step.
- Before a session ends, `npm run check` passes, the completed boxes in this file are ticked, and the work is committed on a branch, so the next session starts from a clean, documented state.
- Anything discovered that belongs to another phase is written down here as a new unchecked item, not fixed on the spot.

## Phase 0 — Bootstrap review

- [x] Establish a separate Stencil package, Storybook, documentation, and CI scaffold.
- [x] Keep the `re;Flux` extraction audit explicitly pending when its checkout is unavailable.

## Phase 1 — Architecture refactor (current)

- [x] Replace the glassmorphism-first product description with a neutral, themeable foundation.
- [x] Define responsibility-based domains: actions, forms, layout, navigation, data-display, feedback, and overlays.
- [x] Define Semantic UI as a breadth reference only, not a cloning target or fixed component backlog.
- [x] Define the component admission criteria and per-component directory convention.
- [x] Specify that component-owned states (including loading) remain within their component by default.
- [x] Establish the canonical token source and generate Sass maps + TypeScript constants.
- [x] Add Sass utility mixins and optional generated CSS utility output.
- [x] Define neutral, dark, glass, and minimal theme foundations.
- [x] Replace the deprecated Stencil Jest test setup with Vitest + `@stencil/vitest` configuration.
- [x] Add Playwright E2E and axe accessibility smoke-test configuration.
- [x] Add architecture and token-generation validation scripts.
- [x] Prepare Stencil `dist` + `dist-custom-elements` outputs for modular component delivery.
- [x] Place decorated component TSX under `src/components` and keep `src/domains` for DDD metadata, with an explicit Stencil `srcDir` and architecture checks for discovery paths.
- [ ] Generate a real npm lockfile in a networked environment and switch CI to `npm ci`.
- [ ] Run installation, typecheck, unit tests, Stencil builds, Storybook build, Playwright, and package validation after dependency installation.
- [ ] Confirm license and repository metadata before public release.

## Phase 2 — Foundations hardening & developer experience (current)

Implement this phase incrementally. Validate each utility family and its Storybook examples before expanding to the next one. Do not start large composite components until this phase is green.

### Typography increment (implementation added; dependency-backed validation pending)

- [ ] Validate the centralized `$typography` Sass map, font-family/size/weight/line-height/letter-spacing tokens, and generated TypeScript exports.
- [ ] Validate the typography utilities (`text-*`, `font-*`, `leading-*`, `tracking-*`) and the new Storybook typography scale story.
- [ ] Confirm existing component typography still renders correctly with the shared runtime tokens and compatibility fallbacks.

### Next foundations increments

- [ ] Add a Storybook spacing scale story showing every existing padding, margin, gap, and directional utility before adding new classes.
- [ ] Review and complete logical spacing utilities (inline/block start/end) without duplicating existing aliases.
- [ ] Add breakpoint Sass mixins first; test their generated media queries before introducing responsive utility variants.
- [ ] Add responsive spacing and display utilities one family at a time, then grid/flex variants.
- [ ] Document each utility's exact class name, token source, responsive behavior, and copyable example in Storybook.
- [ ] Add utility CSS size and token-synchronization checks once the public utility catalogue stabilizes.
- [ ] Add a semantic `--aurora-color-info` token (with default, dark, glass and minimal values), then point `au-badge` and `au-alert` at it instead of their component-level info fallbacks.

### Platform and packaging hardening

- [ ] Validate Sass package imports from a clean consumer project.
- [ ] Verify theme inheritance through Shadow DOM with the first real custom element.
- [ ] Verify generated package export maps and tree-shaking against actual components.
- [ ] Add a Custom Elements Manifest and check it against public component metadata.
- [ ] Complete keyboard, forced-colors, reduced-motion, and screen-reader test conventions.
- [ ] Make component specs robust to new components: after a new component is added, specs time out with `Unknown variable dynamic import: ./p-<hash>.entry.js` until `node_modules/.vitest-cache` is cleared (the cached transform of the Stencil lazy loader keeps the old entry list).

## Phase 3 — Initial component selection

- [ ] Review real application UI needs and use the Semantic UI reference to identify coverage gaps, not to create a parity checklist.
- [ ] Evaluate candidate components using recurring need, composition-first, distinct API/behavior, accessibility, theming, modularity, and maintenance value.
- [x] Select `au-label` and `au-button` as a deliberately small first set to validate labels, actions, state ownership, themes, and component contracts.
- [x] Define their public contracts, domain ownership, acceptance criteria, and non-goals.

## Phase 4 — First component implementation (current)

- [x] Write component specifications before implementation for `au-label` and `au-button`.
- [x] Implement the first behavior and themeable styles for `au-label` and `au-button`.
- [x] Keep component-owned states (loading, disabled, pressed, invalid, etc.) within the component unless an independently reusable component is justified.
- [x] Add initial Storybook stories and Playwright consumer checks for `au-label` and `au-button`; extend coverage for each new public component.
- [x] Add `au-icon` as the first shared primitive with typed identifiers, explicit custom registration, inline SVG rendering, theming, automatic built-in lazy loading, and accessibility tests.
- [x] Replace per-icon generated source modules and the Tabler outline/filled catalogues with a Lucide names-only constants map and on-demand icon imports.
- [x] Keep the previous `au-icon` `name` property and `outline:` identifiers as compatibility aliases while introducing the preferred `icon` property.
- [x] Define native-vs-custom event conventions and verify `au-button` click propagation through Shadow DOM, including disabled/loading suppression.
- [ ] Run the dependency-backed RED/GREEN/REFACTOR cycle and correct any test/build failures.
- [ ] Validate default and optional themes without changing component behavior.
- [ ] Verify the single `./icons` entrypoint and on-demand Lucide loading in real consumer builds, including emitted chunk boundaries and npm tarball contents.
- [x] Keep `au-input`'s native label/control association within its own Shadow DOM instead of depending on an external label in a different tree scope.
- [x] Implement and browser-test form-associated `au-button` submit/reset behavior before documenting those types as supported in ancestor forms.

## Phase 5 — Domain expansion

- [x] Select and specify `au-input` as the first form-associated text-entry component, including native event, validation, reset, accessibility, and theming contracts.
- [x] Implement `au-input` with unit specs, Storybook states, and Chromium Playwright acceptance tests. Execution remains pending in a dependency-installed environment.
- [ ] Add further components only when their public APIs, accessibility behavior, tests, and domain boundaries are specified.
- [ ] Declare every cross-domain component dependency in `src/domains/dependencies.json` and keep the graph acyclic.
- [ ] Review composition, form association, events, slots, and focus contracts before implementing complex components.
- [ ] Reassess the catalogue as native platform capabilities evolve; defer, combine, or reject candidates when a custom component adds no sufficient value.

## Phase 5 rollout — Component plan (the order we follow)

Work top to bottom. Do not start a step until the previous one is green (`npm run check`). Every component ships as one unit: specification in its README, implementation, unit specs, Storybook states, Playwright acceptance test, and an entry in `src/domains/dependencies.json` when it crosses domains.

**Definition of done for each component**

- [ ] Public contract (props, events, slots, parts, CSS custom properties) documented in the component README before implementation.
- [ ] Unit specs cover defaults, invalid values, disabled/readonly/invalid states, and events.
- [ ] Storybook story per state, with the a11y addon clean.
- [ ] Playwright check in Chromium (keyboard, focus, forms where relevant).
- [ ] Works under every theme (default, dark, glass, minimal) and with forced colors and reduced motion.
- [ ] `npm run check` passes, including `check:package`.

### Step 0 — Housekeeping (before any new component)

- [x] Fix lint, failing unit tests, Prettier, and the `./loader` CJS export; enforce `format:check` in `npm run check`.
- [x] Remove stray `*.patch` files and stop tracking `test-results/`.
- [x] Stop committing compiled `.js`/`.d.ts` beside `src/integrations/basics/*.ts` (generate or ignore them).
- [x] Drop `rxjs` from `dependencies` unless Aurora imports it; review the `@re-code/flux` beta pin. (Kept both: `rxjs` is Flux's peer dependency and the beta pin is deliberate; see `src/integrations/flux/README.md`.)
- [x] Switch CI to `npm ci`, add npm caching, and run Playwright in a separate job.
- [x] Update `typescript-eslint` and `eslint` to clear the moderate `npm audit` findings.
- [x] Decide one public export convention for components (`./actions/au-button` or `./au-button`) and remove the duplicate. (Domain form kept; Stencil `generateExportMaps` disabled so flat aliases are not regenerated.)

### Step 1 — Form foundation

- [x] Make `au-button` `type="submit"` and `type="reset"` work inside ancestor forms (form-associated), with browser tests, then document them as supported.
- [x] Extract the form-control logic from `au-input` (ElementInternals value/validity, reset, state restore, described-by wiring, ID generation) into a shared helper under `src/shared/`, keeping `au-input` behavior unchanged.
- [x] Make the validation fallback message overridable so it can be localized.
- [x] `au-textarea`: reuse the shared helper; adds rows and resize behavior. Validates the extraction.
- [x] `au-checkbox`: checked and indeterminate states; value submitted only when checked.
- [x] `au-switch`: same model as the checkbox with `role="switch"`.

### Step 2 — Grouped form controls

- [x] Decide the parent/child communication and roving-focus convention (document it in `COMPONENT_CONVENTIONS.md`).
- [x] `au-radio-group` + `au-radio`: arrow-key navigation, group-level value, disabled handling.
- [x] `au-select`: wrap the native `select` first; defer a custom combobox.

### Step 3 — Feedback

- [x] `au-alert`: info, success, warning, danger; `role="status"` or `role="alert"` as appropriate; optional dismiss.
- [ ] `au-spinner` and `au-progress`: only if a standalone need appears beyond the button's own loading state. **Deferred, not built:** no standalone need appeared (the button owns its loading state and native `<progress>` covers progress); see `docs/specs/phase5-step3-feedback.md` for the verdict and the conditions to revisit.

### Step 4 — Overlays

- [x] `au-dialog` on the native `dialog` element (focus trap, Escape, inert background, return focus). Spec: `docs/specs/phase5-step4-overlays.md`.
  - [ ] Designer to confirm three unspecced decisions: scrolling body gets `tabindex="0"`, non-modal dialog is fixed at the block-end/inline-end corner, component-started close commits in a microtask. Also: the CSS keys on the live `non-modal` attribute, so toggling it on an open modal repositions it (spec D2 says next open).
  - [ ] Decide `autofocus` / `delegatesFocus` for Aurora controls (spec Q6; `au-button` and `au-input` do not honor `autofocus`).
  - [ ] Pre-existing bug: `au-button variant="danger"` has 1.68:1 contrast in the dark theme (axe serious).
  - [ ] Phase 6: Firefox/WebKit and screen-reader checks of `au-dialog` focus, and relative-color support for its opaque surface.
- [x] Before box 2: cross-scope anchoring spike with support matrix, and the trigger-ARIA contract through `au-button` (spec Q1). Spec addendum: `docs/specs/phase5-step4-popover-tooltip.md` (Part C). Only Chromium was measured. The Firefox and WebKit matrix is a Phase 6 item.
- [x] `au-popover` and `au-tooltip` on the Popover API and anchor positioning, with a documented fallback. Spec: Part C.
  - Note: Part C supersedes Part A's A.3 item 2. The Popover API becomes a hard minimum with a degraded in-flow mode instead of an in-place fallback (C4). It also adds `popovertarget` and `aria-describedby` forwarding to `au-button` (C8), a change in `actions`.
  - [ ] Designer to sign off two implementation deviations: placements use `self-` logical keywords (the C.3 table was wrong for RTL), and O13/C3 `display`/`overlay` transitions were dropped (opacity-only entry, no exit animation) because they defeat the `display: none !important` guard.
  - [ ] Phase 6: measure the C.1 support matrix in Firefox and WebKit (`PLAYWRIGHT_CROSS_BROWSER=true`) and screen-reader check the forwarded description and expanded state on `au-button`.
  - [ ] Later: `interestfor` for `au-tooltip` once cross-engine; `aria-describedby` forwarding on other controls (Q8); late-bind retry for a tooltip trigger added after the tooltip.
  - [ ] Pre-existing: 4 failures in `tests/e2e/components.spec.ts` (typography story, au-badge variants, au-badge non-interactive/axe, au-card composition) fail on a pristine HEAD too.
- [x] Before box 3: spike that toast announcements and actions work while a modal `au-dialog` is open (spec Q3). Spec: `docs/specs/phase5-step4-toast.md` (Part D); result: the region must move into the topmost modal dialog.
- [x] `au-toast` last, after a global queue contract is specified.
- [x] `au-toast` reuses the `au-before-dismiss` event from `au-alert` and owns reliable announcement of transient messages through an always-connected live region.
  - Implemented in this step (boxes above are left unticked for the designer's sign-off): `au-toast`, `au-toast-region` and the `showToast()` service. Spec: `docs/specs/phase5-step4-toast.md` (Part D).
  - [ ] Designer to review the executer's deviations and unspecced decisions listed in the hand-off (the `TOAST_VARIANT` literals, the `Variants` story region in markup, the focus ring and R19 landing in task 7, and the extra `toast-options.unit.ts`).
  - [ ] Pre-existing packaging bug found while wiring the service export: `dist/collection/foundations/constants/constants.generated.mjs` is not emitted, so every `.../constants` sidecar that imports `COLOR` (`au-alert`, `au-badge`, ...) cannot be resolved from the tarball. The toast service avoids it with literals.
  - [ ] Later: rich toast content, if a real need appears (spec D.7).

### Step 5 — Navigation

- [ ] `au-tabs` (+ tab and panel parts), reusing the roving-focus convention from Step 2.
- [ ] `au-link` only if visual variants justify a component over a utility class.

### Not now

- `au-stack`, `au-grid` and similar wrappers: covered by the flex/grid utilities, so they fail the admission criteria.
- Combobox, date picker, data table: revisit only after forms and overlays are stable.

## Phase 6 — Release readiness

- [ ] Verify npm tarball exports and clean consumer installations.
- [ ] Verify Chromium, Firefox, and WebKit where component behavior warrants it.
- [ ] Complete accessibility review including manual keyboard and screen-reader workflows.
- [ ] Measure the toast spikes S14 to S25 (`docs/specs/phase5-step4-toast.md`) in Firefox and WebKit, especially the re-parenting of the region into a modal (R11) and the top-layer re-show (R14).
- [ ] Screen-reader checks of toast announcements (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari): the first toast after the region is auto-created, a dedupe re-announcement, a `danger` toast, and an announcement right after the region moves into a modal `au-dialog` (R10 settle delay).
- [ ] Manually check `au-alert` announcements with the `Dynamic` story (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari), especially slotted light-DOM content inside a shadow live region under WebKit + VoiceOver; see the manual checks in `docs/specs/phase5-step3-feedback.md`.
- [ ] Confirm the license, add repository metadata, changelog, and release policy.

## Phase 7 — Optional ecosystem integrations

- [ ] Evaluate Basics integration only for demonstrated reusable utility needs.
- [ ] Add the Flux adapter for advanced motion without making Flux mandatory.
- [ ] Keep framework integrations separately versioned and optional if demand justifies them.

No npm publish, remote repository creation, push, commit, or `re;Flux` migration is part of the current work.
