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
- `au-navbar` and `au-nav-link`, specified in `docs/specs/phase5-step5-navbar.md`, which also holds the shared decisions of the Step 5 navigation family (Part 0). They import only `src/shared/` helpers (`navigation`, `warn-once`, `roving-focus` for `dispatchItemUpdate` only), render inline SVG instead of `au-icon`, and leave `src/domains/dependencies.json` unchanged.
- `au-sidebar-nav` and `au-nav-group`, specified in `docs/specs/phase5-step5-sidebar-nav.md`. They use the shared `au-nav-link` item, import only `src/shared/` helpers and the domain-internal `src/components/navigation/internal/reveal.ts` (the scroll reveal that the TOC will reuse), and leave `src/domains/dependencies.json` unchanged.
- `au-breadcrumb` and `au-breadcrumb-item`, specified in `docs/specs/phase5-step5-breadcrumb.md`. The item is not an `au-nav-link` (its `aria-current` is parent-owned, not consumer-owned). They import only `src/shared/` helpers (`navigation`, `warn-once`, `roving-focus` for `dispatchItemUpdate` and the event name only) and leave `src/domains/dependencies.json` unchanged.
- `au-toc`, specified in `docs/specs/phase5-step5-toc.md`. It imports only `src/shared/warn-once.ts` and the domain-internal `src/components/navigation/internal/reveal.ts` (shared with `au-sidebar-nav`), keeps its pure model in `au-toc/internal/toc-model.ts`, and leaves `src/domains/dependencies.json` unchanged.
