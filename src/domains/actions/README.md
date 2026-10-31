# Actions domain

Components that trigger commands or actions, such as buttons and action groups.

These are examples of the domain's problem space, not a required component backlog. Keep navigation, form-value management, and application workflows outside this domain unless a component has a clear action-oriented contract.

## Boundary rules

- Own this domain's component contracts, constants, types, stories, and tests.
- Cross-domain component dependencies must be declared in `src/domains/dependencies.json` and imported through the target component public entrypoint. Never import another component’s private implementation.
- Prefer native buttons and links when they already satisfy the requirement; add an Aurora component when it provides a reusable API, behavior, accessibility contract, or theming value.
- Compose through other component public entrypoints only when a dependency is justified and declared in `src/domains/dependencies.json`. Never import another component’s private implementation. Keep component states such as `loading`, `disabled`, and `pressed` within the component that owns them.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
