# au-badge

A compact, non-interactive label for categorization, metadata and status context. `au-badge` provides semantic color intent and visual treatment without imposing a live-region role or announcing ordinary labels.

For a removable or selectable label, use `au-chip`.

## Usage

```ts
import {
  BADGE_COLOR,
  BADGE_SIZE,
  BADGE_VARIANT,
} from '@re-code/aurora/data-display/au-badge/constants';
```

Vue template example:

```html
<au-badge :variant="BADGE_VARIANT.soft" :color="BADGE_COLOR.success" :size="BADGE_SIZE.small"
  >Published</au-badge
>
```

Plain HTML can use the serialized values:

```html
<au-badge variant="soft" color="success" size="small">Published</au-badge>
<au-badge variant="outline" color="neutral" pill>Design token</au-badge>
```

## Properties

| Property  | Values                                                                    | Default   | Description                                                        |
| --------- | ------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------ |
| `variant` | `soft`, `solid`, `outline`                                                | `soft`    | Surface treatment. Unsupported values fall back to `soft`.         |
| `color`   | `neutral`, `primary`, `secondary`, `info`, `success`, `warning`, `danger` | `neutral` | Semantic visual intent. Unsupported values fall back to `neutral`. |
| `size`    | `small`, `medium`                                                         | `small`   | Density of the label. Unsupported values fall back to `small`.     |
| `pill`    | Boolean                                                                   | `false`   | Uses a fully rounded shape.                                        |

## Slots

| Slot    | Description                                                  |
| ------- | ------------------------------------------------------------ |
| default | Badge label, including optional consumer-owned icon content. |

## CSS parts

`badge` exposes the rendered label for consumer customization.

## CSS custom properties

The component supports `--aurora-badge-radius`, `--aurora-badge-font-family`, `--aurora-badge-font-weight`, `--aurora-badge-font-size-small`, `--aurora-badge-font-size-medium`, and per-color `--aurora-badge-{color}-{color|background|border}` overrides. Neutral solid badges additionally support `--aurora-badge-neutral-solid-background` and `--aurora-badge-neutral-solid-color`.

The `warning` text color is `--aurora-badge-warning-color`, which falls back to the theme's `--aurora-color-warning` (and to `#795300` when no theme token exists). It used to fall back to a fixed amber that was 4.19:1 on a light surface and about 2:1 on a dark one, so it follows the theme now, like `info` and `success`. Override `--aurora-badge-warning-color` to set another color; you then own its contrast.

## Accessibility

The component does not add an ARIA role, live-region behavior, or interactive semantics. Use native text and surrounding context to communicate meaning; never rely on color alone.
