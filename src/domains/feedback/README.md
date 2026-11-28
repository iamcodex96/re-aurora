# Feedback domain

Components that communicate status, progress, loading, and outcomes. Current components are `au-alert`, `au-toast` and `au-toast-region`, `au-progress` (a linear progress bar around a native `<progress>`) and `au-skeleton` (a decorative content placeholder, admitted narrowly). `au-spinner` stays deferred. Potential examples include message and loader.

A component's own loading state belongs inside that component; do not create a parallel skeleton/view implementation for every component. A general skeleton component is only justified when it has independent, recurring use cases and its own stable API. Live-region and announcement behavior is part of the relevant component contract.

## Boundary rules

- Own this domain's component contracts, constants, types, stories, and tests.
- Do not import implementation files from another domain.
- Specify announcement timing, politeness, dismissal, progress semantics, and reduced-motion behavior where relevant.
- Shared behavior belongs in `src/foundations` or `src/shared` only when a real cross-domain need exists.
- Do not add a component until its use cases, acceptance criteria, and tests are defined.
