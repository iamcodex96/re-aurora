# Themes with their own character (glass, dark, minimal)

Pre-Phase 6 fix. Problem: the glass theme is barely visible, and `minimal` and `dark` have little identity of their own.

## Diagnosis

1. `--aurora-effect-surface-backdrop` was defined by the glass theme but consumed by no component. Only `au-card` blurred, with a fixed value.
2. The glass canvas was a flat color, so a blur had nothing to blur and a 78% surface looked white.
3. `minimal` was `default` with smaller radii and no shadows; `dark` only changed colors.

## Decisions

- **TH-D1 One backdrop token.** `--aurora-effect-surface-backdrop` (`none` by default) is read, with a `none` fallback, by every translucent-capable surface: dialog (and its drawer placements), popover, menu, combobox popup, navbar panel, sidebar-nav, toast and the `glass` card variant. Tooltip is excluded (small inverse surface, nothing to show through). The card keeps its own `--aurora-card-glass-blur` and gains `--aurora-card-glass-backdrop`; its fallback is `--aurora-effect-glass-backdrop` (unset by default, so the explicit `glass` variant keeps blurring with `--aurora-card-glass-blur`, `0.875rem`, in every theme; the glass theme sets it to the same value as the surface token and reduced transparency to `none`).
- **TH-D2 Overlay opacity amends D15.** D15 (opaque overlays) stays the default. A new token `--aurora-effect-overlay-alpha` (default `1`) is the alpha the overlays give their surface; the glass theme sets it to `0.86`/`0.88`, so blur is visible at the edges while text stays readable. Contrast is verified against the **worst backdrop** (every color of the canvas effect), and `prefers-reduced-transparency` resets it to `1` and the backdrop to `none`.
- **TH-D3 Canvas effect.** `--aurora-effect-canvas` (`none` by default) is a background-image painted over `--aurora-color-canvas` on any element with `data-aurora-theme` of glass or dark; on the root it is `fixed`. Glass: three soft color blobs. Dark: one soft glow. Storybook foundation stories paint it too.
- **TH-D4 Shine.** The glass shadows carry an inset top highlight, so every elevated surface gets a bright edge; the drop shadows are stronger.
- **TH-D5 Dark** gets real shadows (the default ones are invisible on dark), a glow canvas and a subtle ring.
- **TH-D6 Minimal** is "ink on paper": square corners (`0` radii), an ink border, a canvas distinct from the surface, no shadows, no blur.

## Acceptance criteria

| ID    | Level | Criterion                                                                                                                                                                                                                                                                                          |
| ----- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-T1 | unit  | Given the glass theme in both schemes, Then `--aurora-effect-surface-backdrop` has a blur of at least 20px and a saturate(); under reduced transparency it is `none`.                                                                                                                              |
| AC-T2 | unit  | Given glass (both schemes) and dark, Then `--aurora-effect-canvas` has gradients (glass: at least 3); default and minimal have none.                                                                                                                                                               |
| AC-T3 | unit  | Given glass, Then `--aurora-effect-overlay-alpha` is between 0.7 and 0.95 in both schemes and `1` under reduced transparency; every other theme has `1`.                                                                                                                                           |
| AC-T4 | unit  | Given glass, Then the three shadow tokens contain an inset highlight. Given dark, Then they are not `none` and have a shadow alpha of at least 40%.                                                                                                                                                |
| AC-T5 | unit  | Given minimal, Then the three radii are `0`, the shadows `none`, the border has at least 7:1 against the canvas, and the canvas differs from the surface.                                                                                                                                          |
| AC-T6 | unit  | Given each of default, dark, glass, glass dark, minimal and minimal dark (and glass under reduced transparency), Then text, muted text, primary, status colors and primary-on-primary-contrast reach AA (4.5:1) on the surface composited over the worst canvas color, and on the overlay surface. |
| AC-T7 | unit  | Given the sources of dialog, popover, menu, combobox, navbar, sidebar-nav, toast and card, Then each reads `--aurora-effect-surface-backdrop` (card: through its own chain), with a `none` fallback.                                                                                               |
| AC-T8 | e2e   | Given the glass theme on the root, When each overlay surface is open, Then its computed `backdrop-filter` has a blur; Given the default theme, Then it is `none` (card `glass` variant excepted).                                                                                                  |
| AC-T9 | e2e   | Given the glass theme in both schemes, Then the root's computed background image has a gradient. Axe finds no violations on the Storybook pages in the four themes (existing story axe runs, in the new themes).                                                                                   |

## Out of scope (Phase 6)

Firefox, WebKit and screen-reader verification of the new themes.
