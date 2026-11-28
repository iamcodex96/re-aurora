# Layout components

Public Stencil components owned by the `layout` domain live in individual `au-*` directories here. Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.

Current components:

- `au-container` — token-backed maximum-width wrapper with responsive gutters.
- `au-divider` — horizontal or vertical separator with an optional label, inset and decorative mode. A bare `<hr>` is still the right choice for a plain horizontal rule.
- `au-splitter` — resizable two-pane layout with the window splitter semantics: a focusable separator with a percentage `value`, arrow, Home, End and Enter keys, pointer drag and RTL, and one user-only `au-splitter-change` event per interaction.
