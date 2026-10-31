# Aurora architecture

**Status: first component implementations in progress.** `au-label` and `au-button` establish the first public component contracts and validate the foundations.

## Product direction

Aurora is a themeable, framework-agnostic Web Components library and design-system foundation. It provides reusable UI capabilities without forcing a visual identity. The default theme is neutral; glass and minimal are optional examples, not the product's defining style.

[Semantic UI](https://semantic-ui.com/introduction/getting-started.html) is a north-star reference for the breadth of UI problems a mature library can solve. It is not a blueprint, component checklist, parity target, or instruction to reproduce its API, categories, visual design, or implementation. See [Component catalogue direction](COMPONENT_CATALOG.md).

Aurora is implemented independently with Stencil, TypeScript/TSX, SCSS (compiled through the official `@stencil/sass` plugin), native Web APIs, and CSS Custom Properties. TypeScript is used to make contracts explicit; runtime validation is still required for values entering through HTML attributes or untyped JavaScript. jQuery is not part of the stack or an internal abstraction.

## Product principles

- **DDD by responsibility:** components and their contracts live in the domain that owns their behavior.
- **TDD:** define acceptance criteria and write failing tests before implementation.
- **Composition first:** prefer native HTML, CSS utilities, and composition when a public custom element adds no meaningful reusable behavior or contract.
- **Accessibility first:** semantics, keyboard behavior, focus, contrast, forced colors, and reduced motion are part of component contracts.
- **Themeable, not themed:** components consume semantic/component tokens and do not depend on a particular visual theme.
- **Modular delivery:** imports should not load or register unrelated domains; tree-shaking is verified against real consumer builds.
- **Optional ecosystem integrations:** Basics and Flux may be adopted through explicit adapters when real use cases justify them; neither is required by Aurora core.

## Source structure

```text
src/
├── components/                  # Stencil-discovered custom element sources
│   ├── actions/
│   ├── forms/
│   ├── layout/
│   ├── navigation/
│   ├── data-display/
│   ├── feedback/
│   └── overlays/
├── domains/                     # DDD boundaries and dependency graph
│   ├── dependencies.json
│   └── <domain>/README.md
├── foundations/
├── shared/
├── integrations/
│   ├── basics/
│   └── flux/
├── scss/
├── styles/
└── index.ts                     # Utilities/tokens only; never component exports
```

Domain responsibilities and the component admission criteria are documented in [Component catalogue direction](COMPONENT_CATALOG.md). The directory layout for each public component is defined in [Component conventions](COMPONENT_CONVENTIONS.md).

## Stencil source discovery and package entrypoints

Stencil compiles decorated component sources from `src/components` (configured explicitly with `srcDir: 'src'`). The product domain is the first child directory below that compiler-owned root; the shared `primitives/` layer sits alongside the product domains for cross-domain building blocks, so code remains domain-oriented while following Stencil's component-source convention. `src/domains` stores dependency declarations and domain documentation, not Stencil component implementations.

The package root `src/index.ts` is reserved for runtime utilities, tokens, constants, and data structures. It must not export decorated Stencil components. Component classes are emitted independently by the `dist-custom-elements` output target and exposed through explicit package subpaths such as `@re-code/aurora/actions/au-button` and `@re-code/aurora/forms/au-label`.

Component implementation and component-specific constants remain normal TypeScript/TSX. Stencil owns transpilation of these files, including type aliases and type-only imports. The components must live under the configured `src/components` tree; placing decorated TSX only under `src/domains` leaves it outside Stencil’s component source convention. The canonical token generator emits the root utility runtime as `.mjs` and its declaration contract as `.d.mts`, because the package root re-exports that JavaScript ESM module. Do not work around a component-discovery or compiler configuration problem by converting component TSX and its constants to hand-maintained JavaScript.

## Dependency rules

1. A domain may use foundations and genuinely shared contracts.
2. Component dependencies are allowed when they follow a declared, acyclic domain graph. A component may import another component only through that component's public `index.ts`; private implementation imports are prohibited. Cross-domain edges must be declared in `src/domains/dependencies.json`.
3. Foundations and shared contracts must not depend on domains or optional integrations.
4. Domains must not depend on optional integrations.
5. Integrations may depend on foundations/shared code, but not on domain internals or other optional integrations.
6. Avoid cross-domain circular dependencies. These rules are checked by `scripts/check-architecture.mjs`.

`src/shared` is intentionally small. Do not create speculative abstractions: promote code only when multiple real consumers need the same stable contract.

## Component structure and state ownership

Each public component gets its own directory inside its domain. Its TSX/SCSS implementation, tests, stories, documentation, and public entrypoint stay together, following Stencil’s one-component-per-directory convention. See [Component conventions](COMPONENT_CONVENTIONS.md) for the canonical structure.

A component owns its own states. For example, `loading`, `disabled`, `pressed`, and `invalid` belong in the component implementation when they describe that component. A button's loading state is rendered within `au-button`; it does not require a parallel `loading/`, `skeleton/`, or `views/` implementation. A reusable skeleton may be a separate component only when it solves an independent, recurring problem and has its own stable API.

Extract internal helpers or subcomponents when complexity warrants it. Do not create nested folders pre-emptively or split a component into multiple views simply because it has multiple states.

## Naming and public API conventions

- Custom element prefix: `au-` (e.g. `au-button`, `au-label`).
- CSS custom property prefix: `--aurora-`.
- Public component options use consistent semantic names such as `variant`, `size`, `disabled`, `loading`, and `type` where appropriate.
- Component option values are exported as namespaced TypeScript constants and derived union types, e.g. `BUTTON_VARIANTS` and `BUTTON_SIZES`. Shared design tokens such as `SIZES` are a separate foundations API.
- Prefer native DOM events and native HTML behavior. Do not duplicate native events with Stencil `@Event()` emitters. Use typed custom events only for component-specific outcomes that native events do not express; document their detail and propagation contract in [Aurora event conventions](EVENTS.md).
- Slots, property/attribute reflection, events, keyboard behavior, applicable CSS parts/custom properties, and accessibility semantics are part of the public contract and must be documented.
- Validate public attribute values at runtime; TypeScript declarations cannot constrain arbitrary markup or JavaScript callers.

## Design tokens and theming

`src/foundations/tokens/tokens.json` is the canonical source for shared scales (spacing/sizes, widths, radii, typography, shadows, motion, breakpoints, and z-index). `scripts/generate-tokens.mjs` generates:

- Configurable Sass maps in `_config.scss` (maps use `!default` and can be overridden with `@use ... with (...)`). The spacing scale is also exposed as `SIZES`, with semantic names such as `SIZES.medium`.
- Runtime constants and derived token types in generated `tokens.generated.mjs` plus `tokens.generated.d.mts`.
- Package-level ESM/CJS modules and declarations for `@re-code/aurora/tokens`, generated during the styles build.

Semantic colors and component-facing semantic properties are CSS Custom Properties. The public global stylesheet is compiled from `src/styles/global.scss` by `scripts/build-styles.mjs` and published as `dist/styles.css` (`@re-code/aurora/styles.css`). Consumers import it once; its root custom properties inherit naturally through Shadow DOM. Stencil owns component-scoped styles only. Sass maps are a compile-time configuration surface; changing them does not mutate already-running JavaScript values.

Theme hierarchy:

1. Neutral default values.
2. Optional named themes (dark, glass, minimal).
3. Project-level CSS Custom Property overrides.
4. Local contextual overrides when genuinely needed.

Only neutral and dark color-scheme defaults are included by the default public stylesheet. Reduced-motion and forced-colors semantic overrides are included there too. Glass and minimal styles are separate opt-in CSS assets. Components must consume semantic/component variables and must never depend on glass-specific tokens.

## Sass utilities

Utility classes are generated by opt-in mixins. Consumers can import only the families they need (spacing, sizing, typography, flex, grid, borders), or call `generate-all-utilities()`. Utility declarations consume CSS Custom Properties with Sass fallbacks, so runtime project overrides remain possible.

Examples: `.p-m`, `.gap-l`, `.w-full`, `.text-sm`, `.flex-col`, `.grid-cols-2`, `.rounded-md`.

Aurora does not aim to reproduce Tailwind. Keep the default utility catalogue deliberately small and extensible. Responsive variants are added only when their naming, generated CSS cost, and tests are specified.

## Optional ecosystem integrations

- `@re-code/basics`: optional reusable pure utilities. Do not add it as a required runtime dependency or wrap/re-export its entire API. Integrate only when a concrete Aurora use case benefits from a Basics utility.
- `@re-code/flux`: optional advanced motion adapter. Simple state transitions remain CSS; Flux is for coordinated timelines, physics, gesture-driven and complex motion. Integrate only when a component needs those capabilities.
- Aurora components must work without either integration. Future adapters must handle teardown, reduced motion, and SSR-safe initialization.

## Testing architecture

- Vitest + `@stencil/vitest`: unit and Stencil component specs.
- Playwright Test: browser-level integration and E2E checks.
- `@axe-core/playwright`: automated accessibility checks; these do not replace manual keyboard and screen-reader review.
- Architecture and token-generation checks run in the normal `npm run check` pipeline.
- Storybook is the interactive foundation/component catalogue, not the only test environment.

Tests use explicit imports and Given/When/Then naming. Use unit tests for pure foundations, component specs for Stencil behavior, and Playwright for real browser behavior, Shadow DOM integration, theme inheritance, and key accessibility workflows.

## Packaging strategy

The initial package remains a single npm package. It exposes the Stencil lazy loader, root package API, CSS assets, TypeScript token/component exports, and Sass modules. Stencil's `dist-custom-elements` output provides one generated module per component. Package subpaths expose `@re-code/aurora/actions/au-button` and `@re-code/aurora/forms/au-label` while the general lazy loader remains available. Verify those generated modules from a clean consumer after the first production build.

Do not declare `sideEffects: false` globally because registration and style entry points may have side effects. Verify generated tarball contents and real consumer imports before release.

## Current implementation boundary

- The first product-domain components are `au-label` and `au-button`; `au-icon` is the first shared primitive. Their API, themeability, accessibility, registration, and packaging are validated before broadening the catalogue.
- Do not expand the catalogue until these foundations and component contracts have passed the project validation pipeline.
- No one-to-one recreation of Semantic UI's component catalogue or API.
- No Vue/React/Angular wrappers.
- No mandatory Basics or Flux dependency.
- No CLI.
- No repository publication, npm publication, remote creation, push, or commit unless separately requested.


### Package declaration generation

Stencil owns the lazy `dist` runtime and the per-component `dist-custom-elements` JavaScript/declaration outputs. The public root entrypoint exposes design tokens only, so `scripts/generate-package-types.mjs` creates `dist/types/index.d.ts` after Stencil and style/token packaging complete. Stencil primary-output validation is intentionally disabled because that declaration file is a package-level generated artifact, not a Stencil output. `check-component-outputs.mjs` validates the final paths before Storybook starts.


### Generated package entry declarations and component exports

The package root currently exports design-token runtime values only. After Stencil has completed and the style/token package files exist, `generate-package-types.mjs` writes the matching `dist/types/index.d.ts` entry. The build does not use Stencil primary-package validation for this manually generated package-level type entry. Component `import` and `types` subpath targets are discovered from the actual `dist/components` and `dist/types/components` files, then written to `package.json`; the output check validates those emitted paths rather than assuming a flattened directory layout.


## Compiler and Storybook configuration

The root `tsconfig.json` is also consumed by Stencil and must not set `noEmit: true`; Stencil needs to transpile TSX component sources. Type-only checks invoke `tsc --noEmit` at the command line instead. Storybook configuration files are generated by `repair:storybook-config` and regenerated automatically by the typecheck and Storybook workflows.


## Primitive components and icons

`src/components/primitives` is a shared component layer rather than an eighth product domain. Primitives may depend on foundations/shared contracts but must not depend on product-domain components. Product-domain components may depend on a primitive only through its public component entrypoint. The first primitive is `au-icon`.

The icon identifier object (`ICONS`) contains stable string IDs only. Each Lucide SVG definition is exposed from its own ESM subpath and registered explicitly; `au-icon` consumes the shared registry and renders sanitized inline SVG nodes inside its Shadow Root. This keeps SVG data separate from the base custom element and allows consumer bundlers to include only explicitly imported icon modules.
