# Layout domain

Reusable structural composition and spacing primitives. Potential examples include container, stack, grid, divider, and spacer.

Current components: `au-container`, a token-backed maximum-width wrapper with responsive gutters, centering and block-axis margin, `au-divider`, a separator (`role="separator"`) with orientation, an optional label, inset and a decorative mode, and `au-splitter`, a resizable two-pane layout with a focusable separator that has a value.

These examples are not a required component backlog. Some layout needs are better served by CSS utilities or native layout rather than additional Web Components. Page-specific shells and application navigation should remain with consuming applications unless a reusable, well-defined contract emerges.

## Boundary rules

- Own this domain's component contracts, constants, types, stories, and tests.
- Do not import implementation files from another domain.
- Prefer CSS layout and opt-in Aurora utilities when a custom element adds no meaningful behavior or API.
- Keep router behavior and application-specific page composition outside the domain.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
