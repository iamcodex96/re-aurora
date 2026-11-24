# Data Display components

Public Stencil components owned by the `data-display` domain live in individual `au-*` directories here. Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.

Current components:

- `au-card` — themeable content surface with optional header/footer composition slots.
- `au-badge` — compact, non-interactive label for semantic color intent and metadata.
- `au-avatar` — person or entity picture with an image, initials and icon fallback chain, five sizes, two shapes and a named or decorative accessible name (no group component yet; the Usage story shows the stack recipe).
- `au-chip` — compact value pill that is static, selectable (`aria-pressed`) or removable, with a separately named remove button, a cancelable `au-before-remove` and focus that moves to a neighbor after removal. Status labels are `au-badge`.
- `au-code-block` — source code with a copy button, optional line numbers and highlighted lines, a keyboard-reachable scroll region and a pluggable highlighter (none is bundled).

Keep presentation-only wrappers out of the catalogue. Prefer native semantic content inside card slots and add a component only when it owns a reusable visual or behavioral contract.
