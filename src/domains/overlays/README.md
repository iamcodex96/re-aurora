# Overlays domain

Layered, transient, or focus-managed interaction patterns. Potential examples include dialog, popover, tooltip, drawer, and context menu. Implemented so far: `au-dialog` (also the drawer, through its `placement` property), `au-popover`, `au-tooltip` and `au-menu` (a menu button, with `au-menu-item`).

These are coverage examples, not an approved component backlog. Evaluate the native platform first (for example, the Popover API or dialog element) and add an Aurora abstraction only when it provides a coherent, reusable contract beyond a thin wrapper.

## Boundary rules

- Own this domain's component contracts, constants, types, stories, and tests.
- Do not import implementation files from another domain.
- Define focus management, dismissal, stacking, nested interaction, inert background behavior, and cleanup before implementation.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
