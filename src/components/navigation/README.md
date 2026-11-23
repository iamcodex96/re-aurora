# Navigation components

Public Stencil components owned by the `navigation` domain live in individual `au-*` directories here. Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.

## Components

- [`au-tabs`](au-tabs/README.md), [`au-tab`](au-tab/README.md) and [`au-tab-panel`](au-tab-panel/README.md): a tab set with lazy panels. Import all three entrypoints (`@re-code/aurora/navigation/au-tabs`, `.../au-tab`, `.../au-tab-panel`).
- [`au-navbar`](au-navbar/README.md) and [`au-nav-link`](au-nav-link/README.md): a site header with a collapsing menu, and its link item. Import both entrypoints (`@re-code/aurora/navigation/au-navbar`, `.../au-nav-link`).
- [`au-sidebar-nav`](au-sidebar-nav/README.md) and [`au-nav-group`](au-nav-group/README.md): a docs sidebar with collapsible or static groups and a reveal of the current link; its items are [`au-nav-link`](au-nav-link/README.md). Import all three entrypoints (`@re-code/aurora/navigation/au-sidebar-nav`, `.../au-nav-group`, `.../au-nav-link`).
- [`au-breadcrumb`](au-breadcrumb/README.md) and [`au-breadcrumb-item`](au-breadcrumb-item/README.md): a breadcrumb trail whose last item is the current page, marked by the component. Import both entrypoints (`@re-code/aurora/navigation/au-breadcrumb`, `.../au-breadcrumb-item`).
- [`au-toc`](au-toc/README.md): an in-page "On this page" list that tracks the heading being read (`aria-current="location"`). One entrypoint (`@re-code/aurora/navigation/au-toc`).
