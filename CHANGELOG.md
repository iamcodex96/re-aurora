# Changelog

All notable changes to `@re-code/aurora` are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versioning policy in
[`docs/RELEASE.md`](docs/RELEASE.md).

## [Unreleased]

Nothing has been published to npm yet. The first public release is `0.2.0`, published on the default
`latest` tag (no `beta` tag: while the version is below `1.0.0` it is understood as an early release). It
needs the owner's explicit approval (see `docs/ROADMAP.md`, Phase 6). The release date is added here when it
is published.

### Added

- Themeable Web Components built with Stencil: actions, forms, layout, navigation, data display, feedback
  and overlays (see `docs/COMPONENT_CATALOG.md`).
- Design tokens (CSS custom properties, SCSS and the `./tokens` module), the `default`, `dark`, `glass` and
  `minimal` themes, and the opt-in utility classes.
- Public plain modules: `./theme`, `./clipboard`, `./observers`, `./announcer`, the `*/constants` sidecars
  and the optional `./flux` integration.
- `custom-elements.json` and Vue template types (`./vue`).
- A tarball consumer check (`scripts/check-tarball-consumer.mjs`): the packed package is installed into a
  clean directory and used from Node ESM/CJS, TypeScript, Vite and a plain `<script type="module">` page.

### Fixed

- `dist/collection` specifiers are resolved to real files, so the plain modules and the `*/constants`
  sidecars import in Node ESM and not only through a bundler.
- `ButtonSize`, `ButtonType`, `ButtonVariant` and `LabelSize` are importable in the generated
  `components.d.ts` (they were private to the component file).
- `au-menu-item` now has a `tests/` directory in git (an empty directory is not versioned, so a fresh
  checkout failed `check:architecture`).
