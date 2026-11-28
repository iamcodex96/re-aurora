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
- [x] Add a semantic `--aurora-color-info` token (with default, dark, glass and minimal values), then point `au-badge` and `au-alert` at it instead of their component-level info fallbacks. Done: `#205a9a` (default, glass and minimal; the earlier `#2563a6` fell to 4.4:1 on the glass canvas), `#8ec5ff` (dark and glass dark), `#93c5fd` (minimal dark); the `COLORS.info` utility value in `constants.json` is now `var(--aurora-color-info)` (it was the primary color), so `.text-info`, `.bg-info` and `.border-info` follow the token. Tests: `AC-3.I1` to `AC-3.I3` in `tests/e2e/color-tokens.spec.ts`.
- [ ] `au-toast` still keeps its info accent as a component-level literal (`#2563a6` in `au-toast.scss`); point it at `--aurora-color-info` like `au-badge` and `au-alert` (found while adding the token, outside that item).
- [ ] Add a `visually-hidden` utility class (`.aurora-visually-hidden`, and a Sass mixin that components reuse instead of private copies such as `.button__visually-hidden`), documented with the new-tab link pattern from `docs/specs/phase5-step5-link.md`.

### Platform and packaging hardening

- [ ] Validate Sass package imports from a clean consumer project.
- [ ] Verify theme inheritance through Shadow DOM with the first real custom element.
- [ ] Verify generated package export maps and tree-shaking against actual components.
- [ ] Add a Custom Elements Manifest and check it against public component metadata.
- [ ] Complete keyboard, forced-colors, reduced-motion, and screen-reader test conventions.
- [x] Make component specs robust to new components: after a new component is added, specs timed out with `Unknown variable dynamic import: ./p-<hash>.entry.js` until `node_modules/.vitest-cache` was cleared (the cached transform of the Stencil lazy loader keeps the old entry list, because Vitest keys it by content and a rebuild that only adds entries leaves the loader unchanged). Fixed with `lazyEntryCachePlugin()` (`scripts/lib/vitest-lazy-entry-cache.mjs`) on the `component` project, which adds the `*.entry.js` listing to the cache key; `check:vitest-config` (part of `npm test` and `npm run check`) fails when it is not registered. Tests: `AC-4.1` to `AC-4.6` in `tests/foundations/vitest-lazy-entry-cache.unit.ts`.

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

**Storybook story convention.** Every component ships exactly three stories: `Playground`, `Variants`, `Usage` (see `docs/COMPONENT_CONVENTIONS.md`, "Tests and stories"). Migrating the existing components is tracked below, one step per session:

- [x] Data display (`au-badge`, `au-card`).
- [x] Actions and primitives (`au-button`, `au-icon`).
- [x] Forms (`au-label`, `au-input`, `au-textarea`, `au-checkbox`, `au-radio`, `au-radio-group`, `au-switch`, `au-select`).
- [x] Layout and feedback (`au-container`, `au-alert`, `au-toast`).
- [x] Overlays (`au-dialog`, `au-popover`, `au-tooltip`).
- [x] Navigation (`au-navbar`, `au-nav-link`, `au-nav-group`, `au-sidebar-nav`, `au-breadcrumb`, `au-tabs`, `au-toc`).
- [x] Add a lint or `check:storybook` rule that fails when a component has any story other than the three.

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
- [ ] Revisit `au-spinner` / `au-progress` against the spec's conditions with new evidence from the `re;Flux` docs frontend (3 `UiProgressLinear` uses plus benchmark-run and lazy-route loading states). The verdict stays with this repository's admission criteria.

### Step 4 — Overlays

- [x] `au-dialog` on the native `dialog` element (focus trap, Escape, inert background, return focus). Spec: `docs/specs/phase5-step4-overlays.md`.
  - [ ] Designer to confirm three unspecced decisions: scrolling body gets `tabindex="0"`, non-modal dialog is fixed at the block-end/inline-end corner, component-started close commits in a microtask. Also: the CSS keys on the live `non-modal` attribute, so toggling it on an open modal repositions it (spec D2 says next open).
  - [ ] Decide `autofocus` / `delegatesFocus` for Aurora controls (spec Q6; `au-button` and `au-input` do not honor `autofocus`).
  - [x] Pre-existing bug: `au-button variant="danger"` has 1.68:1 contrast in the dark theme (axe serious). Fixed in Step 5 with `--aurora-color-danger-contrast` (AC-5.D1, `docs/specs/phase5-step5-button-aria-link.md`). Re-verified in Chromium in all six theme variants (default, dark, glass, glass dark, minimal, minimal dark; contrast and axe, also on hover): `tests/e2e/button-danger-contrast.spec.ts`.
  - [ ] Phase 6: Firefox/WebKit and screen-reader checks of `au-dialog` focus, and relative-color support for its opaque surface.
- [x] Before box 2: cross-scope anchoring spike with support matrix, and the trigger-ARIA contract through `au-button` (spec Q1). Spec addendum: `docs/specs/phase5-step4-popover-tooltip.md` (Part C). Only Chromium was measured. The Firefox and WebKit matrix is a Phase 6 item.
- [x] `au-popover` and `au-tooltip` on the Popover API and anchor positioning, with a documented fallback. Spec: Part C.
  - Note: Part C supersedes Part A's A.3 item 2. The Popover API becomes a hard minimum with a degraded in-flow mode instead of an in-place fallback (C4). It also adds `popovertarget` and `aria-describedby` forwarding to `au-button` (C8), a change in `actions`.
  - [ ] Designer to sign off two implementation deviations: placements use `self-` logical keywords (the C.3 table was wrong for RTL), and O13/C3 `display`/`overlay` transitions were dropped (opacity-only entry, no exit animation) because they defeat the `display: none !important` guard.
  - [ ] Phase 6: measure the C.1 support matrix in Firefox and WebKit (`PLAYWRIGHT_CROSS_BROWSER=true`) and screen-reader check the forwarded description and expanded state on `au-button`.
  - [ ] Later: `interestfor` for `au-tooltip` once cross-engine; `aria-describedby` forwarding on other controls (Q8); late-bind retry for a tooltip trigger added after the tooltip.
  - [x] Pre-existing: 4 failures in `tests/e2e/components.spec.ts` (typography story, au-badge variants, au-badge non-interactive/axe, au-card composition). They no longer reproduce: the file passes in full in Chromium on the current HEAD (38 of 38). The card composition test was rewritten for the three-story layout (the `Composition` story became `Playground` and `Usage`), and the typography and badge tests changed in the same story-migration range (`d2786b1`, `f7b05e2`, `3e79554`); the failures were not reproduced on the old HEAD, so that range is the likely fix, not a proven one. No test or component change was needed.
- [x] Before box 3: spike that toast announcements and actions work while a modal `au-dialog` is open (spec Q3). Spec: `docs/specs/phase5-step4-toast.md` (Part D); result: the region must move into the topmost modal dialog.
- [x] `au-toast` last, after a global queue contract is specified.
- [x] `au-toast` reuses the `au-before-dismiss` event from `au-alert` and owns reliable announcement of transient messages through an always-connected live region.
  - Implemented in this step (boxes above are left unticked for the designer's sign-off): `au-toast`, `au-toast-region` and the `showToast()` service. Spec: `docs/specs/phase5-step4-toast.md` (Part D).
  - [ ] Designer to review the executer's deviations and unspecced decisions listed in the hand-off (the `TOAST_VARIANT` literals, the `Variants` story region in markup, the focus ring and R19 landing in task 7, and the extra `toast-options.unit.ts`).
  - [x] Pre-existing packaging bug found while wiring the service export: `dist/collection/foundations/constants/constants.generated.mjs` (and `tokens.generated.mjs`, plus the `.d.mts` declarations in `dist/types`) was not emitted, so every `.../constants` sidecar that imports `COLOR` (`au-alert`, `au-badge`, `au-card`, `au-container`) could not be resolved from the tarball. Fixed: `scripts/copy-generated-foundations.mjs` (`package:foundations:copy`, run by `build:lib` after `stencil build`) copies them beside the transpiled index, and `scripts/check-package.mjs` now follows the runtime and type imports of every `./*/constants` export, the services and the shared modules. The toast constants now take their variants from `COLOR` like `au-alert`. `au-accordion` keeps its pinned literals (no behavior depends on them; the Step 6 designer item stays open). Tests: `AC-2.1` to `AC-2.3` in `tests/foundations/package-constants.unit.ts`.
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
  - [ ] Designer: AC-5.NB9 asserts the AX relation `controls: ['links']` while the panel is closed, but Chromium drops an `aria-controls` relation whose target is `hidden` (a plain native button and a `hidden` div behave the same), and NB4 requires `hidden` while closed. `tests/e2e/navbar.spec.ts` keeps the literal NB9 test (failing) and a variant that asserts the attribute while closed and the relation once open. Decide the criterion.
  - [ ] Designer: the spec's consumer markup `<header><au-navbar sticky>` does not stick, because a sticky element sticks only inside its parent's box (the `header` is as tall as the bar). The README says so; the `Sticky` story has no wrapper. Amend the spec (NB10 caveat and Part 2.2).
  - [ ] Phase 6: a screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the navbar landmark name, the menu button's expanded state, the panel reading order and the current link (`aria-current` is not in CDP), and of the "no list items" decision (spec N6, Q6).
  - [ ] Phase 6: measure the `ResizeObserver` collapse boundary and sticky behavior in Firefox and WebKit.
  - [ ] Step 8 (prerender/hydration): `au-nav-link` (like `au-button` link mode) renders no link before upgrade (spec N10). A hydrated or declarative-shadow-DOM output is a prerequisite for prerendered docs headers.
- [x] `au-sidebar-nav` (or `au-nav` + `au-nav-group`) (P0 request): nested list with disclosure groups, `aria-current`, scroll the active item into view, usable as drawer content on small screens. Done as `au-sidebar-nav` (a `<nav>` named by `label`, a reveal of the current link, `revealCurrent()`, drawer-safe) and `au-nav-group` (native `<details>`/`<summary>`, or a named `role="group"` with `non-collapsible`) around the shared `au-nav-link`, with the domain-internal `navigation/internal/reveal.ts`. Spec: `docs/specs/phase5-step5-sidebar-nav.md`.
  - [ ] Designer: AC-5.SNT1 says "the link text color equals `var(--aurora-color-text)`". The committed `au-nav-link` colors a non-current link with `--aurora-color-text-muted`, so `tests/e2e/sidebar-nav.spec.ts` asserts the text token on the current link (`current-color`) only. Confirm the criterion, or decide that sidebar links should use the text token.
  - [ ] Designer: N6 ("a consumer's public property always wins") also applies to `--_aurora-nav-link-indicator-inline-start` and `--_aurora-nav-link-indicator-block-end` versus `--aurora-nav-link-indicator-thickness`. The sidebar sets its private inline-start thickness from the public property, so a value set on the sidebar or an ancestor wins, but a value set on a single link host does not. Decide whether `au-nav-link` should split "edge on/off" from "thickness".
  - [ ] Designer: the spec lists no ID for the `au-nav-link` padding fix (a parent's `--_aurora-nav-link-padding-inline-start` beat the public `--aurora-nav-link-padding-inline`). It is covered as `AC-5.NBL12` in `tests/e2e/nav-link.spec.ts`; add it to the navbar spec.
  - [ ] Phase 6: a screen-reader check of `summary` inside a shadow root (it is announced as a disclosure or button with an expanded state in NVDA and VoiceOver), group names and the current link.
  - [ ] Phase 6: measure `findScrollContainer` across slots and the `toggle` sync in Firefox and WebKit.
  - [x] Step 7 (`au-drawer`): verify the sidebar's drawer contract (SN9) inside the drawer, and replace the `au-dialog` recipe in the README. Verified in Chromium (`AC-7.DR9`, `tests/e2e/drawer.spec.ts`): the current link of a drawer copy is revealed inside the drawer body with its group open, a link click closes the drawer with `reason: 'api'`, and axe reports no `duplicate-id` or `landmark-unique` for the page and the drawer copy. The README recipe is now `au-dialog placement="start"`.
  - [ ] Step 8: an optional open and close height animation via `::details-content` or Flux, behind reduced motion.
- [x] `au-breadcrumb` (P0 request): `<nav aria-label>` with an ordered list, last item `aria-current="page"`. Already named in the catalogue's navigation examples. Done as `au-breadcrumb` (a `<nav>` named by `label`, an `<ol>` of slotted items, parent-owned `current` on the last item) and `au-breadcrumb-item` (a `listitem` host with a link or a text crumb, a CSS separator hidden twice from assistive technology, wrapping and optional truncation). Spec: `docs/specs/phase5-step5-breadcrumb.md`.
  - [ ] Phase 6: a screen-reader check that separators are silent and the last item is announced as the current page (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari). Also check the `content` alternative-text syntax in Firefox and WebKit.
  - [ ] Phase 6: confirm that a screen reader announces "current page" on the `listitem` host of a current text crumb (BC6a). If it does not, the fallback is to warn when the last item has no `href`.
  - [ ] Later: breadcrumb collapse, when the BC8 revisit condition is met (trails of more than four levels in layouts narrower than 480px).
  - [ ] Designer: the spec asks for one warning when the item loads with a consumer host `aria-current` and says the attribute is "overwritten at the next render". The item also removes the attribute at load and re-asserts it after every render (Stencil's vdom never removes an attribute it did not render, so a consumer's value would otherwise survive and fail BC6). A value written later, with no re-render, stays until the next one. Confirm.
  - [ ] Designer: the fixture-based axe check of BC7 (a last item with no `href`) runs on a bare module fixture, so the test sets `document.title` and `lang` first (axe reports `document-title` and `html-has-lang` for any such page). The `Navigation/Breadcrumb` stories paint the themed canvas (`--aurora-color-canvas`) because the component has no surface, and BCT1 measures contrast against it. Confirm both.
- [x] `au-toc` (P1 request): in-page "On this page" list with the active heading tracked via `IntersectionObserver` and `aria-current="location"`. Done as `au-toc` (a `<nav>` named by `label` with its own `ol` of native fragment links, headings discovered from `for` and `selector` with no generated ids, a pure active-heading rule over fresh geometry with `IntersectionObserver` only as the trigger, a click lock until `scrollend`, an `empty` state without a landmark, `refresh()`, and the current link kept visible in its own scroll container through `navigation/internal/reveal.ts`). Spec: `docs/specs/phase5-step5-toc.md`.
  - [ ] Phase 6: measure `scrollend`, the click lock and fragment focus in Firefox and WebKit. Screen-reader check of `aria-current="location"` (not visible in CDP).
  - [ ] Step 8 (observation controllers): when `observeVisibility` lands, move the TOC's `IntersectionObserver` and `MutationObserver` wiring onto it (it becomes one of the two consumers the catalogue asks for).
  - [ ] Step 8 (prerender/hydration): render the TOC list on the server (spec Q3).
  - [ ] Designer: the spec says re-discovery recomputes and TC1 says no link is current after load. A happy-dom heading has a zero top, so recomputing at the first discovery would make the last heading current. The first discovery therefore waits for the observer's own initial callback (every engine delivers one after `observe()`), and every later discovery recomputes. Confirm.
  - [ ] Designer: the click lock is released by `scrollend`, or after 1000 ms where `scrollend` is missing (TC8). A click that does not scroll (the heading is already at the top) fires no `scrollend`, so the lock also has a 3000 ms backstop where `scrollend` exists, which the spec does not list. Confirm or choose another release.
  - [ ] Designer: the spec names the property `for`; the component uses `htmlFor` (attribute `for`), as `au-label` does. The viewport height of the activation line is `window.innerHeight`. A modified or non-primary click does not start the click lock. The focus ring of a link is inset (`outline-offset: -2px`) so the sticky `aside` the TOC usually sits in does not clip it. Confirm.
  - [ ] Test harness: `AC-5.NBT5` (navbar, RTL) failed once with "Axe is already running" in a combined run of 151 navigation tests and passed on a rerun (54 of 54, `--repeat-each=2`). The Storybook a11y addon runs axe in the preview after a story loads, and axe allows one run at a time. `tests/e2e/helpers/navigation.ts` retries on that error; `navbar.spec.ts` and `sidebar-nav.spec.ts` keep their own axe helpers without the retry. Move them onto the shared helper.
  - [ ] Test notes: `AC-5.TCT5` for the `Empty` story asserts the absence of the landmark, which a skeleton passes vacuously (its real discriminator is `AC-5.TC17`, `empty` and `display: none`). `AC-5.TC15` marks its own `window.scrollTo` call so only the component's calls are recorded.

### Step 6 — Data display additions (requested by the `re;Flux` docs frontend, 2026-11-23)

The docs app currently uses a home-grown `Ui*` primitive set (400+ uses). The owner's plan is to complete Aurora before rebuilding that frontend, so these are **requests, not commitments**: each one still has to pass the admission criteria in `docs/COMPONENT_CATALOG.md`, and its contract is specified first. Numbers are call-site counts in `apps/docs/src` of the `re;Flux` repository. The evidence and the full wishlist are in that repository at `roadmap/design/aurora-basics-wishlist.md`.

- [x] `au-code-block` (P0): `<pre><code>` with a language label, a copy button with a live-region status, optional line numbers and highlighted lines, keyboard-focusable horizontal scroll, a tabs slot for variants, and a **pluggable highlighter** (never bundled by default). 69 code sites and about 8 copy handlers today.
  - Done as `au-code-block` (data-display): `<pre><code>`, normalized source (`code` or light DOM), `language`/`label`, native copy button through `copyText` with the status announced via the document announcer, line numbers, `highlight-lines`, an overflow scroller that becomes a named focusable group only while it overflows, and an **injectable data highlighter** (`{ text, scope? }` tokens, never HTML, never bundled). Deviation: there is no tabs slot; consumers nest one block per `au-tab-panel`. Spec: `docs/specs/phase5-step6-code-block.md`.
  - [ ] Designer: CB7 (a token with no scope is a text node) and CB11 (an invalid scope renders `span[part=token]`) cannot both hold under D6/CBU4; the code distinguishes an own `scope: undefined` key from an absent one. Decide the criterion. Also: `code` is typed `any` in `components.d.ts`, the spec header still says "not implemented", and story order is `Playground, Usage, Variants` (sorted).
  - [ ] Phase 6: screen-reader check (copy name/description, single "Copied" announcement, scroller group name, silent line numbers, `mark` verbosity) and Firefox/WebKit measurements (shadow selection copy, counter alt text, overflow `ResizeObserver`, native focusable scrollers).
  - [ ] Step 8 tokens/observers: make global code-surface tokens the fallbacks of `--aurora-code-block-*`; move the overflow observer onto `observeSize`. Later: global default highlighter, copy transform, start-line offset, sticky gutter, actions slot (spec Q1 to Q5).
  - [ ] Wrap plus line numbers renders lines as inline-block `generic` nodes; CB28 covers only the non-wrap case.
- [x] `au-divider` (P0, 25 uses) and `au-avatar` (P0, 24 uses): divider = `role="separator"` or `<hr>`, orientation, inset, optional label; avatar = image, initials or icon fallback, sizes, group, decorative vs named.
  - Done as `au-divider` (layout) and `au-avatar` (data-display). Deviations: the divider is a `div` with `role="separator"` (an `<hr>` cannot hold a label); `au-avatar-group` is deferred to a README recipe; no status dot. Spec: `docs/specs/phase5-step6-divider-avatar.md`.
  - [ ] Phase 6: screen-reader check (is a labelled separator's text read twice? avatar naming) and Firefox/WebKit measurements; `Intl.Segmenter` fallback for initials.
  - [ ] Step 8: the avatar `complete` check under hydration. Later: `au-avatar-group`.
  - [ ] Designer: story-order wording in DV15/AV18 (and CB36) should be the sorted `Playground, Usage, Variants`; the divider/avatar spec status lines still say "not implemented"; the avatar `img` fills the padding box so the 1px border stays a ring (AV10).
- [x] `au-chip` (P0, 33 uses): static, selectable (`aria-pressed`) and removable variants; the removal control has its own accessible name; decide how it relates to `au-badge`.
  - Done as a separate `au-chip` (not an `au-badge` extension): two sibling native buttons (toggle with `aria-pressed`, remove with its own name), the user-only `au-chip-change` and the cancelable `au-before-remove` (not `au-before-dismiss`), Delete/Backspace removal and focus moved to a neighbor. Spec: `docs/specs/phase5-step6-chip.md`.
  - [ ] Phase 6: screen-reader check (pressed state, remove name, Delete/Backspace in browse mode, focus after removal) and Firefox/WebKit measurements (`aria-labelledby` across a slot, the 24px hit area).
  - [x] Step 7: decide whether a selectable chip set should be `au-segmented-control`. **Verdict (SG-D13):** a set of selection-only chips that needs one tab stop, a group name or a form value **is** `au-segmented-control multiple`; `au-chip` is not a supported item (its inner toggle button is its own tab stop and would fight the roving tabindex). A row that mixes removable and static pills, or wraps freely as independent filters, stays a list of `au-chip`. See the "Chip row or segmented control" section of the `au-chip` README.
  - [ ] Later: after-event for removal, a `{label}` template for the remove name, color intents.
  - [ ] Designer: a selectable chip with no label gets no `missing-label` warning (only removable ones do); the `soft` variant looks like plain text on a canvas-colored page; CH17 asserts the `::after` hit area, not the button box.
- [x] `au-accordion` (+ item) (P0, 5 uses): prefer native `<details name>` semantics, single/multiple mode, an optional Flux-driven height animation behind reduced motion.
  - Done as `au-accordion` and `au-accordion-item` (native `<details>`/`<summary>` per item with a real heading inside `summary`; single mode enforced by the parent because native `name` grouping does not cross shadow roots; the generic after-event `au-toggle`; CSS-only `::details-content` height animation behind reduced motion). The Flux-driven height stays in Step 8. Spec: `docs/specs/phase5-step6-accordion.md`.
  - [ ] Designer: D12 asked for a literals-only constants sidecar that re-exports a shared module; a re-export cannot resolve from `dist/collection`, so the literals live in `au-accordion.constants.ts` and are duplicated in `internal/accordion.ts` (a unit test pins them equal). Also: D5 says `au-toggle` fires after first render, but it fires on every real change of `open` (a browser-only bug found late); `au-accordion-item/stories/.gitkeep` exists for `check-architecture`.
  - [ ] Phase 6: screen-reader check of the heading inside `summary` (fallback: APG `h3 > button`), Firefox/WebKit measurements, real find-in-page. Step 8: Flux accordion height, `au-nav-group` parity (`au-toggle`, CSS animation).
- [ ] `au-stat` (P1): label + value + trend/delta slot, tabular numerals, optional live region, unit. Listed as "statistic" in the catalogue examples; metric tiles are repeated by hand across the Visual Lab and benchmarks.
- [ ] `au-list` / `au-list-item` (P1, 3 uses): semantic list with leading/trailing slots and an interactive variant.
- [ ] `au-table` (P1, 5 uses) — currently under "Not now": semantic styling, sortable headers (`aria-sort`), sticky header, responsive overflow wrapper, no virtualization. Revisit when forms and overlays are stable.
- [ ] `au-skeleton` (P2): reduced-motion-safe placeholder with `aria-busy` guidance.

### Step 7 — Form and action additions (requested by the `re;Flux` docs frontend)

- Moved to Step 5 (done there, not repeated here): `au-button` ARIA state and link mode (P0, change to an existing component). The navigation components reuse its link contract, so it was specified and built with them.
- [x] `au-segmented-control` (or `au-toggle-group`) (P0): single/multi select with radio-group or toggle semantics chosen by a prop, roving focus, form-associated when single. 7 `aria-pressed` groups and the scenario/render-target/engine pickers today.
  - Done as `au-segmented-control` + `au-segmented-option` in `forms` (Step 7 Part 1): `multiple` switches between radio and toggle semantics, one tab stop, form-associated in both modes (a multiple group submits one `FormData` entry per selected option). Spec: `docs/specs/phase5-step7-form-action.md`, section 1. Its `theme-switcher` `Usage` section is the runnable recipe of the theme service (Step 7 Part 7).
- [x] `au-slider` (P0): form-associated native `<input type="range">`, value text, min/max/step, optional marks, vertical; dual-thumb deferred. 8 hand-wired range inputs with their own value readouts back the playground parameter controls.
  - Done as `au-slider` in `forms` (Step 7 Part 2): a native range in the `au-input` shell with a pure `sanitizeRangeValue`, a number `value`, `default-value`, a JS-only `formatter` (readout and `aria-valuetext`), decorative `marks`, `show-value`, and `orientation="vertical"` (the SL-D8 spike passed: ArrowUp increases, native `orientation: vertical`). Spec: `docs/specs/phase5-step7-form-action.md`, section 2.
  - [ ] Designer: AC-7.SL2 says setting `max` to `4` on `value="7" step="5"` gives `4`, but that value is off the step and contradicts SLU1 (`{ value: 10, max: 10, step: 3 }` is `9`) and Chromium (measured in Chromium 156: `min=0 max=4 step=5 value=7` reads `0`, `max=10 step=3 value=10` reads `9`, `step=5 value=7.5` reads `10` and an unset value with `max=5` reads `3`; it rounds to the largest step value not above `max`). The spec test asserts `0` for the stepped fixture and `4` for an unstepped one. Confirm the criterion.
  - [ ] Designer: AC-7.SL11 asserts CDP `valuetext` `40 %`, but in Chromium 156 the CDP `valuetext` property does not report `aria-valuetext` (it reads `40` for the native input and an empty string for a plain `role="slider"` element that sets one). `slider.spec.ts` asserts the input's `aria-valuetext` attribute plus the CDP role and name. SL-D8 also says the vertical size is a "block size"; the track length of a `vertical-lr` range is its `inline-size`, which is what `--aurora-slider-vertical-size` sets (SL-D8a). Confirm both.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the slider's value text (`aria-valuetext`), its vertical orientation and the decorative marks; Firefox and WebKit measurements of the vertical range through `writing-mode` and of the `::-moz-range-*` track and thumb.
  - [ ] Test notes: the thumb and the track fill are pseudo-elements that `getComputedStyle` does not report in Chromium, so the slider's e2e reads painted pixels (a screenshot read in the page) for the fill, thumb and forced-color checks, and the authored thumb rules for the motion check. System colors such as `Highlight` are painted with an alpha, so the forced-colors check compares against the color blended over the canvas.
- [x] `au-menu` (+ item) (P1): menu-button pattern on top of `au-popover`, typeahead, Escape/arrow handling.
  - Done as `au-menu` + `au-menu-item` in `overlays` (Step 7 Part 3): `au-menu` is its own `popover="auto"` host (not nested in `au-popover`, spec deviation 4) that shares the popover lifecycle with `au-popover` through the extracted `overlays/internal/popover-controller.ts` (the popover spec and e2e suites pass unmodified). Focus moves into the menu on open, arrows, Home, End and typeahead move between items (disabled items stay focusable), Enter and Space activate through `item.click()`, Tab closes it, and `au-menu-select`, `au-open` and `au-close` carry the events. `menuitemcheckbox` and `menuitemradio` items are included. The two "Grouped components" deviations (role on the host, focusable disabled items) are in `docs/COMPONENT_CONVENTIONS.md`. Spec: `docs/specs/phase5-step7-form-action.md`, section 3.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the menu's name from its trigger, the expanded state and `haspopup` on the trigger, Tab out of the menu and typeahead. Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements of the menu: focus after Tab (MN13, MN-D7: the focus restore of `hidePopover()` followed by the default Tab action), Escape inside a modal `au-dialog` (MN15), `:focus-visible` on a scripted `focus()` of an item, and the `position-area` placement with the JS fallback.
  - [ ] Designer: a menu close followed by a re-open before the closing `toggle` arrives (the event comes a task later) coalesces under the Step 4 C11 rule: no `au-open` is dispatched and, because the focus move to an item (MN-D5) runs at the `toggle` to open, focus stays on the trigger. A person cannot press the keys that fast, and the e2e suite waits for the close first, but decide whether the menu should focus an item on `beforetoggle` or after a coalesced open.
  - [ ] Test notes: the menu's happy-dom spec cannot focus a disabled item (happy-dom refuses to focus any element whose `disabled` property is true), so the spec installs a small shim that hides the property while `focus()` runs, and Chromium e2e covers the real behavior. A checkable item reserves space for its check indicator, a plain item does not, so labels in a mixed menu do not align; align them in the consumer with `--aurora-menu-item-padding-inline` if needed.
- [x] `au-drawer` (P1): modal and non-modal, side placement, focus trap and scroll lock shared with `au-dialog`.
  - Done as `au-dialog placement="center | start | end | top | bottom"` (Step 7 Part 4), not a new tag (spec decision X6): `placement` is reflected, pure CSS and live (no native call, no event), edge-attached with the full cross axis, `size` for `start` and `end`, `--aurora-dialog-drawer-block-size` for `top` and `bottom`, a `--aurora-dialog-drawer-gutter` strip of backdrop, a `translate` slide behind reduced motion, and a non-modal side panel. Focus, Escape, light dismiss, events and naming are the dialog's. The scroll lock is the README recipe, with `overscroll-behavior: contain` on the body. The `Overlays/Dialog` story gained four `placement-<value>` variants and the `drawer`, `drawer-non-modal` and `drawer-navigation` Usage sections (still three stories). Spec: `docs/specs/phase5-step7-form-action.md`, section 4.
  - [x] Designer: `AC-7.DR3` contradicted `AC-7.DR12` for two catalogue assertions in `dialog.spec.ts`. Resolved: those two exact lists now include the three drawer sections and four placement variants (dialog e2e 44 of 44 in Chromium).
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the drawer (name, focus on open, return focus) and of the drawer navigation; Firefox and WebKit measurements of the `translate` entry with `@starting-style`, `:host(:dir(rtl))` for the mirrored slide, the `dvb` units and the scroll lock with `html:has()`.
  - [ ] Step 8: the exit animation per placement (the drawer leaves with the dialog's exit transition today), part of the dialog and drawer choreography item below, and a scripted scroll lock with the focus-management helpers.
- [x] `au-combobox` + listbox (P1): ARIA 1.2 combobox with async options and announcements, for the API reference search and a command palette. Lifted from "Not now" (spec X7).
  - Done as `au-combobox` in `forms` (Step 7 Part 5): an editable combobox with a `manual` popup listbox (list autocomplete with automatic selection: the first enabled result is active and Enter commits it), data `options` (JS only), local `contains` or `starts-with` filtering and `filter="none"` for the async recipe, `value` and `query` as separate mutable props (the form value is the selected option's `value`; free text reverts on blur and an emptied input clears), polite result and loading announcements through the document announcer, and form association with computed `required` validity. The popup is a popover shown with `showPopover({ source })`, anchored to the field with the shared anchored helpers, which moved to `src/shared/anchored/` (the popover, tooltip and menu suites pass unmodified). Spec: `docs/specs/phase5-step7-form-action.md`, section 5.
  - **Listbox verdict (spec 5.6):** a standalone `au-listbox` is **not built**; the listbox stays internal to `au-combobox`. Single selection is `au-radio-group` or `au-segmented-control`, multiple selection is `au-segmented-control multiple` or checkboxes, and a list of commands is `au-menu`. Revisit when two consumers ask for a persistent, focusable selection list.
  - [x] CX17 (Escape inside a modal `au-dialog`) passes in Chromium: the first Escape closes only the popup (`preventDefault()` on the `keydown`, no workaround), the second closes the dialog.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the combobox's active option, result and loading announcements, `aria-busy`, and the popup inside a modal dialog. Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements of the combobox: the `manual` popup inside a shadow root with `showPopover({ source })` and the implicit anchor, `position-area` with the script fallback, Escape in a modal dialog (CX17), and `scrollIntoView` of the active option.
  - [ ] Designer: CX-D5 says Enter commits the active option, and also that an emptied input clears on Enter. An emptied input opens the popup with every option listed and the first active, so the two collide; the component resolves it as "an emptied input with a selection clears first" (a combobox with no selection and an empty input still commits the first result on ArrowDown, Enter). Confirm.
  - [ ] Designer: the options are rendered inside the closed popup too (so `aria-controls` always resolves and the committed option keeps `aria-selected`), and the filter applies whenever `query` is not empty, so reopening a combobox that shows `Finland` lists only Finland. Decide whether an unedited label should show the whole list.
  - [ ] Designer: AC-7.CX14 says the loading text is announced; the shared announcer replaces a pending text that has the same key, so a response that arrives before the text is written (about 100 ms after the previous write, 350 ms in a fresh region) replaces the loading text. That is the intended replace-pending rule; the e2e waits for the announcer interval before typing. `listStoryNames` returns the stories sorted (`Playground`, `Usage`, `Variants`), as for every component.
  - [ ] Pre-existing: the `glass` theme with `data-aurora-color-scheme="dark"` does not override `--aurora-color-focus`, so the focus color (`#2458c6`) is 2.78:1 against its canvas (below 3:1). It affects every control that uses the token; the combobox's active bar uses the primary color instead.
  - Test notes: `tests/helpers/popover-stub.ts` also defines `showPopover` and `hidePopover` on the base class of built-in elements, because the popup is a plain `div` in a shadow root and happy-dom elements do not inherit from `window.HTMLElement.prototype`. The shared `showPopover` stub records `{ source }`.
- [x] `au-number-input` and `au-field` (P2): form-associated stepper; a field wrapper that wires label, hint, error and description.
  - Done as `au-number-input` and `au-field` in `forms` (Step 7 Part 6). `au-number-input` is a thin component on a native `<input type="number" inputmode="decimal">` in the `au-input` shell, with two named stepper buttons that are `tabindex="-1"`, keep focus in the input, step through the pure `stepNumber` helper and dispatch host `input` then `change`; the `au-input` README routes stepper needs to it. `au-field` is a layout-only shadow DOM around the consumer's own label, control, hint and error, which it wires (ids, `for` or `aria-labelledby`, `aria-describedby`, `aria-invalid`, required marker) for **native and third-party controls only**; an Aurora control as its child logs one warning and is not wired. Neither changes `src/domains/dependencies.json`. Spec: `docs/specs/phase5-step7-form-action.md`, section 6.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the number input (the spinbutton announcement after a stepper click, the stepper buttons in browse mode) and of `au-field` (the label, hint and error descriptions, and whether an error slotted into the polite live region inside the shadow root is announced). Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements: hiding the native spin buttons (`appearance: textfield`, the WebKit spin pseudo-elements), whether a pressed stepper keeps focus in the input (`pointerdown` `preventDefault()`), and the stepper RTL order.
  - [ ] Designer: NI-D3 says an empty field "starts from `min` when it is defined and greater than 0", which read literally steps `('', up, min 5)` to `6`, while `AC-7.NIU1` says `5`. The component follows the native `stepUp()` algorithm, which satisfies every `NIU1` case (an empty field is `0`, an off-grid value snaps to the grid in the step direction and that snap is the step, and the result is clamped to `[min, max]`), so a `min` above 0 pulls an empty field to `min`. Confirm, and update the NI-D3 wording.
  - [ ] Designer: `NI-D5` says `value` and events are "as `au-input`", so the reset target is the initial value (`default-value` applies only when no `value` was given), unlike `au-slider`, where `default-value` always wins on reset. Confirm that the number input follows `au-input`.
  - [ ] Designer: three `au-field` readings of FD-D2 and FD-D4, built as follows, to confirm. (1) A control that already has its own `aria-labelledby` keeps it (FD-D2 says to write `aria-labelledby` for a non-labelable control; the field writes it only when the attribute is absent or already holds the label id, so a consumer's naming is never replaced). (2) The error id is left out of `aria-describedby` while the error text is blank (FD2 only says `aria-invalid` is removed, but a blank description has nothing to read). (3) An `au-*` child that is not defined yet is not wired until `customElements.whenDefined` resolves, and the Aurora-control check then runs; a native or third-party control is wired at once.
  - [x] Pre-existing: `--aurora-color-surface-muted`, which `au-input`, `au-textarea`, `au-select` and `au-combobox` use for their disabled and read-only fills, was not defined by any theme, so the literal light gray always applied and the fill stayed light in the dark themes (an axe color-contrast failure for a read-only field). Fixed by defining the token in every theme (`#f0f2f5` default, `#243044` dark and glass dark, `#e9edf4` glass, `#f5f5f5` minimal, `#262626` minimal dark); `au-number-input` now uses the token too instead of mixing the surface with the text color. The token is also the hover or track fill of `au-switch`, `au-navbar`, `au-nav-link`, `au-nav-group`, `au-tab` and `au-accordion-item`, which previously fell back to literals and now follow the theme. Tests: `AC-3.M1` to `AC-3.M3` in `tests/e2e/color-tokens.spec.ts`.
  - Test notes: the first `au-number-input` commit shipped a placeholder stylesheet by mistake and the e2e run caught it (the next commit adds the real one). `tests/e2e/helpers/ax.ts` now also reports the `invalid` property (Chromium reports `false`, not undefined, for a node that is not invalid).
- [x] `au-splitter` (P2) and a theme provider/switcher (P2). The dark-only decision of the docs **no longer blocks** (spec 7.2): a dark-only app writes `data-aurora-theme="dark"` statically and ships no switcher, any other app uses `restoreTheme` and the recipe.
  - Done as `au-splitter` in `layout` (Step 7 Part 7): a focusable `role="separator"` between `start` and `end` slots with a percentage `value` (`min`, `max`, `step`), the window splitter keys (arrows, Home, End, Enter collapse and restore, RTL), pointer drag with capture (not snapped to `step`), a user-only `au-splitter-change` once per key and once at `pointerup`, and the split under the middle of a 24px hit area. Spec: `docs/specs/phase5-step7-form-action.md`, section 7.1.
  - Done as **no element**: the theme service `applyTheme`, `readTheme` and `restoreTheme` (`src/foundations/themes/theme.ts`, published at `@re-code/aurora/theme` and re-exported from the package root, with no import so it loads in plain Node ESM), `data-aurora-theme="default"` documented as the forced light theme, and a non-persistent `theme-switcher` section in the segmented control `Usage` story. A `<au-theme-provider>` fails "composition first" (catalogue). Spec: section 7.2; `docs/THEMING.md`.
  - [ ] Phase 6: screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the splitter's value announcement as it changes and of the separator's name and orientation. Only the Chromium accessibility tree was read.
  - [ ] Phase 6: Firefox and WebKit measurements: pointer capture and drag in the splitter (including `touch-action: none` on touch), the zero-size grid track with the overflowing hit area, the `::before` handle border in forced colors, and whether the `blocking="render"` module script in `docs/THEMING.md` holds the first frame in those engines (it is not measured outside Chromium; without support the fallback is a classic inline script).
  - [ ] Designer: TH-D4 says `restoreTheme` is meant for "an inline script before first paint". A plain `<script type="module">` in the head lost the race in Chromium (the first animation frame ran before it in 8 of 8 loads), so the documented snippet is `<script type="module" blocking="render">` and the e2e (AC-7.TH2) asserts the theme at the first animation frame with it. Confirm, or decide whether the package should also ship a tiny classic inline script for browsers without `blocking`.
  - [ ] Designer: AC-7.TH3 is an e2e criterion but is verified by `npm run check:package` (the `./theme` export, its runtime and type exports, and the transitive check that its module graph reaches no component), not by Playwright. Confirm that is the intended level.
  - [ ] Designer: SP-D1 says the separator's `aria-valuenow` is rounded and AC-7.SP5 expects `valuenow` 40 from CDP; Chromium reports the node's `value` (not a `valuenow` property), which `axNode` now returns as `value` with `valueMin`, `valueMax` and `orientation`.
  - [ ] Pre-existing: `docs/COMPONENT_CATALOG.md` has the `au-combobox` section between the `au-divider` heading and its paragraph (under "Implemented layout components"); it should be moved to the forms section.

### Step 8 — Cross-cutting foundations (requested by the `re;Flux` docs frontend)

Extract only when two real consumers justify a stable contract; the docs app alone has the call-site counts below, which is the evidence the catalogue asks for.

- [ ] Observation controllers (P0): subscribe-based `observeVisibility`, `observeSize` and a `matchMedia` helper with automatic cleanup, cooperating with the Flux `MotionPreferences` visibility policy. 33 `IntersectionObserver`, 37 `ResizeObserver` and 9 `matchMedia` hand-written sites today.
- [ ] Live-region announcer (P0): one polite/assertive queue per document shared by `au-toast`, `au-alert`, the copy button and the combobox. About 23 hand-built live regions today.
  - [x] Shared queue procedure (`AnnounceQueue`, moved out of the toast) and internal per-document announcer `announce()` in `src/shared/live-announcer/`, modal-aware. Spec: `docs/specs/phase5-step6-foundations.md`.
  - [ ] Migrate `au-toast-region` onto the document announcer, then publish the announcer (spec Q1). `au-alert` never migrates (its slotted body is the live region).
  - [ ] Phase 6: screen-reader check of announcer texts (first text, keyed re-announcement, after a move into a modal, toast and `announce()` at once).
- [x] Clipboard service (P0): `copyText` with permission handling, a fallback and a result event (`au-copy`); public at `@re-code/aurora/clipboard`. Spec: `docs/specs/phase5-step6-foundations.md`.
  - [ ] Phase 6: measure the clipboard in Firefox and WebKit (activation, fallback after rejection, inside a modal, cross-origin iframe) and the unfocused-document `writeText` rejection; check whether the fallback's brief textarea focus is spoken.
  - [ ] Packaging: `dist/collection` service modules (`./clipboard`, `au-toast/service`) have extensionless relative imports and do not load in plain Node ESM (bundlers are fine); this conflicts with the spec's SSR claim.
- [ ] Single Flux copy (P0): `@re-code/flux` must not resolve to a second copy when Aurora is used next to Flux (two `FrameCoordinator` singletons mean two animation clocks and animations invisible to Flux metrics). Evaluate an optional peer dependency instead of the pinned dependency, document bundler aliasing, and add a runtime check.
- [ ] Focus management helpers (trap, restore, `inert`) published as a foundation once two components share them (P1).
- [ ] Flux motion for components (P1): tab indicator (outputs: `--aurora-tabs-active-*`, see the Step 5 `au-tabs` item), dialog/drawer choreography, accordion height and toast enter/exit through `createFluxAnimation()`, always behind the reduced-motion policy; CSS stays for simple hover and colour transitions.
- [ ] Prerender/hydration story (P1): Stencil hydrate or declarative shadow DOM, so statically rendered docs pages can include Aurora markup.
- [ ] Token additions (P1): `--aurora-color-info` (already listed in Phase 2), a code-surface and monospace font token set, elevation and focus-ring tokens.
- [ ] Custom Elements Manifest plus Vue-friendly type metadata (Volar custom data or `web-types`) so `au-*` tags are typed in `.vue` templates (extends the Phase 2 manifest item).
- [ ] Lucide mapping for the roughly 70 `mdi-*` icon names the docs use (play, pause, check, stop, copy, restart, refresh, replay, code-braces, arrow-right, …); add any missing names to the icon constants.
- [ ] `au-icon` build and chunk cost (P1, measure first): the docs analysis points to a chunk of about 20 KB holding the full icon-name list, a name map of about 27 KB, and roughly 2,000 emitted icon chunks. The sizes are inferred from the build output and unconfirmed, so the first step is to measure a consumer that uses ten icons. Aim for a consumer that pays only for the icons it registers or imports, without a global name list.
- [ ] Selective generation of the Aurora utilities (P1): `utilities.css` is about 36 KB gzip. Generate only the utilities a consumer uses (or ship them as optional layers) from the existing Sass, and keep the documented class names stable.
- [ ] Small gaps in existing components: an interactive/link card pattern for `au-card` (single link, one accessible name, correct focus ring).
- [x] A documented mobile/drawer presentation for `au-dialog`: done in Step 7 as `au-dialog placement` (see the `au-drawer` item above and the `au-dialog` README, "Drawer").

**Suggested order of the requests (by how much of the docs frontend each unblocks):** `au-tabs` and `au-navbar`; `au-sidebar-nav` and `au-breadcrumb`; `au-tooltip`, `au-popover`, `au-toast`; `au-code-block` with the clipboard service and the live-region announcer; then the small data-display and form set (divider, avatar, chip, accordion, segmented control, slider); the P1 items afterwards. The single-Flux guarantee and a published beta (Phase 6) are prerequisites for the frontend work, whatever the order of components.

### Not now

- `au-stack`, `au-grid` and similar wrappers: covered by the flex/grid utilities, so they fail the admission criteria.
- Date picker, data table: revisit only after forms and overlays are stable. Docs-frontend evidence for the table is recorded in Step 6; the date picker has none. (The combobox left this list in Step 7 and is built.)

## Phase 6 — Release readiness

- [ ] Verify npm tarball exports and clean consumer installations.
- [ ] Verify Chromium, Firefox, and WebKit where component behavior warrants it.
- [ ] Complete accessibility review including manual keyboard and screen-reader workflows.
- [ ] Measure the toast spikes S14 to S25 (`docs/specs/phase5-step4-toast.md`) in Firefox and WebKit, especially the re-parenting of the region into a modal (R11) and the top-layer re-show (R14).
- [ ] Screen-reader checks of toast announcements (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari): the first toast after the region is auto-created, a dedupe re-announcement, a `danger` toast, and an announcement right after the region moves into a modal `au-dialog` (R10 settle delay).
- [ ] Manually check `au-alert` announcements with the `dynamic` section of the `Usage` story (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari), especially slotted light-DOM content inside a shadow live region under WebKit + VoiceOver; see the manual checks in `docs/specs/phase5-step3-feedback.md`.
- [ ] Screen-reader check (NVDA + Chrome, NVDA + Firefox, VoiceOver + Safari) of the `au-button` forwarded `pressed`, `expanded`, `haspopup`, `controls` and `current` states, and of the host `generic` artifact (`docs/specs/phase5-step5-button-aria-link.md`, B2). A double announcement there blocks release of this contract (the fallback is non-`aria-` property names, a breaking change).
- [ ] Measure the `au-button` spikes S1, S4, S5, S7 and S8 (`docs/specs/phase5-step5-button-aria-link.md`) in Firefox and WebKit.
- [ ] `au-tabs`: screen-reader check, and Firefox and WebKit measurements of the indicator and `<template>` stamping (see the Step 5 `au-tabs` item).
- [ ] Confirm the license, add repository metadata, changelog, and release policy.
- [ ] Publish a first beta to npm **(requires explicit owner approval)**. The `re;Flux` docs frontend plans to consume Aurora as a published package, and that repository forbids committing `file:` or `link:` specifiers, so a published beta is a prerequisite for that work.

## Phase 7 — Optional ecosystem integrations

- [ ] Evaluate Basics integration only for demonstrated reusable utility needs.
- [ ] Add the Flux adapter for advanced motion without making Flux mandatory.
- [ ] Keep framework integrations separately versioned and optional if demand justifies them.

No npm publish, remote repository creation, push, commit, or `re;Flux` migration is part of the current work.
