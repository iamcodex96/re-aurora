# Icons

Aurora uses the official `@lucide/icons` data package and its dynamic import map. The public API is intentionally small: one `ICONS.outline` names-only constant map, one `au-icon` component, `registerLucideIcons()` for the Lucide icons an application imports, and the explicit `registerIcons()` extension point for custom SVG definitions.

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

`au-icon` resolves a name in this order (spec `docs/specs/phase5-step8-foundations.md`, section 8, IC-D1):

1. **The registry.** An icon you registered with `registerLucideIcons()` or `registerIcons()` always wins, including over an import in flight.
2. **Aurora's core icons.** The fourteen icons that Aurora's own components render (`x`, `check`, `plus`, `minus`, `info`, `circle-check`, `triangle-alert`, `octagon-alert`, `copy`, `copy-check`, `circle-x`, `user-round`, `trending-up`, `trending-down`). Each is its own lazy chunk, so `au-dialog`, `au-alert`, `au-toast`, `au-chip`, `au-code-block`, `au-number-input`, `au-menu-item`, `au-avatar` and `au-stat` show their icons with no setup.
3. **The autoload hook**, only if the application opted in with `enableIconAutoload()` (below).
4. **Otherwise** the default slot is shown, and one warning per document and name is logged: `au-icon:unregistered`, naming the icon. A `custom:` name that is not registered yet logs nothing, because it can be registered later.

There is no global list of icon names in the component. Aurora does not generate, commit or publish a TypeScript source file per icon.

### Pay for the icons you import

Register the Lucide icons the application uses, from the typed root entry of `@lucide/icons`. A bundler keeps only the icons that are imported:

```ts
import '@re-code/aurora/primitives/au-icon';
import { registerLucideIcons } from '@re-code/aurora/icons';
import { Play, Pause, Check } from '@lucide/icons';

registerLucideIcons(Play, Pause, Check);
```

```html
<au-icon icon="play" decorative></au-icon>
```

`registerLucideIcons(...icons)` registers each icon under its own `name`. Data without a string `name`, or with invalid nodes, throws `TypeError` and registers nothing. Add `@lucide/icons` (the same major as Aurora's) to your own dependencies, because strict package managers do not let you import a transitive dependency. Use the typed root entry (`import { Play } from '@lucide/icons'`); the per-icon subpath `@lucide/icons/icons/<slug>` has no types, so it is not documented for application code.

### Opt in to loading by name

If icon names come from data (a CMS, a database), opt in once at startup:

```ts
import { enableIconAutoload } from '@re-code/aurora/icons/autoload';

enableIconAutoload();
```

`enableIconAutoload()` installs Lucide's dynamic import map into one hook, stored on a global symbol (`Symbol.for('@re-code/aurora/icon-autoload@1')`) that every Aurora copy shares. It is idempotent and has no side effect when imported. It has a real cost, so it is never on by default (see "Cost (measured)" below). Storybook's preview calls it, because stories render icons by name.

### Cost (measured)

`npm run check:package` builds throwaway Vite consumers of the packed package and enforces the budgets of `AC-8.IC1` and `AC-8.IC2` (`scripts/check-consumer-builds.mjs`, `scripts/lib/consumer-build.mjs`). Sizes are gzip level 9 of minified output (Vite 8, `@lucide/icons` 1.65.0), measured on 2026-11-28.

| Consumer                                                                             | JS files emitted | Entry chunk and its static imports (gzip) |
| ------------------------------------------------------------------------------------ | ---------------- | ----------------------------------------- |
| `au-icon` plus ten icons from `registerLucideIcons` (the budget: 20 files, 20,000 B) | 16               | 13,037 B                                  |
| The same, before this change (names object and import map always bundled)            | 2,000            | 49,097 B                                  |
| Only `registerLucideIcons` from `./icons`                                            | 1                | 1,384 B                                   |
| Only `ICONS` from `./icons`                                                          | 1                | 17,954 B (the `ICONS` object alone)       |
| Only `enableIconAutoload()` from `./icons/autoload`                                  | 1,999            | 33,144 B (the import map)                 |

The all-components consumer of `AC-8.FX7` (every component subpath plus the shared modules) went from 2,001 files and 585,791 B gzip in all to 15 files and 104,550 B gzip. The 16 files of the first row (14 before `au-stat` added `trending-up` and `trending-down`) are the entry chunk, `au-icon`'s loader and the fourteen core icon chunks, each 0.1 to 0.4 KB; a page downloads a core icon only when a component renders it. A consumer of `au-alert` alone emits the same fourteen chunks and no sentinel (`zodiac-virgo`, `a-arrow-down`: quoted keys of the names object and of the import map).

### Using `ICONS`

`ICONS` stays public and unchanged, but it is a 2,275-entry object that costs bytes in whatever bundle imports it. For a static name, write the string literal and type it with `BuiltInIconName`, which costs nothing at runtime:

```ts
import type { BuiltInIconName } from '@re-code/aurora/icons';

const SEARCH_ICON = 'search' satisfies BuiltInIconName;
```

The package exposes the `./icons` entrypoint, the opt-in `./icons/autoload` entrypoint and the data-only `./icons/mdi` migration aid (see "Migrating from `mdi-*` names"). It does not publish individual icon paths or a parallel Tabler catalogue. The `@lucide/icons` runtime dependency provides the official name map and the async icon modules; no `@tabler/icons` dependency is used.

### Migrating from automatic loading (breaking)

Before this change, `au-icon` loaded **any** built-in Lucide name on demand, with no setup. Now only the fourteen core icons load on their own. The package is unpublished, so no released consumer breaks. To keep the old behavior in an application, add one line at startup:

```ts
import { enableIconAutoload } from '@re-code/aurora/icons/autoload';

enableIconAutoload();
```

To pay only for the icons you use, prefer `registerLucideIcons(Play, ...)`. If an icon shows its fallback slot and the console reports `au-icon:unregistered`, register it or opt in. `registerIcons()` now accepts any lowercase kebab-case slug (before, only a name in `ICONS`); `isValidIconIdentifier()` is unchanged and still checks the `ICONS` list.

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
