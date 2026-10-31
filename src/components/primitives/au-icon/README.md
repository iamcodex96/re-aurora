# au-icon

`au-icon` renders a registered SVG icon inside Shadow DOM. Aurora ships a small, opt-in Lucide outline set. Icon data is imported individually and registered explicitly, so applications do not pull in icons they never use.

## Install and register icons

```ts
import '@re-code/aurora/primitives/au-icon';
import { ICONS, registerIcons } from '@re-code/aurora/icons';
import { search } from '@re-code/aurora/icons/lucide/search';

registerIcons(search);
```

Register only icons the application uses. Registration is idempotent and shared across independently bundled Aurora entrypoints in the same JavaScript realm.

## Usage

```html
<au-icon name="outline:search" size="medium" decorative></au-icon>
```

TypeScript consumers should prefer `ICONS.outline.search` over string literals:

```ts
import { ICONS, ICON_SIZES } from '@re-code/aurora/icons';

const iconElement = document.querySelector('au-icon');
iconElement?.setAttribute('name', ICONS.outline.search);
iconElement?.setAttribute('size', ICON_SIZES.medium);
```

A meaningful standalone icon needs an accessible name. Aurora exposes `role="img"` and `aria-label` on the `<au-icon>` host, while the internal SVG stays hidden from the accessibility tree:

```html
<au-icon name="outline:info" aria-label="Information"></au-icon>
```

Icons inside interactive controls should normally remain decorative; `aria-hidden="true"` is applied to the `<au-icon>` host so it cannot pollute the control's accessible name. Put the accessible name on the control instead.

## API

| Property | Default | Description |
|---|---|---|
| `name` | — | Registered icon identifier, preferably from `ICONS`. |
| `size` | `medium` | `small`, `medium`, or `large`. |
| `stroke-width` | `2` | Positive SVG stroke width. |
| `aria-label` | — | Accessible name for a meaningful icon. |
| `decorative` | inferred | Defaults to decorative unless an accessible name is supplied. |

Unknown names render the component's default slot, allowing a caller-provided SVG fallback. Icon data may contain nested SVG groups; Aurora validates and renders their child nodes recursively. The icon color inherits `currentColor`; customize dimensions with `--aurora-icon-size*` and color with `--aurora-icon-color`.
