# au-nav-link

A site navigation link: the item element of [`au-navbar`](../au-navbar/README.md) (and later `au-sidebar-nav`). It renders **one native `<a>` in its shadow root**, so it keeps one tab stop, one focus ring and one accessible name. It does not compose `au-button`. Spec: `docs/specs/phase5-step5-navbar.md` (Part 0 and Part 1).

It applies the Navigation API (`docs/COMPONENT_CONVENTIONS.md`, "Navigation API") through the shared `resolveLinkState` helper, so its `href`, `target`, `rel`, new-tab and unavailable rules are the same as `au-button` link mode.

## Usage

```html
<au-nav-link href="/docs" aria-current="page">Docs</au-nav-link>
<au-nav-link href="https://example.com" target="_blank">GitHub</au-nav-link>
<au-nav-link href="/soon" disabled>Soon</au-nav-link>
<au-nav-link href="/inbox">
  <svg slot="start" aria-hidden="true" focusable="false">…</svg>
  Inbox
  <span slot="end" aria-hidden="true">3</span>
</au-nav-link>
```

```ts
import '@re-code/aurora/navigation/au-nav-link';
```

`au-navbar` does **not** register `au-nav-link`: import both entrypoints.

## Properties

| Property / attribute            | Type      | Default                | Description                                                                                                                 |
| ------------------------------- | --------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `href`                          | `string`  | -                      | Not reflected. A blank value renders an unavailable link and logs one warning per document (`au-nav-link:blank-href`).      |
| `target`                        | `string`  | -                      | Not reflected. `_blank` adds `rel` tokens and the new-tab indicator.                                                        |
| `rel`                           | `string`  | -                      | Not reflected. Merged with `noopener noreferrer` for `_blank`; consumer tokens are never removed.                           |
| `new-tab-label` (`newTabLabel`) | `string`  | `(opens in a new tab)` | Not reflected. Visually hidden text for a link that opens a new tab. Localizable.                                           |
| `aria-current` (`ariaCurrent`)  | `string`  | -                      | Not reflected. `page`, `step`, `location`, `date`, `time` or `true`. Consumer- or router-owned. Invalid values are omitted. |
| `disabled`                      | `boolean` | `false`                | Reflected. Makes the link unavailable.                                                                                      |

## Slots and parts

- **Slots:** default (the label), `start` (a leading icon) and `end` (a trailing badge). Icons in them should be decorative (`aria-hidden`).
- **Parts:** `link` (the `<a>`), `content` (the default slot wrapper) and `new-tab-icon`.

## Ownership of attributes

One writer per attribute.

| Attribute                           | Writer                 | Notes                                                                                                               |
| ----------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `aria-current`                      | The consumer or router | Written on the **host**; the component renders it on the inner `<a>` only and never writes or removes the host one. |
| `href`, `target`, `rel`, `disabled` | The consumer           | Parents (`au-navbar`) write no attribute and no prop on an `au-nav-link`.                                           |
| `slot`                              | The consumer           | `au-navbar` needs `slot="links"` written by you, so it works before upgrade and under SSR.                          |

The host has **no role** and **no `tabindex`** and is never focusable. A host `aria-label` is not forwarded (it would create a `generic` host node in the accessibility tree). The slotted content gives the name; an icon-only link needs visually hidden text in the default slot.

Because the host has no role, a navbar's links are **not exposed as list items**. This is deliberate: a host `role="listitem"` would expose a consumer's host `aria-current` a second time.

## Unavailable links

`disabled`, or a blank `href`, renders `role="link"` and `aria-disabled="true"` with no `href`, `target`, `rel` or `tabindex`. It is not focusable, and its click is canceled and stopped at the inner `<a>`, so listeners on the host and above receive nothing. The new-tab text and icon stay. There is no `loading` state. `au-nav-link` is not form-associated, so a disabled ancestor `<fieldset>` is not observed (a native `<a>` ignores it too).

## Events

The native `click` only: composed and cancelable. There is no `router` property and no navigate event. Internal: `au-item-update` (bubbles, not composed) is dispatched when `aria-current`, `href` or `disabled` change; it is not public.

Router recipe: take over plain left clicks, leave the browser alone for everything else.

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

Nothing infers "current" from the URL: set `aria-current` from your router.

## Theming

Public custom properties (a consumer value always wins over a parent's context): `--aurora-nav-link-color`, `-hover-color`, `-hover-background`, `-current-color`, `-indicator-color`, `-indicator-thickness`, `-padding-block`, `-padding-inline`, `-gap`, `-radius`, `-disabled-opacity`, `-focus-ring` and `-transition-duration`. They fall back to the semantic Aurora tokens, so default, dark, glass and minimal work without per-theme entries.

Parents set **private**, inherited `--_aurora-nav-link-*` properties (display, indicator edge, start padding) on their slot wrapper. They are not public API.

The current link is shown by an **indicator bar plus a heavier font weight**, not by color alone. The bar is always drawn in `transparent`, so becoming current shifts no layout. In a bar it sits on the block end; in a stacked list (the open navbar panel) it sits on the inline start.

Reduced motion sets every transition to `0s`. Forced colors use `LinkText`, `Highlight` (hover and the current indicator, with `forced-color-adjust: none` so the shape survives), `CanvasText` and `GrayText` for a disabled link. Logical properties are used throughout, so RTL needs no change.

## Warnings

Once per document and key: `au-nav-link:aria-current` (invalid value) and `au-nav-link:blank-href`.

## Limits

- Before upgrade, an `au-nav-link` shows its text but no link (the same limit as `au-button` link mode, tracked for the prerender/hydration item).
- Not supported in v1: `loading`, `aria-label` forwarding, `download`, `hreflang`, `ping`, and a button mode.
