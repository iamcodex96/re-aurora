# au-navbar

A site header: brand, links and actions. It owns a `<nav>` landmark, the responsive collapse to a menu button, the open and close rules of the collapsed panel, focus on layout changes and an optional sticky position. Its link items are [`au-nav-link`](../au-nav-link/README.md). Spec: `docs/specs/phase5-step5-navbar.md` (Part 0 and Part 2).

## Usage

```html
<header>
  <au-navbar label="Main" collapse="md">
    <a slot="brand" href="/">re;Flux</a>
    <au-nav-link slot="links" href="/docs" aria-current="page">Docs</au-nav-link>
    <au-nav-link slot="links" href="/playground">Playground</au-nav-link>
    <au-nav-link slot="links" href="https://github.com/…" target="_blank">GitHub</au-nav-link>
    <au-button slot="actions" variant="ghost" aria-label="Toggle theme">…</au-button>
  </au-navbar>
</header>
```

**`au-navbar` does not register `au-nav-link`. Consumers import both entrypoints:**

```ts
import '@re-code/aurora/navigation/au-navbar';
import '@re-code/aurora/navigation/au-nav-link';
```

Write `slot="brand"`, `slot="links"` and `slot="actions"` yourself, so the content lands correctly before the elements upgrade and under SSR. The navbar imposes no `banner`: wrap it in `<header>` when you want one.

## Properties

| Property / attribute       | Type                                             | Default | Description                                                                                                                                               |
| -------------------------- | ------------------------------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                    | `string`                                         | `Main`  | Not reflected. The accessible name of the `<nav>`. A blank value falls back to `Main`.                                                                    |
| `collapse`                 | `sm \| md \| lg \| xl \| xxl \| always \| never` | `md`    | Reflected. Below this width the links collapse into a menu button. An invalid value behaves as `md`, without a warning.                                   |
| `open`                     | `boolean`                                        | `false` | Mutable, reflected. Whether the collapsed panel is open. While the bar is not collapsed it is meaningless: a `true` is reverted to `false` with no event. |
| `sticky`                   | `boolean`                                        | `false` | Reflected. Sticks the bar to the top of its scroll container.                                                                                             |
| `menu-label` (`menuLabel`) | `string`                                         | `Menu`  | Not reflected. Visually hidden text of the menu button. A blank value falls back to `Menu`.                                                               |
| `collapsed` (attribute)    | boolean attribute                                | absent  | **Component-owned and read-only.** Written when the bar is in the collapsed layout. Do not write it.                                                      |

Use **`label`**, not a host `aria-label`. A host `aria-label` is not forwarded: it would leave a role-less `generic` node around the landmark. `aria-labelledby` is not supported in v1. Give each navigation landmark of a page a distinct name (`au-navbar` defaults to `Main`; the sidebar, breadcrumb and TOC use `Sidebar`, `Breadcrumb` and `On this page`).

## Slots, parts and custom properties

- **Slots:** `brand`, `links` (`au-nav-link` is recommended; other content is allowed but not styled) and `actions`.
- **Parts:** `base`, `brand`, `nav`, `menu-button`, `menu-icon`, `links`, `actions`.
- **CSS custom properties:** `--aurora-navbar-background`, `-color`, `-border`, `-block-size`, `-padding-inline`, `-gap`, `-panel-background`, `-panel-shadow`, `-panel-max-block-size`, `-sticky-offset`, `-z-index` and `-focus-ring`. They fall back to the semantic tokens (`--aurora-color-surface`, `-text`, `-border`, `-focus`), so default, dark, glass and minimal work with no per-theme entries. The bar and the panel are **opaque** in every theme.

The shadow structure is `[part=base]` holding `[part=brand]`, `nav[part=nav]` (the menu button, then `[part=links]`) and `[part=actions]`. Brand and actions are **outside** the `<nav>`, so the landmark holds only navigation and persists when the links are hidden. Visual order equals DOM order in both layouts.

## Ownership

One writer per attribute.

| Element       | Consumer writes                                     | Component writes                                                 |
| ------------- | --------------------------------------------------- | ---------------------------------------------------------------- |
| `au-navbar`   | `label`, `collapse`, `open`, `sticky`, `menu-label` | `collapsed` (host), `open` (on close)                            |
| `au-nav-link` | `href`, `target`, `rel`, `disabled`, `aria-current` | Nothing: the navbar writes no attribute and no prop on its links |

`aria-current` is **consumer-owned**: set it from your router. The navbar never infers the current link from the URL.

Navigation is **not a composite widget**: every link is its own tab stop. There is no roving `tabindex`, no arrow-key handling and no `menu`, `menubar` or `tree` role. This is a documented deviation from the grouped-components convention.

## Collapse

The bar measures **its own border-box inline size** with a `ResizeObserver`, so it works inside containers narrower than the viewport. There is no media or container query. It is collapsed when the size is **strictly less** than the threshold (768px with `md` is expanded). Thresholds equal `tokens.json` `breakpoints`: `sm` 576, `md` 768, `lg` 992, `xl` 1200, `xxl` 1400.

Before the first measurement, without `ResizeObserver`, and under SSR, the bar is expanded (links wrap and never overflow), except `collapse="always"`, which is collapsed from the first render. `never` never collapses. There is no "collapse when the content overflows" rule.

While collapsed, `[part=links]` is `hidden` when closed. When open it is a **panel positioned below the bar**: it overlays the page, does not push content and scrolls internally (`--aurora-navbar-panel-max-block-size`, default `70dvh`). The links stack vertically and the current link's indicator moves to the inline start.

The menu button is a native `<button>` with `aria-expanded` and `aria-controls="links"`. Chromium exposes the `aria-controls` relation in its accessibility tree only while the target is not `hidden`, so an assistive technology sees it once the panel is open.

## Closing the panel

`open` is not modal: there is no focus trap, no inert background and no scroll lock. A drawer-style mobile navigation is `au-sidebar-nav` inside `au-dialog`. While collapsed and open, the panel closes, and fires one `au-navbar-toggle`, in these cases:

| `reason`      | When                                                                                                                                                                                                                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `menu-button` | The menu button is activated (it toggles).                                                                                                                                                                                                                                                                            |
| `escape`      | Escape while focus is inside the `<nav>`. Focus moves to the menu button if it was in the panel, and stays there if it was on the button. Escape is `preventDefault`ed only when it closes the menu.                                                                                                                  |
| `link`        | A `click` on an `<a href>` inside the `links` slot (an `au-nav-link`'s inner link or a native one). It closes after the click is handled, **whether or not a router canceled it**. Focus is not moved: your router owns focus after navigation. An unavailable `au-nav-link` stops its click, so the menu stays open. |
| `outside`     | A `pointerdown` outside the host. The listener exists only while the panel is open. Focus is not moved.                                                                                                                                                                                                               |
| `focus-out`   | Focus moves to an element outside the host. A `null` `relatedTarget` (window blur) does not close. The panel overlays content, so an open panel must not hide the focused element.                                                                                                                                    |
| `resize`      | The bar crosses into the expanded layout.                                                                                                                                                                                                                                                                             |

## Focus on layout changes

Focus is never lost to `<body>` by a resize. Crossing into the collapsed layout while focus is inside the links moves it to the menu button. Crossing into the expanded layout while the menu button has focus moves it to the `<nav>`, which has `tabindex="-1"` (a programmatic target only, not a Tab stop). The next Tab reaches the first link.

## Events

`au-navbar-toggle`, a `CustomEvent<AuNavbarToggleDetail>` from the host: `bubbles: true`, `composed: true`, **`cancelable: false`**.

```ts
interface AuNavbarToggleDetail {
  open: boolean;
  reason: 'menu-button' | 'escape' | 'link' | 'outside' | 'focus-out' | 'resize' | 'api';
}
```

It is dispatched **after** `open` is set, so a listener reads `navbar.open === event.detail.open`. It follows the overlay after-event rule (`docs/EVENTS.md`): it fires on **every real transition**, including programmatic ones (`reason: 'api'`). A reverted `open` (the bar is not collapsed) is not a transition. Types `AuNavbarToggleDetail` and `NavbarToggleReason` are exported from `au-navbar.types.ts`.

Router recipe for the links (native composed, cancelable `click`; there is no router property and no navigate event):

```ts
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('au-nav-link[href]');
  if (!link || event.defaultPrevented) return;
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  const target = link.getAttribute('target');
  if (modified || event.button !== 0 || (target && target !== '_self')) return;
  event.preventDefault();
  router.push(link.getAttribute('href') ?? '/');
});
```

## Sticky

`sticky` uses native `position: sticky` with `inset-block-start: var(--aurora-navbar-sticky-offset, 0px)` and `z-index: var(--aurora-navbar-z-index, var(--aurora-z-index-sticky, 1100))`. Caveats:

- **The containing block.** A sticky element sticks only inside its parent's box. A `<header>` that wraps only the navbar is exactly as tall as the bar, so the bar scrolls away with it. Make the navbar a child of an element that spans the page, such as `body` (the `sticky` section of the `Usage` story does). With a `<header>` wrapper, make the header sticky instead (`header { position: sticky; inset-block-start: 0; z-index: var(--aurora-z-index-sticky); }`) and leave `sticky` off the bar. Do not give the `header` `display: contents`: some engines have dropped its landmark role under it.
- Sticky fails when an ancestor between the host and the scroll container has `overflow` other than `visible`.
- Headings that are fragment targets need `scroll-margin-top` equal to the bar height.

## Theming, forced colors and motion

The bar has a block-end border. Focus rings use the Aurora focus ring on the menu button and on the links. Forced colors: the bar and the panel use `Canvas` and a `CanvasText` border, the menu button `ButtonText`, the current link's indicator `Highlight` (the shape cue survives) and a disabled link `GrayText`. Reduced motion sets every link and menu-button transition to `0s`; the panel has no open animation. Logical properties are used throughout, and the menu icon is symmetric, so RTL needs no flip.

## Constants

`au-navbar.constants.ts` exports `NAVBAR_COLLAPSE`, `NAVBAR_COLLAPSE_BREAKPOINTS` (px numbers, kept equal to `tokens.json` by a unit test), `isNavbarCollapse`, `NAVBAR_TOGGLE_REASON`, `NAVBAR_DEFAULT_LABEL` and `NAVBAR_DEFAULT_MENU_LABEL`. The pure collapse rule is `isCollapsed(inlineSize, collapse)` in `internal/collapse.ts`.

## Limits

- No dropdown or mega menus (`au-menu` is Step 7), no second row, no nested groups.
- The `actions` slot is not moved into the panel when collapsed: it stays in the bar, so hide what does not fit.
- No `au-before-navbar-toggle`, no hide-on-scroll and no open animation in v1.
- Before upgrade an `au-nav-link` shows text but no link (the same limit as `au-button` link mode).
