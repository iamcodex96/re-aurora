# Data Display domain

Components that present structured or descriptive information. Current components are `au-card`, `au-badge`, `au-code-block`, `au-avatar`, `au-chip`, `au-accordion`, `au-accordion-item`, `au-stat` (a metric tile), `au-kbd` (a keyboard shortcut hint), `au-list` and `au-list-item` (a list of rows, with link rows) and `au-table` (an enhancer for a native table). Potential future examples include avatar group.

These examples are coverage prompts, not a required component list. Keep data fetching, application data models, and product-specific formatting outside this domain. Prefer composition when a presentation pattern does not need its own reusable behavior or contract.

## Boundary rules

- Own this domain's component contracts, constants, types, stories, and tests.
- Do not import implementation files from another domain.
- Keep data access and application business models in consuming applications.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
