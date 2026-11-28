# `@re-code/aurora`

**Status: component implementation phase. Published on npm as `@re-code/aurora`. Current components: `au-button`, `au-label`, `au-input`, `au-textarea`, `au-checkbox`, `au-switch`, `au-radio-group`, `au-radio`, `au-select`, `au-card`, `au-badge`, `au-container`, and `au-icon`.**

Aurora is a themeable, framework-agnostic Web Components library and design-system foundation. It offers reusable UI capabilities without imposing a visual identity or a framework runtime.

[Semantic UI](https://semantic-ui.com/introduction/getting-started.html) is a north-star reference for the breadth of UI problems worth considering, not a blueprint or component checklist. Aurora adds components only when recurring needs, composition limits, accessibility contracts, theming, and developer value justify them. See [the component catalogue direction](docs/COMPONENT_CATALOG.md).

## Principles

- Domain-oriented architecture (DDD) and behavior-first tests (TDD).
- Stencil + strict TypeScript/TSX and native Web APIs; no jQuery.
- Semantic CSS Custom Properties as the runtime theming contract.
- Canonical design-token JSON generating Sass maps and TypeScript constants.
- Optional Sass utility mixins for Bootstrap-compatible spacing, sizing, typography, flexbox, grid, colors, positioning, borders, and responsive breakpoints.
- Component-owned states: loading/disabled/etc. stay in the component; no parallel view implementation by default.
- Composition first; do not create components just to increase catalogue size.
- Accessibility, keyboard behavior, and reduced-motion support treated as requirements.
- Ecosystem integration: `@re-code/basics` provides generic utilities and `@re-code/flux` is Aurora’s primary programmatic animation engine. Flux is lazy-loaded when motion is requested; CSS remains suitable for simple transitions.

## Source domains

`actions`, `forms`, `layout`, `navigation`, `data-display`, `feedback`, and `overlays`. These are responsibility boundaries, not a fixed component backlog. `src/components/primitives` contains low-level components such as `au-icon` that may be composed by product domains. Foundations (tokens, icons, themes, utilities, and accessibility) are shared infrastructure. Cross-domain imports are checked automatically.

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

Import `@re-code/aurora/styles.css` once to enable default semantic tokens, reduced-motion and forced-colors foundations. Optional themes remain separate imports. Shared component spacing presets are available as `PADDING.small` and `MARGIN.medium` from the package root; the opt-in utility catalogue follows Bootstrap 5 naming and responsive breakpoints (`p-6`, `px-lg-10`, `d-md-flex`, `col-md-6`). Component-specific choices use constants such as `CARD_VARIANT.surface`. See [Theming](docs/THEMING.md) for responsive utilities, CSS Custom Property overrides, Sass map configuration, and utility generation.

## Component development

Current product components include `au-button`, `au-label`, `au-input`, `au-textarea`, `au-checkbox`, `au-switch`, `au-radio-group`, `au-radio`, `au-select`, `au-card`, `au-badge`, and `au-container`; `au-icon` is the shared primitive. Their public contracts, composition rules, and tests establish the conventions for later components.

- [Component catalogue direction](docs/COMPONENT_CATALOG.md): when a public component is justified.
- [Component conventions](docs/COMPONENT_CONVENTIONS.md): directory structure, state ownership, API conventions, and tests.

## Icons

See [Icon system](docs/ICONS.md) for the Lucide names-only constants, core icons, opt-in loading by name (`enableIconAutoload()`), `registerLucideIcons()`, color API and custom icon registration.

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

## After moving Stencil component sources

When migrating an existing checkout from the old `src/domains/**` component location, first remove the legacy component folders and stale Stencil outputs, then rebuild:

```bash
rm -rf src/domains/actions/au-button src/domains/forms/au-label
npm run clean:stencil
npm run build:lib
```

The canonical decorated-component source tree is `src/components/<domain>/<component>/`. `src/domains/` is reserved for architecture metadata and documentation.

Storybook documents the components using Lit-based Web Component stories. Its preview registers only the documented Stencil component modules, keeping the development catalogue aligned with Aurora's granular exports. Run `npm run storybook` to open the catalogue.

### Repair Storybook configuration

If a ZIP update leaves stale files in the hidden `.storybook` directory, run `npm run repair:storybook-config`. The library build regenerates per-component Storybook registration from the package exports. See [Storybook troubleshooting](docs/STORYBOOK_TROUBLESHOOTING.md).

Event contracts are defined in [docs/EVENTS.md](docs/EVENTS.md).

## Licence

Aurora is released under the [MIT License](LICENSE). Third-party notices: the Lucide icons are ISC licensed.
