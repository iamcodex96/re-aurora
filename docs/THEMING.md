# Tokens, themes and utilities

## One source for shared scales

Edit `src/foundations/tokens/tokens.json`, then run `npm run tokens:generate`. Do not hand-edit `_config.scss`, `tokens.generated.mjs + tokens.generated.d.mts`. CI runs `npm run check:tokens` to verify generated files are current.

Runtime token constants are available from the package root. Import token types from the dedicated `@re-code/aurora/tokens` subpath, which exposes both the constants and their TypeScript token types. Both entrypoints include `SIZES`, semantic `SPACING`, numeric `SPACING_SCALE`, `BREAKPOINTS`, `WIDTHS`, `RADII`, `MOTION_DURATIONS`, `FONT_FAMILIES`, `FONT_SIZES`, `FONT_WEIGHTS`, `LINE_HEIGHTS` and `LETTER_SPACINGS`. `SPACING.medium` is `1rem` (16px at the default root font size); component APIs continue to use semantic presets such as `PADDING.medium`, while utility classes use the separate numeric `SPACING_SCALE`. Durations are numeric milliseconds for JavaScript APIs.

## Centralized typography

Typography is defined once in `src/foundations/tokens/tokens.json`. The generated Sass `$typography` map groups font families, sizes, weights, line heights and letter spacing; the existing `$font-sizes`, `$font-weights` and `$line-heights` maps remain available as compatibility aliases for existing Sass consumers. Runtime properties such as `--aurora-font-size-md`, `--aurora-font-family-body`, `--aurora-font-family-description`, `--aurora-font-family-small`, `--aurora-font-family-heading` and `--aurora-letter-spacing-tight` are emitted from the same source. Lato is the default body, description and small-text family; Montserrat is reserved for titles and headings. The matching utility roles are `font-body`, `font-description`, `font-small` and `font-heading`. Font stacks are declared by Aurora, but font files are not bundled: applications should self-host these fonts or load them from their approved font provider.

The opt-in typography utilities include `text-*`, `font-*`, `leading-*` and `tracking-*` classes. For example, `font-description text-sm leading-relaxed tracking-normal`, `font-small text-xs`, or `font-heading text-2xl leading-tight`. Import `@re-code/aurora/utilities.css` to use them; they are intentionally separate from the default component stylesheet.

## CSS runtime overrides

Import `@re-code/aurora/styles.css` once in the application. This public stylesheet is compiled from `src/styles/global.scss` into `dist/styles.css`; it contains the default semantic tokens plus reduced-motion and forced-colors overrides. Then override semantic properties at the project or theme boundary:

```css
:root {
  --aurora-color-primary: #6750a4;
  --aurora-color-surface: #fff;
  --aurora-spacing-medium: 20px;
  --aurora-radius-md: 14px;
}
```

CSS custom properties inherit across Shadow DOM boundaries. Ordinary page selectors do not reach into a component's shadow tree; use documented CSS parts or component tokens for deliberate internal customization.

## Optional themes

Import an optional theme stylesheet only when needed:

```ts
import '@re-code/aurora/styles.css';
import '@re-code/aurora/themes/glass.css';
```

Then scope it:

```html
<div data-aurora-theme="glass">...</div>
```

The default stylesheet is neutral. Glass and minimal can opt into their dark color-scheme variant by adding `data-aurora-color-scheme="dark"` to the same theme boundary. Glass has a reduced-transparency fallback; minimal removes decorative elevation and reduces corner radii.

The attribute values are `default`, `dark`, `glass` and `minimal`. **`data-aurora-theme="default"` forces the light theme**: without the attribute, the default theme follows `prefers-color-scheme` (the automatic dark rule matches only `:root:not([data-aurora-theme])`), and with `default` on the root it stays light. On a non-root element `default` cannot reset tokens inherited from a dark ancestor, so wrap with a theme that sets them (or write no attribute).

## Theme service and switcher

There is no theme provider element: writing one attribute needs no component (`data-aurora-theme` on any element, as above). What is worth sharing are the mapping and persistence rules, which are easy to get subtly wrong. `@re-code/aurora/theme` (also exported from the package root) is a small, framework-neutral module with no element, no module state and no access to `document` at import time, so it is safe to import on a server:

```ts
import { applyTheme, readTheme, restoreTheme, THEME, COLOR_SCHEME } from '@re-code/aurora/theme';

applyTheme({ theme: THEME.glass, colorScheme: COLOR_SCHEME.dark }); // on <html>
applyTheme({ theme: 'system' }); // remove the attributes: follow the system
applyTheme({ theme: THEME.dark }, { target: panel }); // a subtree only
readTheme(); // { theme: 'system', colorScheme: null }
```

| State              | Attributes written on the target                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `system`           | None: `data-aurora-theme` and `data-aurora-color-scheme` are removed.                                                                                                    |
| `default`          | `data-aurora-theme="default"` on the root (forces light). On another element the attributes are removed, with one warning per document (`aurora-theme:default-subtree`). |
| `dark`             | `data-aurora-theme="dark"`, no color scheme.                                                                                                                             |
| `glass`, `minimal` | The theme, plus `data-aurora-color-scheme="dark"` only when `colorScheme` is `dark`.                                                                                     |
| Anything else      | Nothing changes, one warning (`aurora-theme:unknown`), and the current state is returned.                                                                                |

`applyTheme` returns the state as `readTheme(target)` reads it back. **The module loads no CSS**: `glass` and `minimal` still need `@re-code/aurora/themes/glass.css` and `.../minimal.css`.

**Persistence is optional.** With `storageKey`, `applyTheme` stores the resulting state as JSON in `localStorage` (a blocked or full storage is ignored silently), and `restoreTheme({ storageKey, target?, fallback? })` reads it back, validates it, applies it, and otherwise applies `fallback` (default `system`). `restoreTheme` never writes. There is no cross-tab sync.

To avoid a flash of the wrong theme, restore it before first paint with a **render-blocking** module script in the `<head>`:

```html
<script type="module" blocking="render">
  import { restoreTheme } from '@re-code/aurora/theme';
  restoreTheme({ storageKey: 'aurora-theme' });
</script>
```

A plain `<script type="module">` is deferred and **loses the race**: in Chromium the first animation frame ran before it in every measured load, so the page painted once with no theme. `blocking="render"` held the first frame back and the stored theme was in place (the Playwright theme spec asserts this). Browsers without support for the `blocking` attribute can still flash; the fallback is a small classic inline script that reads your own stored value and writes `data-aurora-theme`. Phase 6 measures Firefox and WebKit.

A switcher is a segmented control plus a few lines of script (`Forms/Segmented Control` › `Usage` › theme switcher):

```ts
control.addEventListener('change', () =>
  applyTheme({ theme: control.value }, { storageKey: 'aurora-theme' }),
);
```

If the docs app (or any app) is dark-only, none of this is needed: write `<html data-aurora-theme="dark">` statically, or call `applyTheme({ theme: 'dark' })` once, and ship no switcher.

## Sass configuration and utility generation

The `pkg:` importer is part of Dart Sass. Enable it with `sass --pkg-importer=node` on the CLI or `new sass.NodePackageImporter()` when using the JavaScript API.

```scss
@use 'pkg:@re-code/aurora/scss' as aurora with (
  $spacing: (
    small: 0.375rem,
    medium: 1.25rem,
    large: 1.75rem,
  )
);

@include aurora.emit-runtime-properties();

@include aurora.generate-spacing-utilities();
@include aurora.generate-flex-utilities();
```

Or generate all available utilities:

```scss
@include aurora.generate-all-utilities();
```

A Sass map override changes the CSS generated by that compilation. Semantic classes such as `.p-m` remain available for compatibility, while the Bootstrap-style numeric utilities are `.p-0` through `.p-10`, `.m-*`, `.px-*`, `.pl-*`, `.ps-*` and `.gap-*`. `WIDTHS` supplies `.w-*`, `.h-*`, `.min-w-*`, `.max-w-*` and percentage helpers such as `.w-50`. Sass overrides do not mutate JavaScript constants in a running application. For runtime changes, override CSS custom properties. For imperative motion configuration, pass explicit values or derive them from the active project configuration.

Default responsive breakpoints follow Bootstrap 5: `xs` = 0, `sm` = 576px, `md` = 768px, `lg` = 992px, `xl` = 1200px and `xxl` = 1400px. The `xs` range is the unprefixed base; wider variants use an infix between the property and value (`p-md-6`, `d-lg-flex`, `col-xl-4`). These are mobile-first minimum-width rules.

The numeric spacing scale keeps Bootstrap's default values for steps 0–5 and adds Aurora extensions for 6–10:

| Step |                      Default value |
| ---: | ---------------------------------: |
|    0 |                                  0 |
|    1 |                            0.25rem |
|    2 |                             0.5rem |
|    3 |                               1rem |
|    4 |                             1.5rem |
|    5 |                               3rem |
| 6–10 | 3.5rem, 4rem, 4.5rem, 5rem, 5.5rem |

`pl-*` and `pr-*` are retained as physical-direction compatibility aliases; prefer `ps-*` and `pe-*` for logical start/end behavior in RTL layouts. The Sass mixins can generate display/flex, sizing, typography, color, positioning, border/radius, shadow, gutter and 12-column grid variants at each configured breakpoint. The utility stylesheet is opt-in and can be imported once with `@re-code/aurora/utilities.css`.

The Bootstrap 5 breakpoint map is available as `BREAKPOINTS` from `@re-code/aurora/tokens`, and its Sass mixins can be imported independently:

```scss
@use 'pkg:@re-code/aurora/scss/responsive' as responsive;

.card-grid {
  grid-template-columns: 1fr;

  @include responsive.media-breakpoint-up(md) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @include responsive.media-breakpoint-up(lg) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
```

The same mixins are forwarded by the main `@re-code/aurora/scss` entrypoint. Use `media-breakpoint-down`, `media-breakpoint-between` and `media-breakpoint-only` when a rule should apply only below, between, or inside specific breakpoint ranges.

Available utility families: spacing, sizing, typography, display/flex, grid, positioning, colors and borders. They are opt-in; the default component stylesheet does not inject the utility catalogue into every consuming app. `dist/utilities.css` contains base utilities and their responsive variants; importing it is optional.
