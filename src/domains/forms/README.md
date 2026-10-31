# Forms domain

Components for entering, selecting, and validating user-provided values. Potential examples include text fields, checkbox, radio, select, switch, slider, textarea, and form composition.

These examples describe the domain's coverage, not a promise to implement every control. Prefer native form controls when their behavior and styling hooks are sufficient.

## Boundary rules

- Own value contracts, form association, validation behavior, keyboard interaction, component constants, types, stories, and tests.
- Do not import implementation files from another domain.
- Keep application-specific validation rules, API calls, and business models in consuming applications.
- Define form-associated behavior, labels, descriptions, errors, and submission semantics before implementation.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
