# Contributing and development

Aurora is still in its foundations and catalogue-planning phase. Do not implement product components until the architecture, component selection, tokens, packaging, and testing foundations have been reviewed and validated.

## Local setup

- Use Node.js `>=22.12.0` and npm `>=10.9.0`.
- Run `npm install` and commit the generated lockfile with dependency changes.
- Run `npm run check` before opening a pull request.
- Run `npm run storybook` to review foundations and themes.
- Run `npm run test:e2e` to exercise the foundation preview in Chromium.

## Working rules

- Keep the public package framework-agnostic and use Stencil, strict TypeScript/TSX, SCSS, and native Web APIs. Do not introduce jQuery.
- Use Semantic UI as a broad coverage reference only; do not clone its catalogue, API, or visual language. Follow `docs/COMPONENT_CATALOG.md` when proposing a component.
- Follow domain boundaries; do not import another domain's implementation.
- Follow `docs/COMPONENT_CONVENTIONS.md` for per-component structure and state ownership.
- Keep component-owned states such as `loading` inside the component; do not add parallel `loading/`, `skeleton/`, or `views/` folders by default.
- Keep design-token source changes in `src/foundations/tokens/tokens.json`; regenerate checked-in Sass/TypeScript outputs with `npm run tokens:generate`.
- Components consume semantic CSS Custom Properties, not theme-specific Sass values.
- Utility CSS is opt-in and generated from Sass mixins, not handwritten duplicate classes.
- Define acceptance criteria and tests before implementing behavior. Use Given/When/Then test names.
- Add keyboard, semantic, and automated accessibility coverage with every interactive component.
- Use `@re-code/basics` for generic utilities already provided by the ecosystem; import it only through `src/integrations/basics/`.
- Use `@re-code/flux` as the primary programmatic animation engine; import it only through `src/integrations/flux/`. Keep simple transitions in CSS and lazy-load Flux for animated behavior.
- Do not duplicate a Basics utility or build a competing animation lifecycle inside Aurora.
- Do not port, delete, or edit anything in `re;Flux` without a separately approved migration task.
- Do not publish, create a remote repository, push, or commit unless explicitly requested.

## Before first release

Generate and commit the npm lockfile; validate the package tarball and clean consumer imports; confirm license and repository metadata; approve public component APIs; run Chromium/Firefox/WebKit and accessibility checks appropriate to the components being released.

## Shared semantic constants

Before adding a component-specific size, color, spacing or layout enum, check `src/foundations/constants/constants.json`. Reuse a global semantic constant when the concept is shared, but let each component declare its supported subset and fallback. `SIZE` expresses a semantic component size; `SPACING` expresses physical CSS dimensions. `PADDING`, `MARGIN` and `GAP` are semantic presets derived from the same spacing tokens. Keep visual treatments such as `CARD_VARIANT` component-specific. Edit canonical JSON sources only; run `npm run tokens:generate` and commit generated outputs. TypeScript exports come from the package root, and matching Sass maps are forwarded from `@re-code/aurora/scss`. Every global constant family must be represented in `Foundations/Constants` Storybook stories and covered by generated-source tests.
