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
- Keep `@re-code/basics` and `@re-code/flux` optional; integrate them only for demonstrated use cases.
- Do not port, delete, or edit anything in `re;Flux` without a separately approved migration task.
- Do not publish, create a remote repository, push, or commit unless explicitly requested.

## Before first release

Generate and commit the npm lockfile; validate the package tarball and clean consumer imports; confirm license and repository metadata; approve public component APIs; run Chromium/Firefox/WebKit and accessibility checks appropriate to the components being released.
