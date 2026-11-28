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

## Alias tokens, elevation and code tokens

Some tokens are **aliases** of another token. `styles.css` declares them once, in a `:where(:root, [data-aurora-theme])` rule, so every theme root re-resolves them against its own values. A `var()` in a custom property is resolved where it is declared, so an alias declared only on `:root` would give a dark subtree (`applyTheme({ theme: 'dark' }, { target })`) the **light** value. Declaring the alias at each theme root fixes that. `:where()` adds no specificity, so a theme or a consumer override always wins. In forced colors the same selector sets `--aurora-focus-ring-color: Highlight !important`, so the alias rule cannot override the system color.

| Alias                                                                                                                | Resolves to                                                                                          |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `--aurora-focus-ring-color`                                                                                          | `--aurora-color-focus`                                                                               |
| `--aurora-elevation-raised`, `--aurora-elevation-floating`, `--aurora-elevation-overlay`                             | `--aurora-shadow-sm`, `--aurora-shadow-md`, `--aurora-shadow-lg`                                     |
| `--aurora-color-code-surface`, `--aurora-color-code-text`, `--aurora-color-code-border`, `--aurora-color-code-muted` | `--aurora-color-canvas`, `--aurora-color-text`, `--aurora-color-border`, `--aurora-color-text-muted` |
| `--aurora-font-family-code`, `--aurora-font-size-code`                                                               | `--aurora-font-family-mono`, `--aurora-font-size-sm`                                                 |

`--aurora-focus-ring-width` and `--aurora-focus-ring-offset` (both `2px`) are plain values from `tokens.json` (`focusRing`). Their source is the token generators, not a theme file.

**Elevation.** Components read the elevation token between their own property and the shadow token, for example `var(--aurora-dialog-shadow, var(--aurora-elevation-overlay, var(--aurora-shadow-lg, ...)))`. `au-card` (elevated variant) uses `raised`; `au-toast` and the open `au-navbar` panel use `floating`; `au-popover`, `au-menu`, the `au-combobox` popup and `au-dialog` use `overlay`. Set `--aurora-elevation-overlay: 0 0 0 1px currentColor` on any ancestor to change every overlay under it, or keep using a component property such as `--aurora-dialog-shadow` for one component. The minimal theme sets the shadow tokens to `none`, so all three elevations are `none` there.

**Code surface.** `au-code-block` falls back to the code tokens before its older fallbacks, so one declaration, for example `--aurora-color-code-surface: #0b1020` on a docs page, restyles every code block, and `--aurora-code-block-background` on a host still wins. A theme that overrides the aliases changes them for its subtree. Syntax colors are not global tokens.

**Glass dark focus.** In the glass theme with `data-aurora-color-scheme="dark"`, `--aurora-color-focus` is `#b6c7ff` (10.66:1 against the canvas); the earlier value was 2.78:1.

**Table cell rules.** `styles.css` also holds the cell rules of `au-table` (`src/styles/_table.scss`), because `::slotted()` cannot reach the cells of a light-DOM table. Every selector is wrapped in `:where()`, so it has zero specificity: any consumer rule wins, and the table is styled before the element upgrades. They add about 0.8 kB gzip, budgeted in `scripts/check-styles.mjs` (`AC-9.TBP1`). Inside a consumer's own shadow root, adopt `styles.css` there too. The properties are `--aurora-table-*`, listed in the component README.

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

### What each theme looks like

Each theme has a character of its own, and the tokens that carry it are public (spec: `docs/specs/phase5-themes-identity.md`).

| Theme     | Character                                                                                                                         | Tokens                                                                                                                                                                                        |
| --------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | Neutral and flat.                                                                                                                 | No backdrop, no canvas effect, opaque overlays.                                                                                                                                               |
| `dark`    | Depth on a dark canvas: shadows that show, a top sheen on raised surfaces and a soft glow at the top of the canvas.               | `--aurora-shadow-*` (strong, with an inset sheen), `--aurora-effect-canvas` (one radial glow).                                                                                                |
| `glass`   | Translucent surfaces over a colorful canvas: three soft color blobs, a 24px blur with saturation, a bright edge on every surface. | `--aurora-effect-canvas`, `--aurora-effect-surface-backdrop`, `--aurora-effect-glass-backdrop`, `--aurora-effect-overlay-alpha` (`0.86` light, `0.84` dark), shadows with an inset highlight. |
| `minimal` | Ink on paper: square corners, an ink border, a canvas apart from the surface, no shadows and no blur.                             | `--aurora-radius-{sm,md,lg}: 0`, `--aurora-color-border` (at least 7:1 against the canvas), shadows `none`.                                                                                   |

**One backdrop token.** `au-dialog` (and its drawer placements), `au-popover`, `au-menu`, the `au-combobox` popup, `au-navbar`, `au-sidebar-nav` and `au-toast` set `backdrop-filter: var(--aurora-effect-surface-backdrop, none)`. `au-card` with `variant="glass"` reads `--aurora-card-glass-backdrop`, then `--aurora-effect-glass-backdrop`, then its own `--aurora-card-glass-blur` (`0.875rem`), so the explicit glass variant blurs in every theme. `au-tooltip` is excluded: it is a small inverse surface with nothing to show through.

**Overlay opacity (amends decision D15).** Overlays used to force their surface alpha to `1`. They now use `--aurora-effect-overlay-alpha`, which is `1` in every theme except glass, so overlays stay opaque there. In glass it is below `1` and the blur shows at the edges; contrast is verified against the worst color of the canvas effect (`tests/foundations/theme-identity.unit.ts`, AA for text, muted text, primary, status colors and the text on a primary fill, in the four themes and both schemes).

**Canvas effect.** Wherever `data-aurora-theme="glass"` or `"dark"` is applied, the element paints `--aurora-effect-canvas` over `--aurora-color-canvas` (fixed on the root); `minimal` paints its canvas color. A blur needs something behind it, so glass pages should keep that canvas or put their own colorful content behind glass surfaces.

**Reduced transparency and forced colors.** Under `prefers-reduced-transparency: reduce` glass uses solid surfaces, no backdrop and overlay alpha `1`; under `forced-colors: active` every theme drops the backdrop, the canvas effect and the overlay alpha.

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

### Selecting utilities, layers and purging

`dist/utilities.css` is 36,051 B gzip (the tokens, the base rules of every family and the breakpoint variants; about 80 % of it is variants). Three ways to pay for less, none of which renames a class:

1. **Prebuilt layers.** `@re-code/aurora/utilities/base.css` is the tokens plus the base (non-responsive) rules of every family (6,991 B gzip). `@re-code/aurora/utilities/responsive.css` is the breakpoint variants only (29,035 B gzip). `utilities.css` is `base.css` followed by `responsive.css`, so import both in that order, or just `utilities.css`. There are no per-family files, because concatenating them would put one family's responsive rules before another family's base rules.
2. **Select in Sass.** `generate-utilities($families: all, $breakpoints: <the token breakpoints>, $layer: null)` emits only what you ask for, in the order of the full file. `$families` is `all` or a list drawn from `spacing`, `sizing`, `typography`, `flex`, `grid`, `borders`, `colors` and `positioning` (an unknown name is an error that names it). `$breakpoints` is a map such as `(md: 768px)`; `()` emits base rules only. `generate-all-utilities()` is `generate-utilities()`.

   ```scss
   @use 'pkg:@re-code/aurora/scss/utilities' as utilities;

   @include utilities.emit-runtime-properties();
   @include utilities.generate-utilities(
     $families: (
       spacing,
       flex,
     ),
     $breakpoints: (
       md: 768px,
     ),
     $layer: aurora-utilities
   );
   ```

   `$layer` is opt-in: a name wraps the output in `@layer <name> { ... }`. Utilities in a layer lose to your unlayered CSS, so layering is never the default.

3. **Purge in your bundler.** Aurora ships no class scanner: framework templates bind classes dynamically, and content scanning belongs to the application (PurgeCSS or Lightning CSS with a safelist for the classes you build at run time, for example `^(p|m|gap)-`). The class names are stable on purpose: `tests/foundations/utility-classes.snapshot.txt` lists every class of `utilities.css`, a removed or renamed class fails `npm run check:styles`, and an added class needs a deliberate snapshot update (`node scripts/check-styles.mjs --update-utility-snapshot`). `scripts/check-utility-size.mjs` (also in `check:styles`) holds each of the three files to a gzip budget.
