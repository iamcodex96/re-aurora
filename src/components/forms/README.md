# Forms components

Public Stencil components owned by the `forms` domain live in individual `au-*` directories here.

- `au-label`: a light-DOM label primitive for native controls in the same tree scope.
- `au-input`: a form-associated text-entry control with native input events, constraint validation, accessible labels/descriptions, and reset support.
- `au-textarea`: a form-associated multi-line text control that reuses the shared form-control helper and adds `rows` and `resize`.
- `au-checkbox`: a form-associated checkbox with checked and indeterminate states that submits its value only while checked.
- `au-switch`: a form-associated switch (a native checkbox with `role="switch"`) that shares the checkbox model.

Add components only when they meet the admission criteria in `docs/COMPONENT_CATALOG.md`.
