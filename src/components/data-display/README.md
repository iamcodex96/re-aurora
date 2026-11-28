# Data Display components

Public Stencil components owned by the `data-display` domain live in individual `au-*` directories here. Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.

Current components:

- `au-card` — themeable content surface with optional header/footer composition slots.
- `au-badge` — compact, non-interactive label for semantic color intent and metadata.
- `au-avatar` — person or entity picture with an image, initials and icon fallback chain, five sizes, two shapes and a named or decorative accessible name (no group component yet; the Usage story shows the stack recipe).
- `au-accordion` and `au-accordion-item` — a set of native `<details>` disclosures with a real heading in each summary, `multiple` or `single` mode (the native `name` rules, enforced by the parent), a disabled state, a CSS height animation behind reduced motion and an after-event `au-toggle`. Import both modules.
- `au-chip` — compact value pill that is static, selectable (`aria-pressed`) or removable, with a separately named remove button, a cancelable `au-before-remove` and focus that moves to a neighbor after removal. Status labels are `au-badge`.
- `au-stat` — a metric tile (label, value, unit, delta and direction) as one native description list, with direction and good-or-bad intent kept apart, tabular numerals and an optional polite announcement of changes through the shared announcer. It paints no surface: put it in an `au-card`.
- `au-kbd` — a keyboard shortcut hint: one key combination as nested native `kbd` elements, with a platform-aware `Mod` (`platform` `auto`, `apple`, `other`), hidden names for symbol glyphs, a silent separator and a `keyNames` localization property. A native `<kbd>` is fine for one literal key in prose.
- `au-list` and `au-list-item` — a list of rows (leading, title, description, trailing), admitted for the link row: one native link around the title, stretched over the whole row, with one tab stop, `current` and `disabled`. The host is the named `list`; a plain text list is `<ul role="list">`. Import both modules.
- `au-table` — an enhancer for a native `<table>` you write (not a data grid): sortable headers (`data-table-sort` and a button, an owned `aria-sort`, the user-only `au-sort` event; you reorder the rows), a scroll region that is a named tab stop only while it overflows, and a sticky header in a bounded scroller. The cell styles ship in `styles.css`.
- `au-code-block` — source code with a copy button, optional line numbers and highlighted lines, a keyboard-reachable scroll region and a pluggable highlighter (none is bundled).

Keep presentation-only wrappers out of the catalogue. Prefer native semantic content inside card slots and add a component only when it owns a reusable visual or behavioral contract.
