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

## Curated outline set

Aurora exposes 63 commonly useful identifiers across navigation, actions, identity, communication, status, files, and general application UI. The set is intentionally curated rather than a re-export of the full Lucide catalogue.

| Identifier | Stable name | Lucide source |
|---|---|---|
| `ICONS.outline.search` | `search` | `Search` |
| `ICONS.outline.plus` | `plus` | `Plus` |
| `ICONS.outline.minus` | `minus` | `Minus` |
| `ICONS.outline.close` | `close` | `X` |
| `ICONS.outline.check` | `check` | `Check` |
| `ICONS.outline.menu` | `menu` | `Menu` |
| `ICONS.outline.settings` | `settings` | `Settings` |
| `ICONS.outline.trash` | `trash` | `Trash2` |
| `ICONS.outline.edit` | `edit` | `Pencil` |
| `ICONS.outline.arrowLeft` | `arrow-left` | `ArrowLeft` |
| `ICONS.outline.arrowRight` | `arrow-right` | `ArrowRight` |
| `ICONS.outline.arrowUp` | `arrow-up` | `ArrowUp` |
| `ICONS.outline.arrowDown` | `arrow-down` | `ArrowDown` |
| `ICONS.outline.arrowUpRight` | `arrow-up-right` | `ArrowUpRight` |
| `ICONS.outline.chevronLeft` | `chevron-left` | `ChevronLeft` |
| `ICONS.outline.chevronRight` | `chevron-right` | `ChevronRight` |
| `ICONS.outline.chevronUp` | `chevron-up` | `ChevronUp` |
| `ICONS.outline.chevronDown` | `chevron-down` | `ChevronDown` |
| `ICONS.outline.info` | `info` | `Info` |
| `ICONS.outline.warning` | `warning` | `TriangleAlert` |
| `ICONS.outline.circleAlert` | `circle-alert` | `CircleAlert` |
| `ICONS.outline.circleCheck` | `circle-check` | `CircleCheck` |
| `ICONS.outline.circleX` | `circle-x` | `CircleX` |
| `ICONS.outline.circleQuestionMark` | `circle-question-mark` | `CircleQuestionMark` |
| `ICONS.outline.user` | `user` | `User` |
| `ICONS.outline.userRound` | `user-round` | `UserRound` |
| `ICONS.outline.users` | `users` | `Users` |
| `ICONS.outline.mail` | `mail` | `Mail` |
| `ICONS.outline.phone` | `phone` | `Phone` |
| `ICONS.outline.calendar` | `calendar` | `Calendar` |
| `ICONS.outline.calendarDays` | `calendar-days` | `CalendarDays` |
| `ICONS.outline.clock` | `clock` | `Clock` |
| `ICONS.outline.home` | `home` | `House` |
| `ICONS.outline.mapPin` | `map-pin` | `MapPin` |
| `ICONS.outline.globe` | `globe` | `Globe` |
| `ICONS.outline.eye` | `eye` | `Eye` |
| `ICONS.outline.eyeOff` | `eye-off` | `EyeOff` |
| `ICONS.outline.lock` | `lock` | `Lock` |
| `ICONS.outline.lockOpen` | `lock-open` | `LockOpen` |
| `ICONS.outline.filter` | `filter` | `Funnel` |
| `ICONS.outline.copy` | `copy` | `Copy` |
| `ICONS.outline.download` | `download` | `Download` |
| `ICONS.outline.upload` | `upload` | `Upload` |
| `ICONS.outline.externalLink` | `external-link` | `ExternalLink` |
| `ICONS.outline.ellipsis` | `ellipsis` | `Ellipsis` |
| `ICONS.outline.ellipsisVertical` | `ellipsis-vertical` | `EllipsisVertical` |
| `ICONS.outline.refreshCw` | `refresh-cw` | `RefreshCw` |
| `ICONS.outline.heart` | `heart` | `Heart` |
| `ICONS.outline.star` | `star` | `Star` |
| `ICONS.outline.bell` | `bell` | `Bell` |
| `ICONS.outline.shieldCheck` | `shield-check` | `ShieldCheck` |
| `ICONS.outline.fileText` | `file-text` | `FileText` |
| `ICONS.outline.send` | `send` | `Send` |
| `ICONS.outline.logOut` | `log-out` | `LogOut` |
| `ICONS.outline.bookmark` | `bookmark` | `Bookmark` |
| `ICONS.outline.zap` | `zap` | `Zap` |
| `ICONS.outline.activity` | `activity` | `Activity` |
| `ICONS.outline.sun` | `sun` | `Sun` |
| `ICONS.outline.moon` | `moon` | `Moon` |
| `ICONS.outline.loaderCircle` | `loader-circle` | `LoaderCircle` |
| `ICONS.outline.creditCard` | `credit-card` | `CreditCard` |
| `ICONS.outline.package` | `package` | `Package` |
| `ICONS.outline.chartNoAxesCombined` | `chart-no-axes-combined` | `ChartNoAxesCombined` |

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
