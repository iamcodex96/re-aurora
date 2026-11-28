# Feedback components

Public Stencil components owned by the `feedback` domain live in individual `au-*` directories here. Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.

Current components:

- `au-alert` — an inline message with `info`, `success`, `warning` and `danger` variants and an optional dismiss button.
- `au-toast` and `au-toast-region` — transient notifications and their per-document outlet.
- `au-progress` — a linear progress bar that wraps a native `<progress>` (required `label`, determinate or indeterminate, `value-text`, `show-value`, two sizes). It never announces: milestones go through `announce()`.
- `au-skeleton` — a decorative placeholder for loading content (`text` with `lines`, `circle`, `rect`), hidden from assistive technology, static under reduced motion. The consumer owns `aria-busy` and the `announce()` message. Import it in the app shell.
