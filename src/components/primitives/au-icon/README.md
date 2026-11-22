# au-icon

`au-icon` renders an inline SVG from the official Lucide icon catalogue. Consumers pass a stable kebab-case icon name through the `ICONS` constants; Aurora loads only the requested icon's async module and caches its definition for other instances.

## Usage

```ts
import '@re-code/aurora/primitives/au-icon';
import { ICONS } from '@re-code/aurora/icons';
import { COLORS } from '@re-code/aurora';
```

```html
<au-icon icon="house" decorative></au-icon>
```

In Vue or another framework with property binding:

```html
<au-icon :icon="ICONS.outline.home" :color="COLORS.accent" />
<au-icon :icon="ICONS.outline.search" decorative />
```

`ICONS.outline` is generated from the names exposed by the pinned `@lucide/icons` dynamic import map. Values are Lucide's original kebab-case slugs, not Aurora-specific file paths. The icon data itself is loaded through Lucide's per-icon dynamic import functions; Aurora does not generate or commit thousands of icon TypeScript modules.

## Compatibility

The previous `name` property remains available as a deprecated alias. Namespaced identifiers such as `outline:search` are normalized to the official Lucide slug:

```html
<au-icon name="outline:search" decorative></au-icon>
```

Prefer the `icon` property for new code:

```html
<au-icon icon="search" decorative></au-icon>
```

## Color and appearance

Lucide icons use `currentColor` by default, so they inherit the surrounding text color. You can pass a CSS value or one of Aurora's shared color constants:

```html
<au-icon :icon="ICONS.outline.home" :color="COLORS.accent" />
```

The optional `fill` property forwards an SVG fill value for icons whose geometry supports it. Lucide does not maintain a separate filled icon catalogue; filling arbitrary outline geometry may produce unexpected visual results.

## Register custom icons

Applications can still provide their own SVG data through the `custom:` namespace:

```ts
import { registerIcons, type IconRegistration } from '@re-code/aurora/icons';

const companyMark = {
  name: 'custom:company-mark',
  data: {
    size: 24,
    node: [['path', { d: 'M4 4h16v16H4z' }]],
  },
} satisfies IconRegistration;

registerIcons(companyMark);
```

The registry validates identifiers, SVG node types, dimensions, and primitive attributes. It supports nested SVG groups, with limits on depth and node count to bound work on consumer-provided data.

## Accessibility

A meaningful standalone icon needs an accessible name. Aurora exposes `role="img"` and `aria-label` on the `<au-icon>` host; the internal SVG stays hidden from the accessibility tree:

```html
<au-icon icon="info" aria-label="Information"></au-icon>
```

Icons inside interactive controls should normally remain decorative. Put the accessible name on the control instead.

## API

| Property       | Default        | Description                                                                                       |
| -------------- | -------------- | ------------------------------------------------------------------------------------------------- |
| `icon`         | —              | Preferred Lucide kebab-case identifier from `ICONS.outline` or a registered `custom:` identifier. |
| `name`         | —              | Deprecated alias for `icon`; previous `outline:` names remain accepted.                           |
| `size`         | `medium`       | `small`, `medium`, or `large`.                                                                    |
| `color`        | `currentColor` | Optional CSS color value.                                                                         |
| `fill`         | `none`         | Optional SVG fill override; only suitable for some Lucide icons.                                  |
| `stroke-width` | `2`            | Positive SVG stroke width.                                                                        |
| `aria-label`   | —              | Accessible name for a meaningful standalone icon.                                                 |
| `decorative`   | inferred       | Defaults to decorative unless an accessible name is supplied.                                     |

Unknown names and failed lazy imports keep the default slot available as a fallback. Icon color inherits `currentColor`; customize dimensions with `--aurora-icon-size*` and the default color with `--aurora-icon-color`.
