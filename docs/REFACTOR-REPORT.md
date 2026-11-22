# Architecture refactor report

**Status:** architecture and foundation decisions updated; full dependency-backed validation remains pending.

## Scope completed

- Established Aurora as a neutral, themeable, framework-agnostic Web Components library; glass and minimal remain optional themes.
- Clarified Semantic UI as a north-star reference for breadth and problem coverage only, not a cloning blueprint, parity target, or fixed component checklist.
- Defined component admission criteria that prioritize recurring UI needs, composition, distinct behavior/API, accessibility, theming, modularity, and maintenance value.
- Replaced the broad `inputs` domain with responsibility-based `actions` and `forms`, alongside `layout`, `navigation`, `data-display`, `feedback`, and `overlays`.
- Defined a per-component directory convention that colocates implementation, tests, stories, documentation, and public entrypoint.
- Specified component-owned visual/behavioral states: `loading`, `disabled`, and similar states stay in the component by default. A reusable skeleton is a separate component only when it has an independent use case and API.
- Added/updated domain boundary documentation and the architecture checker for seven domains and future per-component directory conventions.
- Kept `foundations`, `shared`, and optional `integrations/basics` / `integrations/flux` areas. The first product components, `au-label` and `au-button`, are now implemented as the initial architecture validation.
- Retained `tokens.json` as the canonical source for spacing/sizing, radii, typography, shadows, motion, breakpoints, and z-index values.
- Retained generation of Sass maps, TypeScript constants/types, and package-level token modules.
- Retained opt-in Sass utility mixins and CSS Custom Property runtime overrides.
- Retained neutral/default, dark, glass, and minimal theme foundations, with glass/minimal opt-in.
- Retained Vitest + `@stencil/vitest`, Playwright E2E, axe checks, architecture checks, token-generation checks, package-content validation, and Stencil `dist` / `dist-custom-elements` output preparation.
- Updated README, architecture, roadmap, contributing guidance, component catalogue, component conventions, and domain documentation.

## First component implementation update

- Added `au-label` in `forms` with native `label[for]` behavior in the same DOM tree scope and inline rendering for composition inside a future composite control.
- Added `au-button` in `actions` using a native button, typed variants/sizes/types, runtime fallback for invalid markup attributes, native disabled behavior, and component-owned loading state.
- Added per-component constants/types, Storybook stories, README documentation, Stencil component specs, and Playwright/axe checks.
- Changed the public custom-element prefix to `au-`; CSS Custom Properties retain `--aurora-`.
- Updated the architecture checker to support explicit, acyclic domain dependencies and require imports through public component entrypoints.

## Stencil component-discovery and Rollup correction

- The build logs showed `transpile finished in 1 ms` while Rollup then parsed raw `.tsx` and TypeScript syntax. That meant the decorated components were outside Stencil's recognized component source tree and were being pulled into a Rollup entrypoint directly.
- Moved the decorated component implementations from `src/domains/**` into the compiler-owned `src/components/<domain>/<component>/` tree. The `src/domains/` tree now contains only DDD dependency metadata and domain documentation.
- Set `srcDir: 'src'` explicitly in `stencil.config.ts`. `src/index.ts` exports foundations/tokens only; it does not re-export decorated components. Stencil's `dist-custom-elements` target generates per-component modules for public package subpaths.
- Restored component implementations, constants, and local types to ordinary TypeScript/TSX. Stencil owns their transpilation, including `type`, `import type`, `export type`, and `as const`. Only the generated token runtime remains `.mjs` with `.d.mts` declarations because it is a JavaScript module consumed by the package utility entrypoint.
- Added architecture checks that every component directory has a matching decorated TSX implementation under `src/components`, with the expected `@Component({ tag })`, and that no decorated TSX remains under `src/domains`.
- Kept Storybook on `@storybook/web-components-vite` with Lit stories. React Storybook configuration is not applicable to Stencil TSX and would introduce an unrelated React runtime.
- Registered the official `@stencil/sass` plugin for component-level `.scss` `styleUrl` processing. Global semantic tokens and accessibility media overrides are compiled separately by Dart Sass into the public `dist/styles.css` asset; the library no longer relies on Stencil `globalStyle` output for its consumer-facing stylesheet.
- Replaced `toBeDisabled()` in component specs with native `HTMLButtonElement.disabled` assertions, avoiding a `jest-dom` dependency for a native property.
- Added `npm run clean:stencil` to clear stale compiler cache and generated outputs after changing the source tree.

Static checks currently cover token determinism, architecture boundaries, JavaScript syntax, TypeScript/TSX syntax transpilation, and runtime token/constant smoke tests. A full Stencil build and dependency-backed test suite still need to run using the project's installed dependencies.

- Storybook preview now imports only the generated per-component custom-element modules, rather than registering the entire lazy loader.
- Storybook Autodocs is enabled through the supported global `tags: ['autodocs']` preview configuration.
- Story arguments use explicit `StoryObj<Args>` types to preserve optional story controls.
- The library build verifies the custom-element JS and declaration outputs required by Storybook and package exports.

## Follow-up: package output and Storybook config pipeline

The Stencil build no longer validates the package root `types` field against a Stencil-generated `dist/types/index.d.ts`. The package root declaration is generated by `scripts/generate-package-types.mjs` after the token package files are written. Component subpath `import` and `types` mappings are discovered from actual Stencil output files by `scripts/generate-component-exports.mjs`, avoiding assumptions about whether Stencil flattens or preserves source folders.

If a local hidden `.storybook/main.ts` still contains the obsolete `docs.autodocs` setting, run `npm run repair:storybook-config`. `npm run typecheck` now executes `check:storybook:config` first and prints that repair command instead of leaving a confusing TypeScript excess-property error.

## First shared primitive: au-icon

- Added `src/components/primitives/au-icon` as a shared primitive, not an eighth product domain. It can be composed by product components without coupling the primitive back to any product domain.
- Added Lucide's data-only `@lucide/icons` package as a pinned runtime dependency. Aurora owns the Web Component renderer, registry, semantics, accessibility, sizing and CSS theming; Lucide supplies SVG node data only.
- Added the public `ICONS.outline.*` identifier map and `ICON_SIZES` constants/types under `@re-code/aurora/icons`. The identifiers contain no SVG payload.
- Added individual ESM entrypoints for the initial 12 outline icons. Consumers import and explicitly register only the definitions they use; there is no all-icons barrel or automatic full-catalogue registration.
- Added a global-symbol-backed registry so the icon package entrypoint and Stencil component output share registrations in the same JavaScript realm. Registration validates namespaced identifiers, SVG element names, dimensions, and primitive attributes; repeated registration of the same object does not trigger redundant updates.
- `au-icon` renders SVG inline in Shadow DOM, inherits `currentColor`, exposes sizing/color CSS custom properties and CSS Parts, and supports decorative versus named-image semantics. Icons without an accessible name remain decorative even when `decorative="false"` is supplied.
- Added unit/component tests, a Storybook catalogue/playground and a Playwright composition/accessibility suite, including rendering `au-icon` inside `au-button`.
- Static validation passed for architecture boundaries, token generation, icon-package TypeScript output/declarations, generated per-icon package exports, and the icon component/tests/stories against local structural declarations. A full dependency-backed Stencil/Storybook/Vitest/Playwright run has not been performed in this build environment; run it after `npm install` on the consumer checkout.

## Public global stylesheet and Storybook foundation stabilization

- Made `dist/styles.css` the single canonical consumer-facing global stylesheet, generated from `src/styles/global.scss` by `scripts/build-styles.mjs`. The `@re-code/aurora/styles.css` export and Storybook preview both import this exact artifact.
- Removed Stencil's `globalStyle` setting. Component styles remain encapsulated and consume inherited CSS custom properties; applications import the global stylesheet once. This avoids coupling public CSS delivery to Stencil's internal global-style output path.
- Added build-time checks that the compiled CSS contains the default surface token, motion duration token, reduced-motion and forced-colors media queries, and system color values.
- Added a Sass unit test that compiles the same global stylesheet source and validates these rules. Playwright foundation tests now wait explicitly for a semantic token to become available before testing theme/media behavior.

## Follow-up: curated icon expansion and au-input

- Updated the package export manifest, generated Storybook registration, icon catalogue documentation, and regression assertions so the identifiers, modules, exports, and story registrations remain aligned.
- Added `au-input` under the `forms` domain with a native input in Shadow DOM, same-tree native label association, typed input/size/mode contracts, safe runtime fallbacks, prefix/suffix slots, size and state styling, hint/error descriptions, and a public focus method.
- Implemented form association through Stencil's `formAssociated` option and `@AttachInternals()`: values participate in `FormData`, native validity is forwarded to `ElementInternals`, disabled fieldsets are respected, and reset/state-restore callbacks synchronize the control. The component does not insert a hidden input or duplicate native `input`/`change` events.
- Kept ARIA relationships inside the component's Shadow DOM. Consumers use the visible `label` or `aria-label`; internal hint/error IDs are connected to the inner input. External ID references are not exposed because ID-based ARIA references do not cross Shadow DOM tree boundaries.
- Added `au-input` component specs, Storybook playground/states/form examples, Chromium Playwright coverage for labeling, native event retargeting, adornments, validation, form data, reset and axe, and updated catalogue/roadmap documentation.
- Static architecture, token, Vitest configuration, Storybook configuration, Storybook registration, and TypeScript/TSX/JavaScript syntax checks passed in the source workspace. Dependency-backed Stencil compilation, TypeScript project typechecking, Vitest, Storybook rendering, Playwright, and package-install/tree-shaking validation remain unverified here because this workspace does not contain `node_modules` and the npm registry was unreachable.

- The outline generator verifies the pinned source version, complete source count, representative files, SVG structure, and upstream MIT licence.

- Replaced generated per-icon SVG source modules and Tabler outline/filled catalogues with a Lucide names-only constants map and on-demand `@lucide/icons/dynamic` imports. The public package exposes one `./icons` entrypoint.
