# Contrast sweep of literal component colors

Context: `au-badge color="warning"` used a literal amber and failed WCAG AA (found by the landing). This sweep checks every literal color in `src/components/**` and makes the failing ones follow the theme.

## Inventory method

`grep` for `#hex`, `rgb()`, `hsl()` and named colors in `src/components/**/*.scss|tsx`. Classes:

- A. Fallback of a `--aurora-color-*` token (`var(--aurora-color-x, #literal)`): only used when no theme is loaded; acceptable when it equals the default theme value.
- B. Literal with no theme token (`var(--aurora-badge-danger-color, #a63838)`): never follows the theme. These are the candidates.
- C. Shadows and translucent overlays (`rgb(15 23 42 / 16%)`): not text, background or icon colors that carry contrast.
- D. Story-only `.stories.scss` overrides: consumer examples, out of scope.

## Acceptance criteria

- AC-CS1 (Playwright e2e, `tests/e2e/contrast-sweep.spec.ts`): Given a static story (Playground, Variants, Usage) of a feedback, forms or data-display component, in each of the 7 appearances (default light and dark, dark, glass light and dark, minimal light and dark) on the themed canvas, When axe checks `color-contrast`, Then there is no failure.
- AC-CS2 (`tests/e2e/badge-danger.spec.ts`): the soft danger badge text is the `--aurora-color-danger` token, and `--aurora-badge-danger-color` still overrides it.
- AC-CS3: any theme token adjusted to pass AC-CS1 keeps the contrast tests of `tests/foundations/` green.
