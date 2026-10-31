# Accessibility principles

Accessibility is part of every component's public contract, not an optional theme. Target WCAG 2.2 AA where applicable and combine automated checks with manual verification.

## Required behavior

- Prefer semantic native HTML and native keyboard behavior. Add ARIA only when native semantics do not express the required behavior.
- Every interactive control needs an accessible name, visible focus indication and predictable keyboard operation.
- Do not communicate state by color alone. Do not rely on blur/transparency for contrast or meaning.
- Honor `prefers-reduced-motion`; preserve functionality when animation is reduced.
- Provide opaque fallbacks for reduced transparency and support `forced-colors: active`.
- Maintain logical reading/focus order at narrow widths and high zoom.
- Focus-managing components must document initial focus, containment, Escape behavior, focus restoration, nested behavior and teardown.

## Verification

For each interactive component, test keyboard-only use, focus visibility, accessible name/role/state, disabled/loading behavior, high zoom/reflow, forced colors, light/dark/optional themes, reduced motion, and axe results. Test components that manage modality or complex focus with at least one screen reader before release.
