# au-container

A responsive maximum-width content wrapper. `au-container` centralizes content width, inline gutters, centering and block-axis spacing while leaving page semantics to its slotted content.

## Usage

```ts
import { CONTAINER_SIZE } from '@re-code/aurora/layout/au-container/constants';
import { MARGIN, PADDING } from '@re-code/aurora';
```

Vue template example:

```html
<au-container :size="CONTAINER_SIZE.wide" :gutter="PADDING.large" :margin="MARGIN.medium">
  <main>
    <h1>Page title</h1>
    <p>Page content.</p>
  </main>
</au-container>
```

Plain HTML can use the serialized token names (`size="wide" gutter="large" margin="medium"`).

## Properties

| Property   | Values                                                                             | Default  | Description                                                    |
| ---------- | ---------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------- |
| `size`     | `small`, `medium`, `large`, `extraLarge`, `wide`, `fluid`                          | `wide`   | Maximum content width. Unsupported values fall back to `wide`. |
| `gutter`   | `none`, `extraSmall`, `small`, `medium`, `large`, `extraLarge`, `doubleExtraLarge` | `medium` | Inline padding, backed by shared spacing tokens.               |
| `margin`   | `none`, `auto`, and shared spacing presets                                         | `none`   | Block-axis outer margin.                                       |
| `centered` | Boolean                                                                            | `true`   | Centers the maximum-width wrapper horizontally.                |

## Slots

| Slot    | Description                             |
| ------- | --------------------------------------- |
| default | Consumer-owned page or section content. |

## CSS parts

`container` exposes the inner width and spacing wrapper.

## CSS custom properties

`--aurora-container-width-small`, `--aurora-container-width-medium`, `--aurora-container-width-large`, `--aurora-container-width-extra-large`, and `--aurora-container-width-wide` override maximum widths. Their defaults reference the shared `WIDTHS` scale (`lg`, `xl`, `2xl`, `3xl`, `wide`). The component also consumes the global `--aurora-spacing-*` tokens for gutters and margins.

## Accessibility

The component does not impose a landmark or ARIA role. Use native elements such as `main`, `section`, and `article` in its default slot according to the page structure.
