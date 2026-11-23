# Shared contracts

This area is reserved for framework-neutral contracts genuinely shared by multiple domains, such as event utilities and public cross-domain types. Do not use it as a dumping ground for single-domain helpers. Shared contracts must not depend on component domains or the Basics/Flux integrations.

`form-control/` is admitted because six form-associated components (`au-input`, `au-textarea`, `au-checkbox`, `au-switch`, `au-radio-group`, `au-select`) consume it. This follows the roadmap decision recorded in `COMPONENT_CATALOG.md` ("form-value utilities"). It is internal and has no package export.

`roving-focus/` is admitted because it is shared across the forms domain (`au-radio-group`) and the navigation domain (`au-tabs`, Step 5). It holds the pure key-to-index logic and the internal item-update event for grouped components, and has no package export. The contract is in `COMPONENT_CONVENTIONS.md`, section "Grouped components".

`warn-once.ts` is admitted because `overlays` (`au-popover`, `au-tooltip`) and `feedback` (`au-toast-region`) both need it. It logs a `console.warn` at most once per document and key. It has no package export.

`navigation/` is admitted because `actions` (`au-button` link mode) and `navigation` (`au-nav-link`, `au-link`, `au-breadcrumb`, `au-toc`, Step 5) both consume it. It holds the pure `aria-current` token normalizer, the `_blank` and `rel` rules for links, and the default new-tab label, and it has no package export. The contract is in `COMPONENT_CONVENTIONS.md`, section "Navigation API".
