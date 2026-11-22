# `re;Flux` extraction audit — pending source access

**Status: pending.** The `re;Flux` checkout was not present in the available workspace during Aurora bootstrap. No source files were inspected, no existing props or consumers were verified, and no migration recommendation is represented as a completed audit.

The paths below were supplied in the bootstrap brief and are reference leads only; their current contents and existence have not been re-verified:

- `apps/docs/src/components/ui/UiPrimitives.ts`
- `apps/docs/src/styles/components/_ui-primitives.scss`
- `apps/docs/src/styles/abstracts/_tokens.scss`
- `apps/docs/src/styles/layout/_primitives.scss`

## Candidate inventory to complete after read-only checkout inspection

Every classification below remains **needs investigation** until the implementation, usage sites, styles, and dependencies can be inspected. Do not port or delete anything from `re;Flux` as part of this pending audit.

| Candidate group                        | Classification now  | Evidence required to classify                                                                                        |
| -------------------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Layout wrappers and app-shell patterns | Needs investigation | Separate reusable layout behavior from docs navigation, page width, and routing assumptions.                         |
| Cards and sheets                       | Needs investigation | Identify surface behavior, composition/slots, elevation, responsive rules, and app-specific variants.                |
| Buttons and button toggles             | Needs investigation | Record variants, sizes, disabled/loading behavior, router integration, event contracts, and consumers.               |
| Icons                                  | Needs investigation | Identify source, licenses, naming/size API, decorative vs named usage, and packaging strategy.                       |
| Chips and badges                       | Needs investigation | Distinguish labels from interactive filters and status semantics.                                                    |
| Dividers                               | Needs investigation | Check orientation, spacing, semantic role, and token dependencies.                                                   |
| Alerts                                 | Needs investigation | Identify status/live-region behavior, dismiss controls, and use-case-specific messaging.                             |
| Avatars                                | Needs investigation | Record image/fallback behavior, accessible names, and sizing conventions.                                            |
| Expansion panels                       | Needs investigation | Inspect keyboard pattern, heading semantics, single/multiple expansion rules, and state persistence.                 |
| Tables and lists                       | Needs investigation | Separate semantic primitives from data presentation, sorting, selection, and application-specific structure.         |
| Form controls                          | Needs investigation | Record label/help/error relationships, validation contracts, native form participation, and control types.           |
| Progress indicators                    | Needs investigation | Identify determinate/indeterminate states, value semantics, labeling, and reduced-motion behavior.                   |
| Design tokens                          | Needs investigation | Classify reusable semantic tokens separately from `re;Flux` branding, animation visualization, and docs-only tokens. |
| Primitive SCSS/layout styles           | Needs investigation | Map selectors to their consumers and distinguish framework-neutral rules from documentation layout assumptions.      |

## Required per-candidate audit fields

For each candidate approved for deeper review, record:

1. Verified source path and current public/internal consumers.
2. Current framework, dependencies, and coupling to `vue-router` or Vue runtime behavior.
3. Reusable behavior and observed props/events/slots; do not infer these from names.
4. Proposed `aurora-*` tag/API, with changed behavior called out explicitly.
5. Style/token dependencies and candidate public CSS custom properties.
6. Accessibility semantics and interaction requirements.
7. Migration risks, behavior differences, and rollback path.
8. Safest migration order, with tests and consumers that must pass before removing the old implementation.

## Provisional migration safety rule

First classify behavior and tokens; then approve public APIs; then implement and test Aurora equivalents; then add Aurora to `re;Flux` behind a separately reviewed change; only remove existing code after every known consumer has migrated and verification passes. `EntityId` or any application-specific identity/routing model should not be reinterpreted as a reusable UI contract without evidence.
