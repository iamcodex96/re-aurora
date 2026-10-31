# Aurora architecture

**Status: foundations and architecture baseline.** This document defines the system to validate before product components are introduced. No product UI components are implemented yet.

## Product direction

Aurora is a themeable, framework-agnostic Web Components library and design-system foundation. It provides reusable UI capabilities without forcing a visual identity. The default theme is neutral; glass and minimal are optional examples, not the product's defining style.

[Semantic UI](https://semantic-ui.com/introduction/getting-started.html) is a north-star reference for the breadth of UI problems a mature library can solve. It is not a blueprint, component checklist, parity target, or instruction to reproduce its API, categories, visual design, or implementation. See [Component catalogue direction](COMPONENT_CATALOG.md).

Aurora is implemented independently with Stencil, TypeScript/TSX, SCSS, native Web APIs, and CSS Custom Properties. TypeScript is used to make contracts explicit; runtime validation is still required for values entering through HTML attributes or untyped JavaScript. jQuery is not part of the stack or an internal abstraction.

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
├── domains/
│   ├── actions/
│   ├── forms/
│   ├── layout/
│   ├── navigation/
│   ├── data-display/
│   ├── feedback/
│   └── overlays/
├── foundations/
│   ├── tokens/
│   ├── themes/
│   ├── utilities/
│   └── accessibility/
├── shared/
├── integrations/
│   ├── basics/
│   └── flux/
├── scss/
├── styles/
└── index.ts
```

Domain responsibilities and the component admission criteria are documented in [Component catalogue direction](COMPONENT_CATALOG.md). The directory layout for each public component is defined in [Component conventions](COMPONENT_CONVENTIONS.md).

## Dependency rules

1. A domain may use foundations and genuinely shared contracts.
2. Domains must not import another domain's implementation directly. Compose through public APIs or promote genuinely shared behavior only when a proven cross-domain need exists.
3. Foundations and shared contracts must not depend on domains or optional integrations.
4. Domains must not depend on optional integrations.
5. Integrations may depend on foundations/shared code, but not on domain internals or other optional integrations.
6. Avoid cross-domain circular dependencies. These rules are checked by `scripts/check-architecture.mjs`.

`src/shared` is intentionally small. Do not create speculative abstractions: promote code only when multiple real consumers need the same stable contract.

## Component structure and state ownership

Each public component gets its own directory inside its domain. Its TSX/SCSS implementation, tests, stories, documentation, and public entrypoint stay together. See [Component conventions](COMPONENT_CONVENTIONS.md) for the canonical structure.

A component owns its own states. For example, `loading`, `disabled`, `pressed`, and `invalid` belong in the component implementation when they describe that component. A button's loading state is rendered within `aurora-button`; it does not require a parallel `loading/`, `skeleton/`, or `views/` implementation. A reusable skeleton may be a separate component only when it solves an independent, recurring problem and has its own stable API.

Extract internal helpers or subcomponents when complexity warrants it. Do not create nested folders pre-emptively or split a component into multiple views simply because it has multiple states.

## Naming and public API conventions

- Custom element prefix: `aurora-` (e.g. `aurora-button`).
- CSS custom property prefix: `--aurora-`.
- Public component options use consistent semantic names such as `variant`, `size`, `disabled`, `loading`, and `type` where appropriate.
- Component option values are exported as namespaced TypeScript constants and derived union types, e.g. `BUTTON_VARIANTS` and `BUTTON_SIZES`. Shared design tokens such as `SIZES` are a separate foundations API.
- Prefer native DOM events and native HTML behavior. Introduce custom event contracts only where there is a concrete need.
- Slots, property/attribute reflection, events, keyboard behavior, CSS parts, and accessibility semantics are part of the public contract and must be documented.
- Validate public attribute values at runtime; TypeScript declarations cannot constrain arbitrary markup or JavaScript callers.

## Design tokens and theming

`src/foundations/tokens/tokens.json` is the canonical source for shared scales (spacing/sizes, widths, radii, typography, shadows, motion, breakpoints, and z-index). `scripts/generate-tokens.mjs` generates:

- Configurable Sass maps in `_config.scss` (maps use `!default` and can be overridden with `@use ... with (...)`). The spacing scale is also exposed as `SIZES`, with semantic names such as `SIZES.medium`.
- Typed TypeScript constants in `tokens.generated.ts`.
- Package-level token modules during the styles build.

Semantic colors and component-facing semantic properties are CSS Custom Properties. These are the public runtime theming contract and inherit through Shadow DOM. Sass maps are a compile-time configuration surface; changing them does not mutate already-running JavaScript values.

Theme hierarchy:

1. Neutral default values.
2. Optional named themes (dark, glass, minimal).
3. Project-level CSS Custom Property overrides.
4. Local contextual overrides when genuinely needed.

Only neutral and dark color-scheme defaults are included by the default global stylesheet. Glass and minimal styles are opt-in. Components must consume semantic/component variables and must never depend on glass-specific tokens.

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

The initial package remains a single npm package. It exposes the Stencil lazy loader, root package API, CSS assets, TypeScript token exports, and Sass modules. Stencil's `dist-custom-elements` output is enabled alongside `dist` as a foundation for granular custom-element delivery. Public entrypoints by component/domain are added only once real components exist and their generated output is verified; do not publish speculative or broken exports.

Do not declare `sideEffects: false` globally because registration and style entry points may have side effects. Verify generated tarball contents and real consumer imports before release.

## Non-goals before the first component

- No product component implementations until the catalogue decision and foundations validation are complete.
- No one-to-one recreation of Semantic UI's component catalogue or API.
- No Vue/React/Angular wrappers.
- No mandatory Basics or Flux dependency.
- No CLI.
- No repository publication, npm publication, remote creation, push, or commit unless separately requested.
