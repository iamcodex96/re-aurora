# Icons

Aurora uses [Lucide](https://lucide.dev/) as its initial outline icon source. Aurora owns the Web Component renderer, identifier API, registration lifecycle, sizing, theming, and accessibility contract. Lucide supplies individual SVG icon data only; no framework-specific renderer is used.

## Tree-shakeable imports

Install Aurora normally; `@lucide/icons` is a runtime dependency that supplies tree-shakeable SVG icon data. Import the icon identifiers/registry separately from each icon definition:

```ts
import '@re-code/aurora/primitives/au-icon';
import { ICONS, ICON_SIZES, registerIcons } from '@re-code/aurora/icons';
import { search } from '@re-code/aurora/icons/lucide/search';
import { plus } from '@re-code/aurora/icons/lucide/plus';

registerIcons(search, plus);
```

Then render the registered icon:

```html
<au-icon name="outline:search" size="medium" decorative></au-icon>
```

Prefer the public constants in typed framework bindings:

```ts
import { ICONS, ICON_SIZES } from '@re-code/aurora/icons';

const iconElement = document.querySelector('au-icon');
iconElement?.setAttribute('name', ICONS.outline.search);
iconElement?.setAttribute('size', ICON_SIZES.medium);
```

In Vue, the same constants can be bound directly:

```vue
<script setup lang="ts">
import { ICONS, ICON_SIZES } from '@re-code/aurora/icons';
</script>

<template>
  <au-icon :name="ICONS.outline.search" :size="ICON_SIZES.medium" decorative />
</template>
```

Each Lucide icon has its own package subpath. Importing one icon does not import the other SVG definitions. The `ICONS` object contains only stable string identifiers and no SVG payload. `ICON_SIZES` and its `IconSize` type are exported from the same entrypoint so size options can be used without duplicating string literals.

## Current outline set

| Identifier | Lucide source |
|---|---|
| `ICONS.outline.search` | Search |
| `ICONS.outline.plus` | Plus |
| `ICONS.outline.close` | X |
| `ICONS.outline.check` | Check |
| `ICONS.outline.menu` | Menu |
| `ICONS.outline.settings` | Settings |
| `ICONS.outline.trash` | Trash2 |
| `ICONS.outline.edit` | Pencil |
| `ICONS.outline.arrowLeft` | ArrowLeft |
| `ICONS.outline.arrowRight` | ArrowRight |
| `ICONS.outline.info` | Info |
| `ICONS.outline.warning` | TriangleAlert |

## Registry

`registerIcons(...definitions)` is explicit and idempotent; it can be called before or after an icon component connects. The registry validates namespaced identifiers, SVG node types, dimensions, and primitive attribute values. It supports both flat `[tag, attributes]` nodes and recursively nested `[tag, attributes, children]` groups, validating every descendant before registration. To bound work on consumer-provided icon data, a definition is limited to 32 nested levels and 512 SVG nodes. It is shared through a namespaced `Symbol.for` key so independently bundled package entrypoints use the same registry in one JavaScript realm. `unregisterIcons(...names)` supports teardown and tests. Applications can provide their own SVG data using the `custom:` namespace and the exported `IconRegistration` type.

Do not register the full Lucide catalogue by default. Import only the icon modules used by the consuming application.

## Accessibility

- Decorative icons receive `aria-hidden="true"` on the `<au-icon>` host. The internal SVG is always hidden from the accessibility tree.
- A meaningful standalone icon must provide `aria-label`; the host then exposes `role="img"` and that accessible name unless `decorative` is explicitly true. Setting `decorative="false"` without an accessible name does not expose an unnamed image.
- Icons inside buttons/links should normally remain decorative. Hiding the host prevents it from contributing an unintended name or role; put the accessible name on the interactive control.
- Unknown icon identifiers render the default slot, allowing a consumer-provided fallback.

## Theming

The SVG inherits `currentColor`. The host supports:

- `--aurora-icon-color`
- `--aurora-icon-size`
- `--aurora-icon-size-small`
- `--aurora-icon-size-medium`
- `--aurora-icon-size-large`

`stroke-width` defaults to `2` and must be positive.

## License

Lucide is ISC-licensed. The `@lucide/icons` package is pinned in Aurora's runtime dependencies; retain its license notice when redistributing the package. See https://lucide.dev/license.


### Icon data compatibility

Aurora uses the registration key (`IconRegistration.name`) as the stable public identity. The icon-set payload's own `name` metadata is optional because some compatible icon data packages omit it. SVG node attributes may contain `undefined` optional values; the registry accepts these and the renderer omits them from the rendered SVG.
