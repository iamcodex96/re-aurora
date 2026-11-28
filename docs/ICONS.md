# Icons

Aurora uses the official `@lucide/icons` data package and its dynamic import map. The public API is intentionally small: one `ICONS.outline` names-only constant map, one `au-icon` component, and the explicit `registerIcons()` extension point for custom SVG definitions.

## Install and use

```ts
import '@re-code/aurora/primitives/au-icon';
import { ICONS } from '@re-code/aurora/icons';
import { COLORS } from '@re-code/aurora';
```

```html
<au-icon :icon="ICONS.outline.home" :color="COLORS.accent" />
<au-icon :icon="ICONS.outline.search" decorative />
```

The `ICONS.outline` map contains official Lucide kebab-case slugs, exposed as TypeScript-friendly camelCase keys. Values are the original slug strings. `ICONS.outline.home` resolves to `house`; `close` and `warning` are also retained as Aurora compatibility aliases.

## Loading and bundle size

Aurora does not generate, commit, or publish a TypeScript source file per icon. The names map is generated from `lucideDynamicIconImports` and contains only string constants. `au-icon` imports its adapter lazily; that adapter uses the official Lucide dynamic import map to fetch the requested icon's independent module. Promise caching prevents duplicate work when several elements request the same icon.

For icons known statically at application build time, Lucide recommends individual named imports for the smallest tree-shaken result. Aurora's dynamic adapter is intended for its Web Component API, where the icon can be supplied through a property or CMS data at runtime. See the [Lucide package guide](https://lucide.dev/guide/packages/icons).

The package exposes the `./icons` entrypoint, and the data-only `./icons/mdi` migration aid (see "Migrating from `mdi-*` names"). It does not publish individual icon paths or a parallel Tabler catalogue. The `@lucide/icons` runtime dependency provides the official name map and async icon modules; no `@tabler/icons` dependency is used.

## Icon styling

Lucide icons use `currentColor` by default. Use a CSS value or Aurora's shared `COLORS` constants:

```html
<au-icon :icon="ICONS.outline.home" :color="COLORS.accent" />
```

Lucide does not maintain a separate filled icon collection. The optional `fill` property forwards an SVG fill override for icons whose geometry supports it, but Aurora does not promise a filled variant for every icon. See the [Lucide filled-icon guidance](https://lucide.dev/guide/lucide/advanced/filled-icons).

## Compatibility

The `name` property is deprecated but remains available. Previous identifiers using the `outline:` prefix are normalized to Lucide's official slug:

```html
<au-icon name="outline:search" decorative></au-icon>
```

New code should use `icon` and a value from `ICONS.outline`.

## Custom icon registration

Consumers can provide application-specific SVG data through the `custom:` namespace:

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

The registry validates identifiers, SVG node names, dimensions, primitive attributes, nested depth and total node count. Explicit registrations take precedence over an in-flight built-in import.

## Migrating from `mdi-*` names

`@re-code/aurora/icons/mdi` maps the 70 `mdi-*` icon names that the `re;Flux` docs app uses to Lucide names (spec `docs/specs/phase5-step8-foundations.md`, section 7). It is a separate subpath: importing `./icons` never loads it, and it never loads the `ICONS` names object (its only import is a type).

```ts
import { MDI_TO_LUCIDE, mdiToLucide } from '@re-code/aurora/icons/mdi';

mdiToLucide('mdi-content-copy'); // 'copy'
mdiToLucide(' play '); // 'play' (trimmed; the `mdi-` prefix is optional)
mdiToLucide('mdi-unknown'); // undefined
MDI_TO_LUCIDE['restart']; // 'rotate-ccw' (a frozen record keyed without the prefix)
```

`mdiToLucide(name)` trims the value, removes one leading `mdi-` and returns the Lucide name, or `undefined` for an unknown name or a value that is not a string. Every target is a canonical Lucide module (it has its own file in `@lucide/icons`, and is not one of Lucide's deprecated aliases), so no alias is added to `ICONS`. Two notes on fidelity: `mdi-circle` is a filled shape, so use `fill="currentColor"` on `circle`; the `*-outline` and `*-variant` names map to their base shape.

Lucide ships no brand icons, so `github` maps to `custom:github`, which the application registers with its own path data (the brand's usage terms are the application's):

```ts
import { registerIcons } from '@re-code/aurora/icons';

registerIcons({
  name: 'custom:github',
  data: { size: 24, node: [['path', { d: '<your GitHub mark path>' }]] },
});
```

## Accessibility

Icons are decorative by default unless an `aria-label` is provided. Meaningful standalone icons need an accessible name; icons inside buttons should normally remain decorative while the button owns the accessible label.
