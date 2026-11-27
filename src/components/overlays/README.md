# Overlays components

Public Stencil components owned by the `overlays` domain live in individual `au-*` directories here. Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.

The public components so far are `au-dialog` (also the drawer, through `placement`), `au-popover`, `au-tooltip` and `au-menu` (with `au-menu-item`). `au-popover` and `au-menu` share their popover lifecycle through the domain-private `internal/popover-controller.ts`.
