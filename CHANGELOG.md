# Changelog

All notable changes to `@re-code/aurora` are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versioning policy in
[`docs/RELEASE.md`](docs/RELEASE.md).

## [Unreleased]

## [0.3.0] - 2026-11-29

The components requested by the `re;Flux` docs frontend rebuild (Step 9). The drawer is not a new tag:
use `au-dialog placement="start | end | top | bottom"`, which has been available since `0.2.0`.

### Added

- `au-stat` (`@re-code/aurora/data-display/au-stat`, with a `/constants` sidecar): a metric tile with a
  label, a value, a unit and a delta, one native description list per stat. The direction (`trend`) is
  shown by an icon and a hidden word, and is independent of the good-or-bad `intent`. Values use tabular
  numerals, and `live="polite"` announces changes through the shared announcer (never on first render).
  `trending-up` and `trending-down` join the core icons.
- `au-kbd` (`@re-code/aurora/data-display/au-kbd`, with a `/constants` sidecar): a keyboard shortcut hint
  that draws one key combination (`keys="Mod+K"`) as nested native `kbd` elements. `Mod` and the
  modifier glyphs follow the platform (`platform` is `auto`, `apple` or `other`, a deterministic
  override for SSR and tests), symbols get a visually hidden name (`⌘` is read "Command", names can
  be translated with the `keyNames` property), the separator is silent and the keys never run
  together in the accessibility tree. It presents a shortcut and never listens for it.
- `au-list` and `au-list-item` (`@re-code/aurora/data-display/au-list` and `.../au-list-item`, with a
  `/constants` sidecar for `au-list`): a list of rows with leading, title, description and trailing
  slots, admitted narrowly for the link row. An `au-list-item` with an `href` renders one native link
  around its title, stretched over the whole row (one tab stop, one focus ring, the title as the name
  and the subtitle as the description), with the shared link rules, `current` (`aria-current` and a
  non-color indicator) and `disabled`. The list host is the named `list` and `au-list-item` delegates
  focus to its link.
- `au-table` (`@re-code/aurora/data-display/au-table`, with a `/constants` sidecar): an enhancer for a
  native `<table>` that you write, not a data grid. Sortable headers (`data-table-sort` and a native
  button, `sort-key` and `sort-direction`, an `aria-sort` owned by the component and a user-only,
  non-cancelable `au-sort` event; you reorder the rows), a scroll region that is a named, focusable group
  only while it overflows, and a sticky header inside a bounded scroller. The cell styles (zero
  specificity, working before the element upgrades) ship in `styles.css`, which grows by about 0.8 kB
  gzip.
- `au-skeleton` (`@re-code/aurora/feedback/au-skeleton`, with a `/constants` sidecar): a decorative
  placeholder for content that is loading, in `text` (with `lines` and a shorter last line), `circle` and
  `rect` shapes. The host is always `aria-hidden="true"` and has no role, so the loading semantics stay
  yours (`aria-busy` on the region and one message through `announce()`). The shimmer is static under
  reduced motion and each bar is a `GrayText` outline in forced colors. `styles.css` gains an
  `au-skeleton:not(:defined)` rule that paints one static bar before the element upgrades (about 44 B
  gzip). Admitted narrowly: it has no call site in the docs app yet.
- `au-progress` (`@re-code/aurora/feedback/au-progress`, with a `/constants` sidecar): a linear progress
  bar that wraps one native `<progress>` in its shadow root, so the role and the value stay the
  platform's. It adds a required name (`label`, or `hide-label` with an `aria-label`; one warning per
  document when it is missing), determinate and indeterminate modes, `max`, `value-text` as the single
  owner of `aria-valuetext` and the visible readout, an `aria-hidden` localized percent (`show-value`),
  two sizes plus `--aurora-progress-block-size`, static stripes under reduced motion and a
  `Highlight` on `Canvas` bar in forced colors. It is not a live region: announce milestones through
  `announce()`. `au-spinner` stays deferred.

## [0.2.0] - 2026-11-28

The first public release, published by the owner on the default `latest` tag (no `beta` tag: while the
version is below `1.0.0` it is understood as an early release).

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
