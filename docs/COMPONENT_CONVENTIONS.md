# Component structure and conventions

## One directory per public component

Each public component lives inside its domain and owns its implementation, tests, Storybook stories, documentation, and public entrypoint.

```text
src/domains/actions/aurora-button/
├── component/
│   ├── aurora-button.tsx
│   ├── aurora-button.scss
│   ├── aurora-button.types.ts
│   └── aurora-button.constants.ts
├── tests/
│   ├── aurora-button.unit.ts
│   └── aurora-button.spec.tsx
├── stories/
│   └── aurora-button.stories.ts
├── README.md
└── index.ts
```

This is the standard layout, not a requirement to create empty files. A small component only keeps files it actually needs. Add `internal/` when the component has non-public helpers or subcomponents whose complexity justifies the separation. Do not expose internal implementation through the component's `index.ts`.

## Keep component states together

A component owns its own visual and behavioral states. For example, `loading`, `disabled`, `pressed`, and `invalid` belong in the component contract and implementation when they describe that component's state.

A button's loading state should normally render within `aurora-button.tsx` and be styled in `aurora-button.scss`. It does not need a second `loading/`, `skeleton/`, or `views/` implementation. Preserve the component's semantic identity, dimensions, and accessible name while changing its state presentation where appropriate.

A reusable placeholder such as a general content skeleton may become its own public component only when it has independent, recurring use cases and a stable API. It is not a second implementation of every component that can load.

## Composition over duplication

Extract a child component when it has an independent semantic responsibility, public contract, or genuine reuse across contexts. Keep a purely internal visual fragment private. Components may compose public APIs, but domains must not import one another's private implementation files.

## Naming and contracts

- Public tag names use the `aurora-` prefix.
- Keep component-specific constants namespaced, e.g. `BUTTON_VARIANTS` and `BUTTON_SIZES`; derive TypeScript union types from those constants.
- Shared design tokens such as `SIZES` and `MOTION_DURATIONS` remain in foundations and are not duplicated as component constants.
- Prefer semantic properties (`variant`, `size`, `loading`, `disabled`) over collections of unrelated boolean flags.
- Document properties, reflected attributes, defaults, events, slots, CSS custom properties, CSS parts, keyboard behavior, and accessibility semantics.
- Keep component APIs independent of optional `@re-code/basics` and `@re-code/flux` integrations.

## Tests and stories

Tests follow Given/When/Then naming and are written before implementation. Cover pure logic, Stencil behavior, accessible semantics, keyboard interaction, state transitions, and browser-only behavior at the appropriate layer. Storybook demonstrates representative states and themes; it is not a substitute for tests.
