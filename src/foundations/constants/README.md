# Shared semantic constants

`constants.json` is the canonical source for shared component vocabulary. `tokens.json` remains the canonical source for physical design scales, the numeric utility spacing scale, radius, shadow, typography and responsive breakpoints.

Run `npm run tokens:generate` after changing either source. The generator emits frozen JavaScript values, TypeScript declarations and public Sass maps. Never edit generated files directly.

## Global constants

- `SIZE`: semantic component size levels. Each component declares the subset it supports and an explicit fallback. `SIZE.medium` is a semantic label, not a fixed CSS dimension.
- `PADDING`, `MARGIN`, `GAP`: spacing presets derived from the `tokens.json` spacing scale. Margin also supports `auto`; padding and gap support `none`.
- `ALIGNMENT`, `JUSTIFICATION`, `ORIENTATION`: shared layout vocabulary.
- `POSITION`, `PLACEMENT`: positioning vocabulary for layout and future overlay components.
- `COLOR`: semantic color intent accepted by component props; components may expose a supported subset (for example, `COLOR.primary` for `au-badge`).
- `COLORS`: CSS custom-property references for styling application-owned elements (for example, `COLORS.primary` resolves to `var(--aurora-color-primary)`). It is a styling token map, not a component color-prop enum.
- `RADIUS`, `ELEVATION`: semantic aliases to existing radius and shadow tokens.
- `BREAKPOINTS`: exported from the token foundation; uses the Bootstrap 5 mobile-first names `xs`, `sm`, `md`, `lg`, `xl` and `xxl`.
- `SPACING_SCALE`: numeric utility-only steps from `0` through `10`; component-facing `PADDING`, `MARGIN` and `GAP` remain semantic.

Global constants describe intent; they do not mandate that every component supports every value. Component-specific visual treatments and concepts remain local (for example `CARD_VARIANT` and `CONTAINER_SIZE`).

## TypeScript usage

```ts
import { SIZE, PADDING, MARGIN, GAP, ALIGNMENT, COLOR } from '@re-code/aurora';
import { COLORS } from '@re-code/aurora/tokens';

const buttonSize = SIZE.medium;
const cardPadding = PADDING.small;
const layoutGap = GAP.large;
const badgeColorIntent = COLOR.primary;
const customTextColor = COLORS.primary;
```

The previous `SIZES` export is retained as a deprecated semantic spacing alias for compatibility. Use `SIZE` for semantic component sizes and `SPACING` for physical CSS dimensions.

## Sass usage

The same vocabularies are forwarded from the public Sass entrypoint (`@use '@re-code/aurora/scss' as aurora`). Maps are available as `$size`, `$padding`, `$margin`, `$gap`, `$alignment`, `$justification`, `$orientation`, `$position`, `$placement`, `$color`, `$radius` and `$elevation`. Their values match the TypeScript constants.

## Storybook

Every global family must be represented in `Foundations/Constants`: Core Scales documents size and spacing, Layout documents alignment and positioning, and Appearance documents color, radius and elevation. Keep these stories visual and use real Aurora components to render badges and surfaces. Show both the public constant and its applied example; distinguish component intent (`COLOR.primary`) from CSS color tokens (`COLORS.primary`).
