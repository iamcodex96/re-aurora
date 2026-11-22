# Aurora roadmap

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

### Platform and packaging hardening

- [ ] Validate Sass package imports from a clean consumer project.
- [ ] Verify theme inheritance through Shadow DOM with the first real custom element.
- [ ] Verify generated package export maps and tree-shaking against actual components.
- [ ] Add a Custom Elements Manifest and check it against public component metadata.
- [ ] Complete keyboard, forced-colors, reduced-motion, and screen-reader test conventions.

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
- [ ] Implement and browser-test form-associated `au-button` submit/reset behavior before documenting those types as supported in ancestor forms.

## Phase 5 — Domain expansion

- [x] Select and specify `au-input` as the first form-associated text-entry component, including native event, validation, reset, accessibility, and theming contracts.
- [x] Implement `au-input` with unit specs, Storybook states, and Chromium Playwright acceptance tests. Execution remains pending in a dependency-installed environment.
- [ ] Add further components only when their public APIs, accessibility behavior, tests, and domain boundaries are specified.
- [ ] Declare every cross-domain component dependency in `src/domains/dependencies.json` and keep the graph acyclic.
- [ ] Review composition, form association, events, slots, and focus contracts before implementing complex components.
- [ ] Reassess the catalogue as native platform capabilities evolve; defer, combine, or reject candidates when a custom component adds no sufficient value.

## Phase 6 — Release readiness

- [ ] Verify npm tarball exports and clean consumer installations.
- [ ] Verify Chromium, Firefox, and WebKit where component behavior warrants it.
- [ ] Complete accessibility review including manual keyboard and screen-reader workflows.
- [ ] Confirm the license, add repository metadata, changelog, and release policy.

## Phase 7 — Optional ecosystem integrations

- [ ] Evaluate Basics integration only for demonstrated reusable utility needs.
- [ ] Add the Flux adapter for advanced motion without making Flux mandatory.
- [ ] Keep framework integrations separately versioned and optional if demand justifies them.

No npm publish, remote repository creation, push, commit, or `re;Flux` migration is part of the current work.
