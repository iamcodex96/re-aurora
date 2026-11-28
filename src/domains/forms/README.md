# Forms domain

Components for entering, selecting, and validating user-provided values. Potential examples include text fields, checkbox, radio, select, switch, slider, textarea, and form composition.

These examples describe the domain's coverage, not a promise to implement every control. The public controls so far are `au-label`, `au-input`, `au-textarea`, `au-checkbox`, `au-switch`, `au-radio-group`, `au-radio`, `au-segmented-control`, `au-segmented-option`, `au-slider`, `au-combobox`, `au-number-input`, `au-field` and `au-select`. Prefer native form controls when their behavior and styling hooks are sufficient.

## Boundary rules

- Own value contracts, form association, validation behavior, keyboard interaction, component constants, types, stories, and tests.
- Components may depend on other component public entrypoints when the dependency follows the domain graph; never import another component’s private implementation.
- Keep application-specific validation rules, API calls, and business models in consuming applications.
- Define form-associated behavior, labels, descriptions, errors, and submission semantics before implementation. `au-label` is a light-DOM label primitive; `au-input` owns its native label/control relationship inside its own Shadow DOM and participates in forms through Stencil `ElementInternals`.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
