# Navigation domain

Controls and patterns for moving between destinations or sections. Potential examples include breadcrumb, tabs, pagination, and menu.

These examples describe possible coverage, not an approved backlog. Router integrations and application route models remain outside Aurora core. A command menu may be better classified as an action composition; choose the domain from behavior and responsibility.

## Boundary rules

- Own this domain's component contracts, constants, types, stories, and tests.
- Do not import implementation files from another domain.
- Specify keyboard patterns, current/selected state, accessible relationships, and URL/router neutrality before implementation.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.

## Implemented

- `au-tabs` (with `au-tab` and `au-tab-panel`), specified in `docs/specs/phase5-step5-tabs.md`. It depends only on `src/shared/` helpers, so `navigation` still declares no domain dependency.
