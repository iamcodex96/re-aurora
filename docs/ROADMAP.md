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
- [x] Confirm license and repository metadata before public release.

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
- [ ] Add utility CSS size and token-synchronization checks once the public utility catalogue stabilizes. Size and class-name stability are done in Step 8 (gzip budgets for `utilities.css`, `utilities/base.css` and `utilities/responsive.css` in `scripts/check-utility-size.mjs`, `AC-8.UT7`; the class-name snapshot `tests/foundations/utility-classes.snapshot.txt`, `AC-8.UT6`). Token synchronization of the utilities is still open (`check:tokens` covers the generated token files only).
- [x] Add a semantic `--aurora-color-info` token (with default, dark, glass and minimal values), then point `au-badge` and `au-alert` at it instead of their component-level info fallbacks. Done: `#205a9a` (default, glass and minimal; the earlier `#2563a6` fell to 4.4:1 on the glass canvas), `#8ec5ff` (dark and glass dark), `#93c5fd` (minimal dark); the `COLORS.info` utility value in `constants.json` is now `var(--aurora-color-info)` (it was the primary color), so `.text-info`, `.bg-info` and `.border-info` follow the token. Tests: `AC-3.I1` to `AC-3.I3` in `tests/e2e/color-tokens.spec.ts`.
- [ ] `au-toast` still keeps its info accent as a component-level literal (`#2563a6` in `au-toast.scss`); point it at `--aurora-color-info` like `au-badge` and `au-alert` (found while adding the token, outside that item).
- [ ] Add a `visually-hidden` utility class (more evidence from Step 9: the `au-skeleton` and `au-progress` READMEs need it for status text, and private copies sit in `au-button`, `au-navbar`, `au-nav-link` and `au-breadcrumb-item`) (`.aurora-visually-hidden`, and a Sass mixin that components reuse instead of private copies such as `.button__visually-hidden`), documented with the new-tab link pattern from `docs/specs/phase5-step5-link.md`.

### Platform and packaging hardening

- [ ] Validate Sass package imports from a clean consumer project.
- [ ] Verify theme inheritance through Shadow DOM with the first real custom element.
- [ ] Verify generated package export maps and tree-shaking against actual components.
- [x] Add a Custom Elements Manifest and check it against public component metadata. Done in Step 8 (`dist/custom-elements.json`, `scripts/check-custom-elements.mjs`, `AC-8.CE1` to `CE5`).
- [ ] Complete keyboard, forced-colors, reduced-motion, and screen-reader test conventions.
- [x] Make component specs robust to new components: after a new component is added, specs timed out with `Unknown variable dynamic import: ./p-<hash>.entry.js` until `node_modules/.vitest-cache` was cleared (the cached transform of the Stencil lazy loader keeps the old entry list, because Vitest keys it by content and a rebuild that only adds entries leaves the loader unchanged). Fixed with `lazyEntryCachePlugin()` (`scripts/lib/vitest-lazy-entry-cache.mjs`) on the `component` project, which adds the `*.entry.js` listing to the cache key; `check:vitest-config` (part of `npm test` and `npm run check`) fails when it is not registered. Tests: `AC-4.1` to `AC-4.6` in `tests/foundations/vitest-lazy-entry-cache.unit.ts`.

### Storybook landing

- [x] Add a Storybook landing page (`stories/Introduction.stories.ts`, first in the sidebar) with install, component map, a theme and color-scheme preview through toolbar globals, principles, status and docs. Spec: `docs/specs/storybook-landing.md` (AC-L1 to AC-L32).
- [x] Give the Storybook landing a presentation: hero, live showcase of real components, theme-driven canvas and glass panels, domain cards, install tabs, status timeline, 12-column grid. Spec: `docs/specs/storybook-landing-v2.md` (amends AC-L7 to L9, L17 to L23, L25, L30, L31; adds AC-L33 to AC-L61).
- [x] Fix the `au-badge` `color="warning"` soft variant contrast: its text color was the fixed `#93620b` (4.19:1 on a light surface, about 2:1 on dark ones), found by AC-L24 on the landing's status badge. It now follows `--aurora-color-warning` (`src/components/data-display/au-badge/au-badge.scss`, `--aurora-badge-warning-color` stays the override), covered by `tests/e2e/badge-warning.spec.ts` (AC-BW1 to AC-BW3). The `danger` badge had the same pattern and is fixed by the contrast sweep below.
- [x] Contrast sweep of literal component colors (`docs/specs/contrast-sweep.md`): `tests/e2e/contrast-sweep.spec.ts` runs axe `color-contrast` on every static story of the feedback, forms and data-display components in 7 appearances. It found and fixed: `au-badge` `danger` text (`#a63838`, now `--aurora-color-danger`, `tests/e2e/badge-danger.spec.ts`), the `au-badge` neutral solid text (`#fff` on a light fill in dark themes, now `--aurora-color-primary-contrast`), the `secondary` token of the default and glass themes (3.98:1 and 4.33:1 on the soft badge tint, now `#5a6478` and `#58518f`), the `au-toast` `info` accent (`#2563a6`, now `--aurora-color-info`, `tests/e2e/toast-accent-contrast.spec.ts`), and the accordion Usage example, which hard-coded light colors. Stale fallbacks in `au-toast` and `au-alert` now match the default theme. Left as is: shadows and the dialog backdrop (not text or UI colors), `rgba(127, 127, 127, ...)` hover fallbacks (only used without a theme), and the dark literal overrides of the chip, avatar and code-block stories (they set their own background).
- [ ] Contrast sweep follow-ups: overlays and navigation components are not in the sweep yet (their closed or interactive states need per-component stories); hover, focus and `aria-invalid` states are not swept.
- [ ] Do the manual visual review of the landing (`docs/specs/storybook-landing-v2.md`, section 5, ten points), including the empty slot next to `Actions` in the component map at `md` (Forms spans both tracks; no `dense` flow, so the focus order stays the DOM order).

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
- [x] Add `au-icon` as the first shared primitive with typed identifiers, explicit custom registration, inline SVG rendering, theming, lazy loading of Lucide icons, and accessibility tests. Updated in Step 8: the lazy loading of any built-in name is now **opt-in** (`enableIconAutoload()` from `@re-code/aurora/icons/autoload`); without it, `au-icon` resolves the registry and fourteen core icon chunks (the icons the components use), and shows the default slot plus one `au-icon:unregistered` warning for anything else. Migration note: `docs/ICONS.md`.
- [x] Replace per-icon generated source modules and the Tabler outline/filled catalogues with a Lucide names-only constants map and on-demand icon imports.
- [x] Keep the previous `au-icon` `name` property and `outline:` identifiers as compatibility aliases while introducing the preferred `icon` property.
- [x] Define native-vs-custom event conventions and verify `au-button` click propagation through Shadow DOM, including disabled/loading suppression.
- [ ] Run the dependency-backed RED/GREEN/REFACTOR cycle and correct any test/build failures.
- [ ] Validate default and optional themes without changing component behavior.
- [ ] Verify the single `./icons` entrypoint and on-demand Lucide loading in real consumer builds, including emitted chunk boundaries and npm tarball contents. Partly done in Step 8: Vite consumer builds of the package assert the emitted chunks and sizes (`AC-8.IC1`, `AC-8.IC2`, `AC-8.FX7`, `docs/ICONS.md`), and `check:package` checks the tarball file list. Still open: a consumer that installs the **packed tarball** from a clean directory (the harness links the repository), and the same check with `enableIconAutoload()` on (see Part B).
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

**Storybook story convention.** Every component ships exactly three stories: `Playground`, `Variants`, `Usage` (see `docs/COMPONENT_CONVENTIONS.md`, "Tests and stories"). Migrating the existing components is tracked below, one step per session:

- [x] Data display (`au-badge`, `au-card`).
- [x] Actions and primitives (`au-button`, `au-icon`).
- [x] Forms (`au-label`, `au-input`, `au-textarea`, `au-checkbox`, `au-radio`, `au-radio-group`, `au-switch`, `au-select`).
- [x] Layout and feedback (`au-container`, `au-alert`, `au-toast`).
- [x] Overlays (`au-dialog`, `au-popover`, `au-tooltip`).
- [x] Navigation (`au-navbar`, `au-nav-link`, `au-nav-group`, `au-sidebar-nav`, `au-breadcrumb`, `au-tabs`, `au-toc`).
- [x] Add a lint or `check:storybook` rule that fails when a component has any story other than the three.

**Designer decisions (2026-11-28).** Every open `Designer:` item of Steps 4 to 7 is decided in `docs/specs/phase5-design-decisions.md` (IDs `DD-1` to `DD-49`). The "Code change" and "Test change" items below are the follow-up work, in the TDD order of that file's section 3.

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
- [x] Revisit `au-spinner` / `au-progress` against the spec's conditions with new evidence from the `re;Flux` docs frontend (3 `UiProgressLinear` uses plus benchmark-run and lazy-route loading states). The verdict stays with this repository's admission criteria. Done in Step 9: `au-progress` built, `au-spinner` stays deferred (`docs/specs/phase5-step9-progress-spinner.md`).

### Step 4 — Overlays

- [x] `au-dialog` on the native `dialog` element (focus trap, Escape, inert background, return focus). Spec: `docs/specs/phase5-step4-overlays.md`.
  - [x] Designer: the three unspecced `au-dialog` decisions are accepted as spec decisions D16 (a scrolling body gets `tabindex="0"`), D17 (the non-modal corner) and D18 (the microtask commit). The live `non-modal` repositioning is **not** accepted: D2 stands, and the geometry must follow the mode captured at open (DD-1 to DD-4, `docs/specs/phase5-design-decisions.md`).
  - [x] Code change (DD-4): key the non-modal corner and the DR-D4 drawer rules on a class rendered from the mode captured at open, not on `:host([non-modal])`. Test first: `AC-4.D42` in `tests/e2e/dialog.spec.ts`.
  - [x] Decided `autofocus` / `delegatesFocus` (spec Q6, DD-5): a component whose shadow root holds exactly one focusable element delegates focus. In v1 that is `au-button` and `au-input`, so `focus()` and the dialog's `autofocus` step reach their control. Spec: `docs/specs/phase5-step4-overlays.md`, B.11.
  - [x] Code change (DD-5): `shadow: { delegatesFocus: true }` on `au-button` and `au-input`. Tests first: `AC-4.F1` to `AC-4.F3` (new `tests/e2e/focus-delegation.spec.ts`) and the amended `AC-4.D19` (`tests/e2e/dialog.spec.ts`); then the conventions "Focus delegation" note, the READMEs and the `autofocus` section text of the `Overlays/Dialog` `Usage` story.
  - [ ] Found while doing DD-4: `au-dialog` still reads the live `nonModal` in the non-modal Escape `keydown` handler and in the light-dismiss `click` handler, while D2 says the mode is fixed when the dialog opens (the geometry is now fixed by `openedNonModal`). Decide whether those two handlers must use the captured mode, and add a criterion first (AC-4.D42 covers only geometry and `:modal`).
  - [ ] Later: evaluate `delegatesFocus` for the other single-control form components (`au-textarea`, `au-select`, `au-checkbox`, `au-switch`, `au-slider`, `au-combobox`), one at a time, against the B.11 rule.
  - [x] Pre-existing bug: `au-button variant="danger"` has 1.68:1 contrast in the dark theme (axe serious). Fixed in Step 5 with `--aurora-color-danger-contrast` (AC-5.D1, `docs/specs/phase5-step5-button-aria-link.md`). Re-verified in Chromium in all six theme variants (default, dark, glass, glass dark, minimal, minimal dark; contrast and axe, also on hover): `tests/e2e/button-danger-contrast.spec.ts`.
  - [ ] Phase 6: Firefox/WebKit and screen-reader checks of `au-dialog` focus, and relative-color support for its opaque surface.
- [x] Before box 2: cross-scope anchoring spike with support matrix, and the trigger-ARIA contract through `au-button` (spec Q1). Spec addendum: `docs/specs/phase5-step4-popover-tooltip.md` (Part C). Only Chromium was measured. The Firefox and WebKit matrix is a Phase 6 item.
- [x] `au-popover` and `au-tooltip` on the Popover API and anchor positioning, with a documented fallback. Spec: Part C.
  - Note: Part C supersedes Part A's A.3 item 2. The Popover API becomes a hard minimum with a degraded in-flow mode instead of an in-place fallback (C4). It also adds `popovertarget` and `aria-describedby` forwarding to `au-button` (C8), a change in `actions`.
  - [x] Designer: both deviations signed off as spec decisions C18 (the `self-` logical placement keywords; the C.3 table is corrected) and C19 (an opacity-only entry and no exit animation for the anchored overlays, amending O13; `au-dialog` keeps O13) (DD-6, DD-7, `docs/specs/phase5-design-decisions.md`).
  - [ ] Phase 6: measure the C.1 support matrix in Firefox and WebKit (`PLAYWRIGHT_CROSS_BROWSER=true`) and screen-reader check the forwarded description and expanded state on `au-button`.
  - [ ] Later: `interestfor` for `au-tooltip` once cross-engine; `aria-describedby` forwarding on other controls (Q8); late-bind retry for a tooltip trigger added after the tooltip.
  - [x] Pre-existing: 4 failures in `tests/e2e/components.spec.ts` (typography story, au-badge variants, au-badge non-interactive/axe, au-card composition). They no longer reproduce: the file passes in full in Chromium on the current HEAD (38 of 38). The card composition test was rewritten for the three-story layout (the `Composition` story became `Playground` and `Usage`), and the typography and badge tests changed in the same story-migration range (`d2786b1`, `f7b05e2`, `3e79554`); the failures were not reproduced on the old HEAD, so that range is the likely fix, not a proven one. No test or component change was needed.
- [x] Before box 3: spike that toast announcements and actions work while a modal `au-dialog` is open (spec Q3). Spec: `docs/specs/phase5-step4-toast.md` (Part D); result: the region must move into the topmost modal dialog.
- [x] `au-toast` last, after a global queue contract is specified.
- [x] `au-toast` reuses the `au-before-dismiss` event from `au-alert` and owns reliable announcement of transient messages through an always-connected live region.
  - Implemented in this step: `au-toast`, `au-toast-region` and the `showToast()` service. Spec: `docs/specs/phase5-step4-toast.md` (Part D). The designer's sign-off is the item below.
  - [x] Designer: the four toast deviations are signed off in spec D.11 (DD-8 to DD-11, `docs/specs/phase5-design-decisions.md`): the `TOAST_VARIANT` values now come from `COLOR` (the literals note was stale, AC-4.Q1 holds); the `Variants` story places a region in markup to set `max-visible="4"` (D.9 says so); the focus ring and R19 landing in task 7 is accepted; `toast-options.unit.ts` is accepted as extra coverage.
  - [x] Pre-existing packaging bug found while wiring the service export: `dist/collection/foundations/constants/constants.generated.mjs` (and `tokens.generated.mjs`, plus the `.d.mts` declarations in `dist/types`) was not emitted, so every `.../constants` sidecar that imports `COLOR` (`au-alert`, `au-badge`, `au-card`, `au-container`) could not be resolved from the tarball. Fixed: `scripts/copy-generated-foundations.mjs` (`package:foundations:copy`, run by `build:lib` after `stencil build`) copies them beside the transpiled index, and `scripts/check-package.mjs` now follows the runtime and type imports of every `./*/constants` export, the services and the shared modules. The toast constants now take their variants from `COLOR` like `au-alert`. `au-accordion` keeps its pinned literals (decided in the Step 6 designer item, DD-30). Tests: `AC-2.1` to `AC-2.3` in `tests/foundations/package-constants.unit.ts`.
  - [ ] Later: rich toast content, if a real need appears (spec D.7).
- [ ] Evidence from the `re;Flux` docs frontend (requested 2026-11-23, priority P0): icon-only buttons rely on `title` today (tooltip); a non-modal popover is needed for a telemetry panel and a command palette; "Copied" feedback is re-implemented in about 8 handlers with about 23 hand-built live regions (toast and the announcer in Step 9). Include a Flux-driven enter/exit option behind the reduced-motion policy.

### Step 5 — Navigation

- [x] `au-button` ARIA states and link mode, with the shared navigation API (moved here from Step 7, P0): `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-controls` and `aria-current` forwards, `href`, `target`, `rel` and the new-tab indicator, the unavailable-link rule, `src/shared/navigation/` and the "Navigation API" convention that `au-nav-link`, `au-link`, `au-breadcrumb`, `au-toc` and `au-sidebar-nav` reuse. Spec: `docs/specs/phase5-step5-button-aria-link.md`. It also carried the optional danger-contrast fix from Step 4 (AC-5.D1).
  - [x] Publish `./actions/au-button/constants` now that the generated-constants packaging bug (Step 4) is fixed (`AC-2.1`).
- [x] `au-tabs` (+ tab and panel parts), reusing the roving-focus convention from Step 2. Requested by the `re;Flux` docs frontend (P0): install snippets (pnpm/npm/yarn/bun), playground modules and docs sections are faked today with `aria-pressed` buttons; specify an indicator slot and a change event so the active-tab marker can be animated by Flux. Done as `au-tabs`, `au-tab` and `au-tab-panel` with lazy panels, manual activation by default, the user-only `au-tab-change` event and a measured indicator (`--aurora-tabs-active-*`). Spec: `docs/specs/phase5-step5-tabs.md`.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of tab name, selected state, "n of N", panel name and the host `aria-label` `generic` artifact (spec T16; same release-blocking rule as `au-button` B2).
  - [ ] Phase 6: measure the indicator geometry (RTL scroll sign) and `<template>` stamping in Firefox and WebKit.
  - [ ] Step 8 (Flux motion): a Flux-driven tab indicator behind the reduced-motion policy, using the `--aurora-tabs-active-*` outputs.
  - [ ] Later: `aria-labelledby` on `au-tabs` once the `au-button` IDREF resolver is extracted to `src/shared/` (spec Q2).
  - [ ] Later: spike whether Vue's and Lit's template compilers keep a native, inert `<template>` child of `au-tab-panel` (spec Q3), before the README recommends it to framework users.
- [ ] `au-link`: **Deferred, not built:** `au-button` link mode, `au-nav-link` and a native `<a>` cover the cases; no visual variants were requested. Verdict and revisit gates G1 to G3: `docs/specs/phase5-step5-link.md`.
- [x] `au-navbar` (+ `au-nav-link`) (P0 request): `<nav>` landmark, brand/links/actions slots, `aria-current`, responsive collapse and its menu button owned by the component, sticky option. Done as `au-navbar` (a `ResizeObserver` collapse, an overlay panel, six closing reasons, focus rules, the after-event `au-navbar-toggle`) and `au-nav-link` (one native `<a>`, consumer-owned `aria-current`), with the shared `resolveLinkState` helper adopted by `au-button`. Spec: `docs/specs/phase5-step5-navbar.md`.
  - [x] Designer: `AC-5.NB9` was already amended (the attribute while closed, the AX relation once open), and `tests/e2e/navbar.spec.ts` has only that test. Accepted: Chromium drops a relation to a `hidden` target, and NB4's `hidden` is right (DD-12, `docs/specs/phase5-design-decisions.md`).
  - [x] Designer: NB10 and Part 2.2 are amended (DD-13). The sample has no wrapper, a `<header>` wrapper is made sticky itself, and the README no longer suggests `display: contents` on a `header`, which can drop its landmark role.
  - [ ] Phase 6: a screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the navbar landmark name, the menu button's expanded state, the panel reading order and the current link (`aria-current` is not in CDP), and of the "no list items" decision (spec N6, Q6).
  - [ ] Phase 6: measure the `ResizeObserver` collapse boundary and sticky behavior in Firefox and WebKit.
  - [ ] Step 8 (prerender/hydration): `au-nav-link` (like `au-button` link mode) renders no link before upgrade (spec N10). A hydrated or declarative-shadow-DOM output is a prerequisite for prerendered docs headers.
- [x] `au-sidebar-nav` (or `au-nav` + `au-nav-group`) (P0 request): nested list with disclosure groups, `aria-current`, scroll the active item into view, usable as drawer content on small screens. Done as `au-sidebar-nav` (a `<nav>` named by `label`, a reveal of the current link, `revealCurrent()`, drawer-safe) and `au-nav-group` (native `<details>`/`<summary>`, or a named `role="group"` with `non-collapsible`) around the shared `au-nav-link`, with the domain-internal `navigation/internal/reveal.ts`. Spec: `docs/specs/phase5-step5-sidebar-nav.md`.
  - [x] Designer: the muted resting color is accepted. `AC-5.SNT1` now reads "current link = `--aurora-color-text`, non-current link = `--aurora-color-text-muted`" (DD-14), matching the shared `au-nav-link` styling.
  - [x] Test change (DD-14): add the non-current `--aurora-color-text-muted` assertion to `AC-5.SNT1` in `tests/e2e/sidebar-nav.spec.ts`. It passes at once, so prove it with a temporary token mutation.
  - [x] Designer: decided to split "edge on/off" from "thickness" (DD-15). Parents set the private, unitless edge switches `--_aurora-nav-link-edge-block-end` and `--_aurora-nav-link-edge-inline-start`, and the link multiplies them by its own `--aurora-nav-link-indicator-thickness`, so a value on one link host wins (navbar spec L7, N6, sidebar SN10).
  - [x] Code change (DD-15): the edge switches in `au-nav-link.scss`, `au-sidebar-nav.scss` and `au-navbar.scss`, replacing `--_aurora-nav-link-indicator-{block-end,inline-start}`. Test first: `AC-5.NBL13` in `tests/e2e/nav-link.spec.ts`.
  - [x] Designer: `AC-5.NBL12` is added to the navbar spec, worded as the existing test in `tests/e2e/nav-link.spec.ts` (DD-16).
  - [ ] Phase 6: a screen-reader check of `summary` inside a shadow root (it is announced as a disclosure or button with an expanded state in NVDA and VoiceOver), group names and the current link.
  - [ ] Phase 6: measure `findScrollContainer` across slots and the `toggle` sync in Firefox and WebKit.
  - [x] Step 7 (`au-drawer`): verify the sidebar's drawer contract (SN9) inside the drawer, and replace the `au-dialog` recipe in the README. Verified in Chromium (`AC-7.DR9`, `tests/e2e/drawer.spec.ts`): the current link of a drawer copy is revealed inside the drawer body with its group open, a link click closes the drawer with `reason: 'api'`, and axe reports no `duplicate-id` or `landmark-unique` for the page and the drawer copy. The README recipe is now `au-dialog placement="start"`.
  - [ ] Step 8: an optional open and close height animation via `::details-content` or Flux, behind reduced motion.
- [x] `au-breadcrumb` (P0 request): `<nav aria-label>` with an ordered list, last item `aria-current="page"`. Already named in the catalogue's navigation examples. Done as `au-breadcrumb` (a `<nav>` named by `label`, an `<ol>` of slotted items, parent-owned `current` on the last item) and `au-breadcrumb-item` (a `listitem` host with a link or a text crumb, a CSS separator hidden twice from assistive technology, wrapping and optional truncation). Spec: `docs/specs/phase5-step5-breadcrumb.md`.
  - [ ] Phase 6: a screen-reader check that separators are silent and the last item is announced as the current page (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari). Also check the `content` alternative-text syntax in Firefox and WebKit.
  - [ ] Phase 6: confirm that a screen reader announces "current page" on the `listitem` host of a current text crumb (BC6a). If it does not, the fallback is to warn when the last item has no `href`.
  - [ ] Later: breadcrumb collapse, when the BC8 revisit condition is met (trails of more than four levels in layouts narrower than 480px).
  - [x] Designer: confirmed (DD-17). BC5 now says the item removes a consumer host `aria-current` at load and re-asserts its own value after every render; a value written later stays until the next render (documented misuse).
  - [x] Designer: both confirmed (DD-18). The breadcrumb spec's fixture rules say a module fixture that runs axe sets `document.title` and `lang` first, and the stories paint the themed canvas the component sits on.
- [x] `au-toc` (P1 request): in-page "On this page" list with the active heading tracked via `IntersectionObserver` and `aria-current="location"`. Done as `au-toc` (a `<nav>` named by `label` with its own `ol` of native fragment links, headings discovered from `for` and `selector` with no generated ids, a pure active-heading rule over fresh geometry with `IntersectionObserver` only as the trigger, a click lock until `scrollend`, an `empty` state without a landmark, `refresh()`, and the current link kept visible in its own scroll container through `navigation/internal/reveal.ts`). Spec: `docs/specs/phase5-step5-toc.md`.
  - [ ] Phase 6: measure `scrollend`, the click lock and fragment focus in Firefox and WebKit. Screen-reader check of `aria-current="location"` (not visible in CDP).
  - [x] Step 8 (observation controllers): when `observeVisibility` lands, move the TOC's `IntersectionObserver` and `MutationObserver` wiring onto it (it becomes one of the two consumers the catalogue asks for).
  - [ ] Step 8 (prerender/hydration): render the TOC list on the server (spec Q3).
  - [x] Designer: confirmed (DD-19). TC4 and TC7 say the first discovery waits for the `IntersectionObserver`'s initial callback, and every later discovery recomputes.
  - [x] Designer: the 3000 ms backstop is confirmed and listed in TC8 (DD-20).
  - [x] Designer: all four confirmed (DD-21): `htmlFor` (attribute `for`) in the properties table, `window.innerHeight` in TC6, no click lock for a modified or non-primary click in TC8, and the inset focus ring in the accessibility section.
  - [ ] Test harness: `AC-5.NBT5` (navbar, RTL) failed once with "Axe is already running" in a combined run of 151 navigation tests and passed on a rerun (54 of 54, `--repeat-each=2`). The Storybook a11y addon runs axe in the preview after a story loads, and axe allows one run at a time. `tests/e2e/helpers/navigation.ts` retries on that error; `navbar.spec.ts` and `sidebar-nav.spec.ts` keep their own axe helpers without the retry. Move them onto the shared helper.
  - [ ] Test notes: `AC-5.TCT5` for the `Empty` story asserts the absence of the landmark, which a skeleton passes vacuously (its real discriminator is `AC-5.TC17`, `empty` and `display: none`). `AC-5.TC15` marks its own `window.scrollTo` call so only the component's calls are recorded.

### Step 6 — Data display additions (requested by the `re;Flux` docs frontend, 2026-11-23)

The docs app currently uses a home-grown `Ui*` primitive set (400+ uses). The owner's plan is to complete Aurora before rebuilding that frontend, so these are **requests, not commitments**: each one still has to pass the admission criteria in `docs/COMPONENT_CATALOG.md`, and its contract is specified first. Numbers are call-site counts in `apps/docs/src` of the `re;Flux` repository. The evidence and the full wishlist are in that repository at `roadmap/design/aurora-basics-wishlist.md`.

- [x] `au-code-block` (P0): `<pre><code>` with a language label, a copy button with a live-region status, optional line numbers and highlighted lines, keyboard-focusable horizontal scroll, a tabs slot for variants, and a **pluggable highlighter** (never bundled by default). 69 code sites and about 8 copy handlers today.
  - Done as `au-code-block` (data-display): `<pre><code>`, normalized source (`code` or light DOM), `language`/`label`, native copy button through `copyText` with the status announced via the document announcer, line numbers, `highlight-lines`, an overflow scroller that becomes a named focusable group only while it overflows, and an **injectable data highlighter** (`{ text, scope? }` tokens, never HTML, never bundled). Deviation: there is no tabs slot; consumers nest one block per `au-tab-panel`. Spec: `docs/specs/phase5-step6-code-block.md`.
  - [x] Designer: decided (DD-22, DD-23, DD-24). An invalid scope is the same as an absent one: the token is a plain text node with no element or part (D6 amended, `AC-6.CB11` and `AC-6.CBU4` amended). `code` is to be declared `unknown`, which Stencil does not coerce. The spec status is implemented, and CB36 reads the sorted `Playground`, `Usage`, `Variants`.
  - [x] Code change (DD-22): drop the own-`scope`-key distinction in `au-code-block/internal/highlight-result.ts` and the `'scope' in segment` render branch. Tests first: the amended `AC-6.CB11` (`au-code-block.spec.tsx`) and `AC-6.CBU4` with `toStrictEqual` (`tests/data-display/code-block-highlight.unit.ts`).
  - [x] Code change (DD-23): declare `@Prop() code?: unknown` in `au-code-block.tsx` and drop its `eslint-disable`. Test first: `AC-6.CBU8` (new `tests/data-display/code-block-types.unit.ts`).
  - [ ] Phase 6: screen-reader check (copy name/description, single "Copied" announcement, scroller group name, silent line numbers, `mark` verbosity) and Firefox/WebKit measurements (shadow selection copy, counter alt text, overflow `ResizeObserver`, native focusable scrollers).
  - [x] Step 8 tokens/observers: the global code-surface tokens are the fallbacks of `--aurora-code-block-*` (`AC-8.TK6`), and the overflow observer moved onto `observeSize`. Spec: `docs/specs/phase5-step8-foundations.md`, sections 1 and 5.
  - [ ] Later: global default highlighter, copy transform, start-line offset, sticky gutter, actions slot (spec Q1 to Q5).
  - [ ] Wrap plus line numbers renders lines as inline-block `generic` nodes; CB28 covers only the non-wrap case.
- [x] `au-divider` (P0, 25 uses) and `au-avatar` (P0, 24 uses): divider = `role="separator"` or `<hr>`, orientation, inset, optional label; avatar = image, initials or icon fallback, sizes, group, decorative vs named.
  - Done as `au-divider` (layout) and `au-avatar` (data-display). Deviations: the divider is a `div` with `role="separator"` (an `<hr>` cannot hold a label); `au-avatar-group` is deferred to a README recipe; no status dot. Spec: `docs/specs/phase5-step6-divider-avatar.md`.
  - [ ] Phase 6: screen-reader check (is a labelled separator's text read twice? avatar naming) and Firefox/WebKit measurements; `Intl.Segmenter` fallback for initials.
  - [ ] Step 8: the avatar `complete` check under hydration. Later: `au-avatar-group`.
  - [x] Designer: done (DD-25, DD-26, DD-48, DD-49). DV15, AV18, CB36 and every other `listStoryNames` criterion read the sorted `['Playground', 'Usage', 'Variants']`, the divider/avatar status is implemented, and AV10 says the `img` fills the base's padding box so the border stays a ring.
- [x] `au-chip` (P0, 33 uses): static, selectable (`aria-pressed`) and removable variants; the removal control has its own accessible name; decide how it relates to `au-badge`.
  - Done as a separate `au-chip` (not an `au-badge` extension): two sibling native buttons (toggle with `aria-pressed`, remove with its own name), the user-only `au-chip-change` and the cancelable `au-before-remove` (not `au-before-dismiss`), Delete/Backspace removal and focus moved to a neighbor. Spec: `docs/specs/phase5-step6-chip.md`.
  - [ ] Phase 6: screen-reader check (pressed state, remove name, Delete/Backspace in browse mode, focus after removal) and Firefox/WebKit measurements (`aria-labelledby` across a slot, the 24px hit area).
  - [x] Step 7: decide whether a selectable chip set should be `au-segmented-control`. **Verdict (SG-D13):** a set of selection-only chips that needs one tab stop, a group name or a form value **is** `au-segmented-control multiple`; `au-chip` is not a supported item (its inner toggle button is its own tab stop and would fight the roving tabindex). A row that mixes removable and static pills, or wraps freely as independent filters, stays a list of `au-chip`. See the "Chip row or segmented control" section of the `au-chip` README.
  - [ ] Later: after-event for removal, a `{label}` template for the remove name, color intents.
  - [x] Designer: decided (DD-27 to DD-29). A selectable chip with no label must warn too (its toggle has no name). The `soft` background must fall back to `color-mix(in srgb, var(--aurora-color-text) 10%, var(--aurora-color-canvas))`, so it is distinct from a canvas page (`--aurora-color-surface-muted` is too close to the canvas in the default and glass themes). CH17's pseudo-element hit area is accepted (CH-D11).
  - [x] Code change (DD-27): `au-chip` logs `au-chip:missing-label` for a selectable chip with an empty label. Test first: `AC-6.CH25` in a new `au-chip.selectable-warnings.spec.tsx`.
  - [x] Code change (DD-28): the `soft` chip background falls back to `color-mix(in srgb, var(--aurora-color-text) 10%, var(--aurora-color-canvas))` in `au-chip.scss`. Test first: `AC-6.CH24` in `tests/e2e/chip.spec.ts`; CH16 must stay green in all six themes.
- [x] `au-accordion` (+ item) (P0, 5 uses): prefer native `<details name>` semantics, single/multiple mode, an optional Flux-driven height animation behind reduced motion.
  - Done as `au-accordion` and `au-accordion-item` (native `<details>`/`<summary>` per item with a real heading inside `summary`; single mode enforced by the parent because native `name` grouping does not cross shadow roots; the generic after-event `au-toggle`; CSS-only `::details-content` height animation behind reduced motion). The Flux-driven height stays in Step 8. Spec: `docs/specs/phase5-step6-accordion.md`.
  - [x] Designer: all three accepted (DD-30 to DD-32). D12 now describes literals pinned to `internal/accordion.ts` by AC-6.ADU1 (a literals-only file loads in plain Node ESM, an extensionless re-export does not yet). D5 is clarified: `au-toggle` fires on every real change after the first render, and the initial state is never reported. The `stories/.gitkeep` is listed.
  - [ ] Phase 6: screen-reader check of the heading inside `summary` (fallback: APG `h3 > button`), Firefox/WebKit measurements, real find-in-page. Step 8: Flux accordion height, `au-nav-group` parity (`au-toggle`, CSS animation).
- [x] `au-stat` (P1): label + value + trend/delta slot, tabular numerals, optional live region, unit. Listed as "statistic" in the catalogue examples; metric tiles are repeated by hand across the Visual Lab and benchmarks. Done in Step 9 (`docs/specs/phase5-step9-stat.md`).
- [x] `au-list` / `au-list-item` (P1, 3 uses): semantic list with leading/trailing slots and an interactive variant. Done in Step 9, admitted for the link row only (`docs/specs/phase5-step9-list.md`).
- [x] `au-table` (P1, 5 uses), done in Step 9 as an enhancer of a consumer `<table>` (`docs/specs/phase5-step9-table.md`); was under "Not now": semantic styling, sortable headers (`aria-sort`), sticky header, responsive overflow wrapper, no virtualization. Revisit when forms and overlays are stable.
- [x] `au-skeleton` (P2): reduced-motion-safe placeholder with `aria-busy` guidance. Done in Step 9, admitted narrowly (`docs/specs/phase5-step9-skeleton.md`).

### Step 7 — Form and action additions (requested by the `re;Flux` docs frontend)

- Moved to Step 5 (done there, not repeated here): `au-button` ARIA state and link mode (P0, change to an existing component). The navigation components reuse its link contract, so it was specified and built with them.
- [x] `au-segmented-control` (or `au-toggle-group`) (P0): single/multi select with radio-group or toggle semantics chosen by a prop, roving focus, form-associated when single. 7 `aria-pressed` groups and the scenario/render-target/engine pickers today.
  - Done as `au-segmented-control` + `au-segmented-option` in `forms` (Step 7 Part 1): `multiple` switches between radio and toggle semantics, one tab stop, form-associated in both modes (a multiple group submits one `FormData` entry per selected option). Spec: `docs/specs/phase5-step7-form-action.md`, section 1. Its `theme-switcher` `Usage` section is the runnable recipe of the theme service (Step 7 Part 7).
- [x] `au-slider` (P0): form-associated native `<input type="range">`, value text, min/max/step, optional marks, vertical; dual-thumb deferred. 8 hand-wired range inputs with their own value readouts back the playground parameter controls.
  - Done as `au-slider` in `forms` (Step 7 Part 2): a native range in the `au-input` shell with a pure `sanitizeRangeValue`, a number `value`, `default-value`, a JS-only `formatter` (readout and `aria-valuetext`), decorative `marks`, `show-value`, and `orientation="vertical"` (the SL-D8 spike passed: ArrowUp increases, native `orientation: vertical`). Spec: `docs/specs/phase5-step7-form-action.md`, section 2.
  - [x] Designer: confirmed (DD-33). `AC-7.SL2` now expects `0` for the stepped fixture and `4` for an unstepped `value="7"`, as SLU1 and Chromium.
  - [x] Designer: both confirmed (DD-34, DD-35). `AC-7.SL11` asserts the input's `aria-valuetext` attribute plus the CDP role and name (the spoken text is Phase 6), and SL-D8 says the vertical size is the input's `inline-size`.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the slider's value text (`aria-valuetext`), its vertical orientation and the decorative marks; Firefox and WebKit measurements of the vertical range through `writing-mode` and of the `::-moz-range-*` track and thumb.
  - [ ] Test notes: the thumb and the track fill are pseudo-elements that `getComputedStyle` does not report in Chromium, so the slider's e2e reads painted pixels (a screenshot read in the page) for the fill, thumb and forced-color checks, and the authored thumb rules for the motion check. System colors such as `Highlight` are painted with an alpha, so the forced-colors check compares against the color blended over the canvas.
- [x] `au-menu` (+ item) (P1): menu-button pattern on top of `au-popover`, typeahead, Escape/arrow handling.
  - Done as `au-menu` + `au-menu-item` in `overlays` (Step 7 Part 3): `au-menu` is its own `popover="auto"` host (not nested in `au-popover`, spec deviation 4) that shares the popover lifecycle with `au-popover` through the extracted `overlays/internal/popover-controller.ts` (the popover spec and e2e suites pass unmodified). Focus moves into the menu on open, arrows, Home, End and typeahead move between items (disabled items stay focusable), Enter and Space activate through `item.click()`, Tab closes it, and `au-menu-select`, `au-open` and `au-close` carry the events. `menuitemcheckbox` and `menuitemradio` items are included. The two "Grouped components" deviations (role on the host, focusable disabled items) are in `docs/COMPONENT_CONVENTIONS.md`. Spec: `docs/specs/phase5-step7-form-action.md`, section 3.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the menu's name from its trigger, the expanded state and `haspopup` on the trigger, Tab out of the menu and typeahead. Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements of the menu: focus after Tab (MN13, MN-D7: the focus restore of `hidePopover()` followed by the default Tab action), Escape inside a modal `au-dialog` (MN15), `:focus-visible` on a scripted `focus()` of an item, and the `position-area` placement with the JS fallback.
  - [x] Designer: accepted as MN-D5a (DD-36). The coalesced re-open dispatches nothing and leaves focus on the trigger. A popover is not rendered at `beforetoggle`, so focusing there cannot work, and a script that re-opens awaits `au-close` first.
  - [ ] Test notes: the menu's happy-dom spec cannot focus a disabled item (happy-dom refuses to focus any element whose `disabled` property is true), so the spec installs a small shim that hides the property while `focus()` runs, and Chromium e2e covers the real behavior. A checkable item reserves space for its check indicator, a plain item does not, so labels in a mixed menu do not align; align them in the consumer with `--aurora-menu-item-padding-inline` if needed.
- [x] `au-drawer` (P1): modal and non-modal, side placement, focus trap and scroll lock shared with `au-dialog`.
  - Done as `au-dialog placement="center | start | end | top | bottom"` (Step 7 Part 4), not a new tag (spec decision X6): `placement` is reflected, pure CSS and live (no native call, no event), edge-attached with the full cross axis, `size` for `start` and `end`, `--aurora-dialog-drawer-block-size` for `top` and `bottom`, a `--aurora-dialog-drawer-gutter` strip of backdrop, a `translate` slide behind reduced motion, and a non-modal side panel. Focus, Escape, light dismiss, events and naming are the dialog's. The scroll lock is the README recipe, with `overscroll-behavior: contain` on the body. The `Overlays/Dialog` story gained four `placement-<value>` variants and the `drawer`, `drawer-non-modal` and `drawer-navigation` Usage sections (still three stories). Spec: `docs/specs/phase5-step7-form-action.md`, section 4.
  - [x] Designer: `AC-7.DR3` contradicted `AC-7.DR12` for two catalogue assertions in `dialog.spec.ts`. Resolved: those two exact lists now include the three drawer sections and four placement variants (dialog e2e 44 of 44 in Chromium).
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the drawer (name, focus on open, return focus) and of the drawer navigation; Firefox and WebKit measurements of the `translate` entry with `@starting-style`, `:host(:dir(rtl))` for the mirrored slide, the `dvb` units and the scroll lock with `html:has()`.
  - [ ] Step 8: the exit animation per placement (the drawer leaves with the dialog's exit transition today), part of the dialog and drawer choreography item below. Scroll lock: CSS recipe, no script (Step 8 section 4); the scripted scroll lock sub-goal is closed by that verdict.
- [x] `au-combobox` + listbox (P1): ARIA 1.2 combobox with async options and announcements, for the API reference search and a command palette. Lifted from "Not now" (spec X7).
  - Done as `au-combobox` in `forms` (Step 7 Part 5): an editable combobox with a `manual` popup listbox (list autocomplete with automatic selection: the first enabled result is active and Enter commits it), data `options` (JS only), local `contains` or `starts-with` filtering and `filter="none"` for the async recipe, `value` and `query` as separate mutable props (the form value is the selected option's `value`; free text reverts on blur and an emptied input clears), polite result and loading announcements through the document announcer, and form association with computed `required` validity. The popup is a popover shown with `showPopover({ source })`, anchored to the field with the shared anchored helpers, which moved to `src/shared/anchored/` (the popover, tooltip and menu suites pass unmodified). Spec: `docs/specs/phase5-step7-form-action.md`, section 5.
  - **Listbox verdict (spec 5.6):** a standalone `au-listbox` is **not built**; the listbox stays internal to `au-combobox`. Single selection is `au-radio-group` or `au-segmented-control`, multiple selection is `au-segmented-control multiple` or checkboxes, and a list of commands is `au-menu`. Revisit when two consumers ask for a persistent, focusable selection list.
  - [x] CX17 (Escape inside a modal `au-dialog`) passes in Chromium: the first Escape closes only the popup (`preventDefault()` on the `keydown`, no workaround), the second closes the dialog.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the combobox's active option, result and loading announcements, `aria-busy`, and the popup inside a modal dialog. Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements of the combobox: the `manual` popup inside a shadow root with `showPopover({ source })` and the implicit anchor, `position-area` with the script fallback, Escape in a modal dialog (CX17), and `scrollIntoView` of the active option.
  - [x] Designer: confirmed (DD-37). CX-D5 now says an emptied input with a selection clears on Enter, and with no selection Enter commits the active option.
  - [x] Designer: decided (DD-38). Rendering options in the closed popup is accepted. An **unedited** label shows the whole list, with the selected option active, and the first user edit starts filtering (CX-D3 amended).
  - [x] Code change (DD-38): `au-combobox` filters only after a user edit since the last commit, revert or programmatic write. Test first: `AC-7.CX19` in `au-combobox.spec.tsx`.
  - [x] Designer: confirmed (DD-39). `AC-7.CX14` states the replace-pending rule and the wait for the announcer interval. CX18 and every other `listStoryNames` criterion read the sorted order.
  - [x] Pre-existing: the `glass` theme with `data-aurora-color-scheme="dark"` does not override `--aurora-color-focus`, so the focus color (`#2458c6`) is 2.78:1 against its canvas (below 3:1). It affects every control that uses the token; the combobox's active bar uses the primary color instead. Fixed in Step 8 (`--aurora-color-focus: #b6c7ff` in glass dark, 10.66:1 against the canvas): `AC-8.TK4` in `tests/e2e/theme-tokens.spec.ts`.
  - Test notes: `tests/helpers/popover-stub.ts` also defines `showPopover` and `hidePopover` on the base class of built-in elements, because the popup is a plain `div` in a shadow root and happy-dom elements do not inherit from `window.HTMLElement.prototype`. The shared `showPopover` stub records `{ source }`.
- [x] `au-number-input` and `au-field` (P2): form-associated stepper; a field wrapper that wires label, hint, error and description.
  - Done as `au-number-input` and `au-field` in `forms` (Step 7 Part 6). `au-number-input` is a thin component on a native `<input type="number" inputmode="decimal">` in the `au-input` shell, with two named stepper buttons that are `tabindex="-1"`, keep focus in the input, step through the pure `stepNumber` helper and dispatch host `input` then `change`; the `au-input` README routes stepper needs to it. `au-field` is a layout-only shadow DOM around the consumer's own label, control, hint and error, which it wires (ids, `for` or `aria-labelledby`, `aria-describedby`, `aria-invalid`, required marker) for **native and third-party controls only**; an Aurora control as its child logs one warning and is not wired. Neither changes `src/domains/dependencies.json`. Spec: `docs/specs/phase5-step7-form-action.md`, section 6.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the number input (the spinbutton announcement after a stepper click, the stepper buttons in browse mode) and of `au-field` (the label, hint and error descriptions, and whether an error slotted into the polite live region inside the shadow root is announced). Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements: hiding the native spin buttons (`appearance: textfield`, the WebKit spin pseudo-elements), whether a pressed stepper keeps focus in the input (`pointerdown` `preventDefault()`), and the stepper RTL order.
  - [x] Designer: confirmed (DD-40). NI-D3 now describes the native `stepUp()` algorithm that `AC-7.NIU1` specifies.
  - [x] Designer: confirmed (DD-41). NI-D5 says the number input resets to its initial value, as `au-input`.
  - [x] Designer: all three readings confirmed (DD-42 to DD-44). FD-D2 keeps a consumer's `aria-labelledby` and leaves the error id out while the error is blank, FD-D4 waits for `customElements.whenDefined`, and `AC-7.FD2` asserts the blank-error `aria-describedby`.
  - [x] Pre-existing: `--aurora-color-surface-muted`, which `au-input`, `au-textarea`, `au-select` and `au-combobox` use for their disabled and read-only fills, was not defined by any theme, so the literal light gray always applied and the fill stayed light in the dark themes (an axe color-contrast failure for a read-only field). Fixed by defining the token in every theme (`#f0f2f5` default, `#243044` dark and glass dark, `#e9edf4` glass, `#f5f5f5` minimal, `#262626` minimal dark); `au-number-input` now uses the token too instead of mixing the surface with the text color. The token is also the hover or track fill of `au-switch`, `au-navbar`, `au-nav-link`, `au-nav-group`, `au-tab` and `au-accordion-item`, which previously fell back to literals and now follow the theme. Tests: `AC-3.M1` to `AC-3.M3` in `tests/e2e/color-tokens.spec.ts`.
  - Test notes: the first `au-number-input` commit shipped a placeholder stylesheet by mistake and the e2e run caught it (the next commit adds the real one). `tests/e2e/helpers/ax.ts` now also reports the `invalid` property (Chromium reports `false`, not undefined, for a node that is not invalid).
- [x] `au-splitter` (P2) and a theme provider/switcher (P2). The dark-only decision of the docs **no longer blocks** (spec 7.2): a dark-only app writes `data-aurora-theme="dark"` statically and ships no switcher, any other app uses `restoreTheme` and the recipe.
  - Done as `au-splitter` in `layout` (Step 7 Part 7): a focusable `role="separator"` between `start` and `end` slots with a percentage `value` (`min`, `max`, `step`), the window splitter keys (arrows, Home, End, Enter collapse and restore, RTL), pointer drag with capture (not snapped to `step`), a user-only `au-splitter-change` once per key and once at `pointerup`, and the split under the middle of a 24px hit area. Spec: `docs/specs/phase5-step7-form-action.md`, section 7.1.
  - Done as **no element**: the theme service `applyTheme`, `readTheme` and `restoreTheme` (`src/foundations/themes/theme.ts`, published at `@re-code/aurora/theme` and re-exported from the package root, with no import so it loads in plain Node ESM), `data-aurora-theme="default"` documented as the forced light theme, and a non-persistent `theme-switcher` section in the segmented control `Usage` story. A `<au-theme-provider>` fails "composition first" (catalogue). Spec: section 7.2; `docs/THEMING.md`.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the splitter's value announcement as it changes and of the separator's name and orientation. Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements: pointer capture and drag in the splitter (including `touch-action: none` on touch), the zero-size grid track with the overflowing hit area, the `::before` handle border in forced colors, and whether the `blocking="render"` module script in `docs/THEMING.md` holds the first frame in those engines (it is not measured outside Chromium; without support the fallback is a classic inline script).
  - [x] Designer: confirmed (DD-45). TH-D4 and `AC-7.TH2` document `<script type="module" blocking="render">`. The package ships no classic inline script in v1; `docs/THEMING.md` describes the consumer fallback, and the Phase 6 item above measures other engines.
  - [x] Designer: confirmed and relabeled (DD-46): `AC-7.TH3` is a `package`-level criterion verified by `npm run check:package`.
  - [x] Test change (DD-46): name the `./theme` checks in `scripts/check-package.mjs` after `AC-7.TH3`, so a failure traces to the criterion.
  - [x] Designer: confirmed (DD-47). `AC-7.SP5` asserts `aria-valuenow="40"` and the CDP node `value` 40, with `valueMin`, `valueMax` and `orientation`.
  - [ ] Pre-existing: `docs/COMPONENT_CATALOG.md` has the `au-combobox` section between the `au-divider` heading and its paragraph (under "Implemented layout components"); it should be moved to the forms section.

### Step 8 — Cross-cutting foundations (requested by the `re;Flux` docs frontend)

Extract only when two real consumers justify a stable contract; the docs app alone has the call-site counts below, which is the evidence the catalogue asks for. Spec: `docs/specs/phase5-step8-foundations.md` (measurements in its section 0, tasks in section 11, the disposition of every inline Step 8 item in section 12).

**Part A — in this step's spec (the executer ticks each box when its tasks are green):**

- [x] Observation controllers (P0): subscribe-based `observeVisibility`, `observeSize`, `observeMedia` and `observeMutations` with `AbortSignal` cleanup, public at `@re-code/aurora/observers`, cooperating with the Flux `MotionPreferences` visibility policy through a structural type (no Flux import); `au-toc`, `au-code-block` and `au-navbar` migrated. 33 `IntersectionObserver`, 37 `ResizeObserver` and 9 `matchMedia` hand-written sites in the docs app. Spec section 1.
- [x] Live-region announcer (P0): one polite/assertive queue per document shared by `au-toast`, `au-alert`, the copy button and the combobox. About 23 hand-built live regions today.
  - [x] Shared queue procedure (`AnnounceQueue`, moved out of the toast) and internal per-document announcer `announce()` in `src/shared/live-announcer/`, modal-aware. Spec: `docs/specs/phase5-step6-foundations.md`.
  - [x] Migrate `au-toast-region` onto the document announcer, add `cancelAnnouncement`, then publish the announcer at `@re-code/aurora/announcer` (Step 6 spec Q1: yes). `au-alert` never migrates (its slotted body is the live region). Spec section 2.
  - [ ] Phase 6: screen-reader check of announcer texts (first text, keyed re-announcement, after a move into a modal, toast and `announce()` at once).
- [x] Clipboard service (P0): `copyText` with permission handling, a fallback and a result event (`au-copy`); public at `@re-code/aurora/clipboard`. Spec: `docs/specs/phase5-step6-foundations.md`.
  - [ ] Phase 6: measure the clipboard in Firefox and WebKit (activation, fallback after rejection, inside a modal, cross-origin iframe) and the unfocused-document `writeText` rejection; check whether the fallback's brief textarea focus is spoken.
  - [ ] Packaging: `dist/collection` service modules (`./clipboard`, `au-toast/service`) have extensionless relative imports and do not load in plain Node ESM (bundlers are fine); this conflicts with the spec's SSR claim. The new `./observers`, `./announcer` and `./flux` modules share this limit (bundlers only); not in the Step 8 spec.
- [x] Single Flux copy (P0): `@re-code/flux` must not resolve to a second copy when Aurora is used next to Flux (two `FrameCoordinator` singletons mean two animation clocks and animations invisible to Flux metrics). Decided: `@re-code/flux` and `rxjs` become optional peer dependencies (dev-pinned for tests), `provideFlux()` at `@re-code/aurora/flux` lets the application hand Aurora its own copy, a runtime check warns once when two `frameCoordinator` objects are seen, and the README documents bundler aliasing. Spec section 3.
- [x] Focus management helpers (P1). Decided: trap, restore and `inert` are native in every component today, so none is extracted or published; only `deepActiveElement` moves to the internal `src/shared/focus/` (used by `au-chip`, the clipboard and the toast region). Outside-pointer dismissal is not focus management. Spec section 4.
- [x] Token additions (P1): `--aurora-color-info` (done in Phase 2), code-surface and code font tokens, elevation tokens and focus-ring tokens in `tokens.json`, an alias rule that follows subtree themes, the glass-dark focus color, and `au-code-block` and the overlay shadows on the new tokens. Spec section 5.
- [x] Custom Elements Manifest plus Vue-friendly type metadata (a `GlobalComponents` augmentation at `@re-code/aurora/vue`) so `au-*` tags are typed in `.vue` templates, checked against the package exports, the public types and the READMEs (extends the Phase 2 manifest item). Spec section 6.
- [x] Lucide mapping for the 70 `mdi-*` icon names the docs use, as a separate data module at `@re-code/aurora/icons/mdi`; no alias is needed in the icon constants (69 names have a canonical Lucide target, `github` is a consumer-registered `custom:github`). Spec section 7.
- [x] `au-icon` build and chunk cost (P1, measured): a ten-icon consumer emitted 2,000 files, a names object of 17.7 KB gzip in the entry chunk and a 40.7 KB gzip import map. Fix: no global name list, core component icons as their own lazy chunks, opt-in `enableIconAutoload()`, `registerLucideIcons()`, and a consumer-build budget check. Spec section 8. Done: the same consumer now emits 14 JS files and an entry of 13,037 B gzip (budgets `AC-8.IC1`, `AC-8.IC2` in `check:package`); breaking change to the old autoload default, migration note in `docs/ICONS.md`.
- [x] Selective generation of the Aurora utilities (P1): `utilities.css` is 36,031 B gzip (80 % breakpoint variants). A Sass `generate-utilities($families, $breakpoints, $layer)` API, prebuilt `utilities/base.css` and `utilities/responsive.css` layers, a class-name snapshot and a size budget check; class names unchanged. Spec section 9. Done: `generate-utilities` (also `@re-code/aurora/scss/utilities`), `dist/utilities/base.css` (6,991 B gzip) and `dist/utilities/responsive.css` (29,035 B gzip), `utilities.css` byte-identical (36,051 B gzip on the build of that task, which includes two focus-ring properties added by a token task), budgets 36,500 / 7,500 / 29,500 B, 4,442 classes in the snapshot. Tests: `AC-8.UT1` to `AC-8.UT8`; recipe in `docs/THEMING.md`.
- [x] Small gaps in existing components: an interactive/link card pattern for `au-card` (single link, one accessible name, correct focus ring), done as the `aurora-card-link` stretched-link class. Spec section 10. Done: the class in `styles.css`, `position: relative` on the card container, an inset focus ring on the link's `::after`, the README "Link card" section and the `link-card` section of the `Usage` story (still three stories). Tests: `AC-8.CD1` to `AC-8.CD7` (`tests/e2e/card.spec.ts`, Chromium, all six theme variants and forced colors).
- [x] A documented mobile/drawer presentation for `au-dialog`: done in Step 7 as `au-dialog placement` (see the `au-drawer` item above and the `au-dialog` README, "Drawer"). Re-verified for the Step 8 spec (section 10, CD-D5).

**Part B — out of scope for this step (each is its own later step):**

- [ ] Flux motion for components (P1): tab indicator (outputs: `--aurora-tabs-active-*`, see the Step 5 `au-tabs` item), dialog/drawer choreography, accordion height and toast enter/exit through `createFluxAnimation()`, always behind the reduced-motion policy; CSS stays for simple hover and colour transitions. Not designed in Step 8: it needs the optional-peer Flux integration of Part A first, and is a separate step.
- [ ] Prerender/hydration story (P1): Stencil hydrate or declarative shadow DOM, so statically rendered docs pages can include Aurora markup. Not designed in Step 8: it needs the Stencil hydrate decision first.
- [ ] Phase 6 browser and screen-reader items raised by Step 8 (the observers, the announcer, the link card and the icon resolution in Firefox and WebKit, with screen readers). Not designed in Step 8: they need the Phase 6 cross-browser and assistive-technology setup; the concrete checks are listed under the follow-ups below and in Phase 6.
- [ ] Real Vue app check of the `GlobalComponents` augmentation (`@re-code/aurora/vue`): a Vue 3 app with Volar (`vue-tsc`) that types `au-*` tags, props and `@event` handlers in a `.vue` template. Not done in Step 8: `AC-8.CE4` compiles a type fixture against a local stub of `vue`, so it proves the shape, not the behavior of the real language tools; it needs `vue` and `vue-tsc` as dev dependencies and a fixture app.
- [ ] (Partly done in Phase 6: see `scripts/check-tarball-consumer.mjs`; a real npm and pnpm install of the `.tgz` against the registry remains.) Consumer install of the packed tarball: `npm pack`, then install the `.tgz` into a clean directory (npm and pnpm) and build it with Vite, with and without `@re-code/flux` and `@lucide/icons`. Not done in Step 8: `scripts/lib/consumer-build.mjs` links the repository as `node_modules/@re-code/aurora`, so the package `exports` apply but not the tarball's own contents (`check:package` checks only the `npm pack --dry-run` file list). It needs a network-free install strategy or a Phase 6 CI job.
- [ ] Static `build-storybook`: `storybook build` and a Playwright run against the built site. Not done in Step 8: every e2e run uses `storybook dev` (`npm run storybook:e2e`), so a production Storybook build has not been exercised since the Step 8 changes (autoload call in the preview, the new exports).
- [ ] Phase 6: Firefox and WebKit runs (`PLAYWRIGHT_CROSS_BROWSER=true`) of the Step 8 e2e (`card`, `toast` with the document announcer, `theme-tokens`, `elevation-tokens`, the observers consumers) and screen-reader checks (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the announcer, the toast through it, the link card and the icon fallback slot. Not done in Step 8: it needs the Phase 6 setup; only Chromium was run.

**Follow-ups found while specifying Step 8 (not done in it):**

- [ ] Annotate `@slot`, `@part` and `@prop --` JSDoc on every component, then extend the Custom Elements Manifest and its check to slots, parts and CSS custom properties (spec CE-D4).
- [ ] Migrate the remaining observer sites (`au-tabs`, `au-dialog`, `au-sidebar-nav`, `au-field`, `au-select`, `au-menu`, `au-tooltip`, `shared/anchored/js-positioning.ts`) onto `src/shared/observers/` (spec OB-D8).
- [ ] A shared outside-pointer dismissal helper for `au-navbar` and `au-combobox`, if a third consumer appears (spec section 4).
- [ ] `web-types.json` for JetBrains IDEs, if requested (spec CE-D3).
- [ ] Phase 6: screen-reader check of toasts through the document announcer, including a toast dismissed before its text is written (spec 2.2).
- [ ] Phase 6: the link card in Firefox and WebKit (the containing block across the shadow boundary, `:focus-visible` on `::after`).
- [ ] `au-toast-region` behaviour change found in the migration onto the document announcer (R13): a region that is removed while at home no longer **pauses** its pending announcements. Spec R13 says they stop on removal; the document announcer does not depend on the region, so texts already queued are still written, and `dropState()` cancels them only for a second or dropped region (the region itself still pauses its timers). Designer decision needed: stop them on removal (cancel by key in `disconnectedCallback`, resume on reconnect) or accept the new behaviour and amend spec R13. Add a criterion first.
- [ ] `au-toast-region` forgets the keys of announced toasts after 60 s (`ANNOUNCED_KEY_TTL_MS`, so the `announcedKeys` map stays bounded). A key dropped from the map can no longer be canceled by `dropState()`; in practice a text is pending for seconds, so this only matters for a very long settle. Designer decision needed: confirm the 60 s rule or tie the key's lifetime to the toast's own, and document it in the toast spec. No criterion pins the number today.
- [ ] False `au-icon:unregistered` warning when an application registers icons **after** `au-icon` upgrades (for example `registerLucideIcons(...)` in a later module, or an `await`ed import): the icon renders its fallback slot and warns once per document and name, then renders the icon when the registry changes, but the warning is already logged. Decide whether the warning waits one task or a registry change, or is documented; add a criterion first (`AC-8.IC3` pins only the one-warning rule).

**Suggested order of the requests (by how much of the docs frontend each unblocks):** `au-tabs` and `au-navbar`; `au-sidebar-nav` and `au-breadcrumb`; `au-tooltip`, `au-popover`, `au-toast`; `au-code-block` with the clipboard service and the live-region announcer; then the small data-display and form set (divider, avatar, chip, accordion, segmented control, slider); the P1 items afterwards. The single-Flux guarantee and a published beta (Phase 6) are prerequisites for the frontend work, whatever the order of components.

### Step 9 — Components requested by the `re;Flux` docs frontend rebuild (2026-11-28)

`re;Flux` will rebuild its docs frontend on Aurora 0.2.0 and listed what is missing (`roadmap/design/aurora-basics-wishlist.md` and `frontend-design-proposal.md` in that repository, read only). Each item passed the admission criteria of `docs/COMPONENT_CATALOG.md` with a spec first, one commit per component, on the branch `feat/phase5-step9-flux-components`. No version change and no release: entries go under `[Unreleased]` in the changelog. Firefox, WebKit and screen-reader checks stay in Phase 6.

- [x] `au-stat` (P1, closes the Step 6 item): spec `docs/specs/phase5-step9-stat.md` (`AC-9.STU1` to `ST21`).
- [x] `au-kbd` (P1, new, narrowly admitted for key combinations): spec `docs/specs/phase5-step9-kbd.md` (`AC-9.KBU1` to `KB22`).
- [x] `au-list` and `au-list-item` (P1, closes the Step 6 item; admitted for the link row only): spec `docs/specs/phase5-step9-list.md` (`AC-9.LSU1` to `LS22`).
- [x] `au-table` (P1, lifted from "Not now"; an enhancer of a consumer `<table>`: sort, overflow scroller, sticky header): spec `docs/specs/phase5-step9-table.md` (`AC-9.TBU1` to `TB22`).
- [x] `au-skeleton` (P2, closes the Step 6 item; Flux has no call sites, admitted on catalogue grounds): spec `docs/specs/phase5-step9-skeleton.md` (`AC-9.SKU1` to `SK16`).
- [x] `au-progress` (P1): **built.** The Step 3 revisit condition is met (five Flux sites with hand-rolled themed progress). Spec `docs/specs/phase5-step9-progress-spinner.md` (`AC-9.PGU1` to `PG18`).
- **`au-spinner`: stays deferred.** No second Aurora consumer and no region-level loader that `aria-busy` plus text cannot express; the one Flux spinner sits in a button, which `au-button loading` covers. Verdict and revisit conditions: the spec above.
- **`au-link`: stays deferred.** Gates G1 and G3 are not met and G2's preconditions are false (hydration is open, the `.aurora-visually-hidden` utility does not exist). Verdict: `docs/specs/phase5-step9-link-verdict.md`. The Phase 2 `visually-hidden` utility item is now the cheapest, widest fix for the new-tab pattern.
- **`au-drawer`: not built, answer to Flux.** It already exists as `au-dialog placement="start | end | top | bottom"` (decision X6, Step 7).
- [ ] Phase 6: screen-reader checks (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) and Firefox/WebKit measurements for every Step 9 component (the per-spec lists). Includes: the `au-stat` announcements and the direction word, the `au-kbd` names and spaces between keys (Chromium needs a generated `::after` space, see below), the `au-list` link row, the `au-table` name, headers, spoken `aria-sort` and scroller group, sticky cells in the shadow scroller, the `au-skeleton` `:not(:defined)` rule and RTL shimmer, and the `au-progress` value text (`::-webkit-*`/`::-moz-*` pseudo-elements must stay in separate rules).
- [ ] Designer: amend the Step 9 specs where the build measured something else: `au-stat` ST-D5 (Chromium drops the whitespace-only text node between the direction word and the delta), `au-kbd` KD-D5/KD-D6 (a `.kbd__name::after` generated space is needed so keys do not read as "CommandK"), `au-table` TB10 (the scroller is reached before the sort buttons) and TB14 (indicator first on numeric headers), `au-table` invalid `sort-direction` rewritten to `ascending`.
- [ ] Test notes: `introduction.spec` AC-L27 is flaky in Chromium and **predates Step 9** (reports `au-code-block.hydrated` with empty `animationName`/`transitionDuration`: a read-timing race; it failed 5 of 6 runs against a manual Storybook on `main` at `150ca81`). Poll the styles instead of reading once. Under heavy machine load several e2e tests (AC-L3, L5, L13, L19 to L22, L43) time out and pass on rerun.
- [ ] `au-button` does not forward `aria-keyshortcuts` (found by the `au-kbd` spec, Q6); decide and add a criterion first.

### Not now

- `au-stack`, `au-grid` and similar wrappers: covered by the flex/grid utilities, so they fail the admission criteria.
- Date picker: revisit only after forms and overlays are stable; it has no docs-frontend evidence. (The combobox left this list in Step 7 and is built; the table moved to Step 9.)

## Themes with their own character (between Phase 5 and Phase 6)

Spec: `docs/specs/phase5-themes-identity.md`. Tests: `tests/foundations/theme-identity.unit.ts` (`AC-T1` to `AC-T7`) and `tests/e2e/theme-identity.spec.ts` (`AC-T8`, `AC-T9`).

- [x] Overlays and cards read one backdrop token with a fallback (dialog, popover, menu, combobox, navbar, sidebar-nav, toast, glass card).
- [x] Glass is clearly visible in light and dark: colorful canvas effect, 24px blur with saturation, translucent overlays (`--aurora-effect-overlay-alpha`, amends D15) and a bright inset edge.
- [x] `dark` (depth: shadows, sheen, glow) and `minimal` (ink on paper) have a documented character of their own (`docs/THEMING.md`).
- [x] AA contrast verified for the four themes and both schemes against the worst canvas color, plus reduced transparency.
- [x] `prefers-reduced-transparency` and `forced-colors` still remove blur and make surfaces opaque.
- [ ] Phase 6: check the new themes in Firefox and WebKit (`backdrop-filter` with `saturate()`, relative color syntax for the overlay alpha) and with screen readers.
- [ ] `AC-7.SP5` (`tests/e2e/splitter.spec.ts`, the `ArrowLeft` and the vertical-variant tests) is flaky in Chromium and **predates the themes work**: `--repeat-each=10` of `-g "AC-7.SP5"` (4 tests, 40 runs) failed at least 2 times on `493f8f1` (before the themes commit `4a7375f`) in one run and 0 times in a second run, and 3 times on `c45db4a` (main with the themes). The failure is `toBeCloseTo` receiving `0` where a pane size of 80 was expected, so the pane size is read before the keyboard step has laid out. Not fixed here; find the race (poll the size instead of reading it once) in its own change.
- [ ] `au-navbar` blurs both the bar and its collapsed panel; nested backdrop filters see only the bar's own content in Chromium, so check the panel against the page in the visual review.

## Phase 6 — Release readiness

- [x] Verify npm tarball exports and clean consumer installations. `scripts/check-tarball-consumer.mjs` (in `check:package`) installs the packed tarball into a clean directory with a network-free layout (the tarball unpacked as `npm install` places it, its `dependencies` linked) and checks every export target, Node ESM and CJS imports of the plain modules (`clipboard`, `theme`, `observers`, `announcer`, the toast service, every `*/constants` sidecar, `tokens`), TypeScript declarations including `./vue`, the CEM, a Vite build of every subpath without Flux and rxjs, and a `<script type="module">` page that hydrates `au-button` in Chromium. It found and fixed three defects: extensionless specifiers in `dist/collection` (Node ESM could not import the sidecars), unexported `ButtonSize`/`ButtonType`/`ButtonVariant`/`LabelSize` in `components.d.ts`, and a missing `au-menu-item/tests` directory on a fresh checkout. Not covered: a real `npm install` and `pnpm install` of the `.tgz` (they need the registry for `@re-code/basics`; see the follow-ups).
  - [ ] Follow-up (owner decision): with `skipLibCheck: false` a consumer sees TS2320 in `components.d.ts` (`HTMLAuButtonElement` and others cannot extend `HTMLStencilElement`: the `ariaCurrent` and `ariaLabel` props are `string | undefined`, the DOM types are `string | null`). Fixing it changes public prop types; `skipLibCheck: true`, the default of most templates, is unaffected.
- [ ] Verify Chromium, Firefox, and WebKit where component behavior warrants it. **Blocked by download permission:** Firefox and WebKit are not installed in the Playwright cache (Chromium only). The checklist per component and the commands are in `docs/CROSS_BROWSER.md`; every Firefox and WebKit item in this file stays open.
- [ ] Complete accessibility review including manual keyboard and screen-reader workflows. The manual script (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari, steps and expected results per component) is `docs/SCREEN_READER_GUIDE.md`; it has not been run, so the screen-reader items below stay open.
- [ ] Measure the toast spikes S14 to S25 (`docs/specs/phase5-step4-toast.md`) in Firefox and WebKit, especially the re-parenting of the region into a modal (R11) and the top-layer re-show (R14).
- [ ] Screen-reader checks of toast announcements (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari): the first toast after the region is auto-created, a dedupe re-announcement, a `danger` toast, and an announcement right after the region moves into a modal `au-dialog` (R10 settle delay).
- [ ] Manually check `au-alert` announcements with the `dynamic` section of the `Usage` story (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari), especially slotted light-DOM content inside a shadow live region under WebKit + VoiceOver; see the manual checks in `docs/specs/phase5-step3-feedback.md`.
- [ ] Screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the `au-button` forwarded `pressed`, `expanded`, `haspopup`, `controls` and `current` states, and of the host `generic` artifact (`docs/specs/phase5-step5-button-aria-link.md`, B2). A double announcement there blocks release of this contract (the fallback is non-`aria-` property names, a breaking change).
- [ ] Measure the `au-button` spikes S1, S4, S5, S7 and S8 (`docs/specs/phase5-step5-button-aria-link.md`) in Firefox and WebKit.
- [ ] `au-tabs`: screen-reader check, and Firefox and WebKit measurements of the indicator and `<template>` stamping (see the Step 5 `au-tabs` item).
- [x] Confirm the license, add repository metadata, changelog, and release policy. Done: `repository`, `bugs` and `homepage` in `package.json` (from the `origin` remote), `CHANGELOG.md` and `docs/RELEASE.md` (versioning, release checklist). Licence decided by the owner on 2026-11-28: MIT, copyright holder `re-code` (`LICENSE`, `license` field, README section).
- [x] CI and Pages deploy workflows (`.github/workflows/ci.yml`, `pages.yml`; `docs/CI.md`, spec `docs/specs/ci-pages-deploy.md`, test `tests/ci-workflows.unit.ts`). Verified locally: the workflow tests, a Storybook build served under `/re-aurora/` (`npm run check:pages`) and the `Introduction` landing loading in Chromium from that prefix. **Pending the owner:** push, **Settings > Pages > Source: GitHub Actions**, and the first run on GitHub (see `docs/CI.md`).
- [x] Publish the first release, `0.2.0`, to npm on `latest` with no beta tag (owner decision, 2026-11-28). Published by the owner on 2026-11-28; reported in chat and not verified from this repository. The `re;Flux` docs frontend plans to consume Aurora as a published package, and that repository forbids committing `file:` or `link:` specifiers, so a published beta is a prerequisite for that work.
- [ ] Publish `0.3.0` (Step 9 components for the `re;Flux` frontend) to npm on `latest`: version, changelog and tarball check prepared on 2026-11-29; push, `npm login` and `npm publish --access public` are the owner's (explicit approval required).

## Phase 7 — Optional ecosystem integrations

- [ ] Evaluate Basics integration only for demonstrated reusable utility needs.
- [ ] Add the Flux adapter for advanced motion without making Flux mandatory.
- [ ] Keep framework integrations separately versioned and optional if demand justifies them.

No npm publish, remote repository creation, push, commit, or `re;Flux` migration is part of the current work.
