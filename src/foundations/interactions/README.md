# Interaction foundations

Aurora centralizes shared interaction treatments without forcing every component into one visual state model.

- `focus-ring` applies the canonical visible outline to a focused control or wrapper.
- `focus-visible` applies that outline only to keyboard-visible focus.
- `disabled-state` applies the shared disabled cursor and opacity.

Themes expose the corresponding `--aurora-focus-ring-*` and `--aurora-disabled-*` custom properties. Components retain ownership of their semantic states (selected, invalid, read-only, pressed, expanded) and compose these mixins where appropriate.

The mixins are forwarded from `@re-code/aurora/scss`; the direct Sass entrypoint is `@re-code/aurora/scss/interactions.scss`.
