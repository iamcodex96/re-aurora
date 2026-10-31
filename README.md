# `@re-code/aurora`

**Status: architecture/foundations phase. Not published. No product UI components implemented yet.**

Aurora is a themeable, framework-agnostic Web Components library and design-system foundation. It offers reusable UI capabilities without imposing a visual identity or a framework runtime.

[Semantic UI](https://semantic-ui.com/introduction/getting-started.html) is a north-star reference for the breadth of UI problems worth considering, not a blueprint or component checklist. Aurora adds components only when recurring needs, composition limits, accessibility contracts, theming, and developer value justify them. See [the component catalogue direction](docs/COMPONENT_CATALOG.md).

## Principles

- Domain-oriented architecture (DDD) and behavior-first tests (TDD).
- Stencil + strict TypeScript/TSX and native Web APIs; no jQuery.
- Semantic CSS Custom Properties as the runtime theming contract.
- Canonical design-token JSON generating Sass maps and TypeScript constants.
- Optional Sass utility mixins for spacing, sizing, typography, flexbox, grid, and borders.
- Component-owned states: loading/disabled/etc. stay in the component; no parallel view implementation by default.
- Composition first; do not create components just to increase catalogue size.
- Accessibility, keyboard behavior, and reduced-motion support treated as requirements.
- Optional integrations with `@re-code/basics` and `@re-code/flux`; neither is required by Aurora core.

## Source domains

`actions`, `forms`, `layout`, `navigation`, `data-display`, `feedback`, and `overlays`. These are responsibility boundaries, not a fixed component backlog. Foundations (tokens, themes, utilities, and accessibility) are shared infrastructure. Cross-domain imports are checked automatically.

## Development

Requirements: Node.js `>=22.12.0` and npm `>=10.9.0`.

```sh
npm install
npm run tokens:generate
npm run check
npm run storybook
npm run test:e2e
```

The first networked install must generate `package-lock.json`; CI currently uses `npm install` until that lockfile is reviewed and committed. Do not fabricate a lockfile without resolving the full dependency graph.

## Design tokens and theming

See [Theming](docs/THEMING.md) for CSS Custom Property overrides, optional themes, Sass map configuration, and opt-in utility generation.

## Component development

- [Component catalogue direction](docs/COMPONENT_CATALOG.md): when a public component is justified.
- [Component conventions](docs/COMPONENT_CONVENTIONS.md): directory structure, state ownership, API conventions, and tests.

## Testing

See [Testing strategy](docs/TESTING.md). Vitest and `@stencil/vitest` cover units and component specs; Playwright and axe cover browser-level integration and accessibility.

## Architecture and project documents

- [Architecture](docs/ARCHITECTURE.md)
- [Refactor report and validation status](docs/REFACTOR-REPORT.md)
- [Roadmap](docs/ROADMAP.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Testing](docs/TESTING.md)
- [Theming](docs/THEMING.md)
- [Contributing](CONTRIBUTING.md)
- [Read-only `re;Flux` extraction audit](docs/EXTRACTION-AUDIT.md)

The `re;Flux` extraction audit remains pending until its source checkout can be inspected. No files are being migrated from `re;Flux` as part of this refactor.
