# au-breadcrumb

A breadcrumb trail: a `<nav>` landmark that holds an ordered list of [`au-breadcrumb-item`](../au-breadcrumb-item/README.md) crumbs. The **last item is the current page**: the component, not the consumer, marks it. Spec: `docs/specs/phase5-step5-breadcrumb.md` (shared decisions: `docs/specs/phase5-step5-navbar.md`, Part 0).

## Usage

```html
<au-breadcrumb>
  <au-breadcrumb-item href="/docs">Docs</au-breadcrumb-item>
  <au-breadcrumb-item>Core architecture</au-breadcrumb-item>
  <au-breadcrumb-item href="/docs/core/intro">Introduction</au-breadcrumb-item>
</au-breadcrumb>
```

**No element registers the other. Import both entrypoints:**

```ts
import '@re-code/aurora/navigation/au-breadcrumb';
import '@re-code/aurora/navigation/au-breadcrumb-item';
```

An item without an `href` is a **text crumb**: a category that has no page of its own. It is not a link and not a tab stop.

## Properties

| Property / attribute | Type     | Default      | Description                                                                  |
| -------------------- | -------- | ------------ | ---------------------------------------------------------------------------- |
| `label`              | `string` | `Breadcrumb` | Not reflected. The accessible name of the `<nav>`. A blank value falls back. |

Use **`label`**, not a host `aria-label`: a host `aria-label` is not forwarded (it would leave a role-less `generic` node around the landmark). A docs page also has `Main`, `Sidebar` and `On this page` landmarks, so keep the names distinct.

## Structure

```html
<nav part="nav" aria-label="Breadcrumb">
  <ol part="list">
    <slot></slot>
  </ol>
</nav>
```

Each `au-breadcrumb-item` host carries `role="listitem"`, so the slotted hosts are the list items of the shadow `<ol>` (an inner `<li>` per item does not pass axe, spec SN-A4).

## Ownership

One writer per attribute and prop.

| Element              | Consumer writes                                   | Item renders                                                                                                          | Parent writes                       |
| -------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `au-breadcrumb-item` | `href`, `target`, `rel`, `new-tab-label`, content | `role="listitem"`, the inner `a` or `span`, `aria-current` on the `a`, or on the host for a current text crumb (BC6a) | `current` (`true` on the last only) |
| `au-breadcrumb`      | `label`                                           | `<nav aria-label><ol>`                                                                                                | -                                   |

`current` is **parent-owned**. Every sync sets it `true` on the last item and `false` on the others, so a consumer write is reverted. A consumer `aria-current` on an item host is **not supported** (see [`au-breadcrumb-item`](../au-breadcrumb-item/README.md)). Nothing infers the trail or the current page from the URL.

## Items

- Only `au-breadcrumb-item` belongs in the default slot. Any other element is ignored (it would be a non-list-item child of the `<ol>`) and logs one warning per document (`au-breadcrumb:foreign-child`).
- Items must be direct children (or slot-forwarded). Layout wrappers around items are not supported.
- Items are re-read on `slotchange`, so appending or removing a crumb moves "current" to the new last item.
- There is no roving focus: every link is its own tab stop, as for the rest of site navigation (a documented deviation from "Grouped components"; see the Navigation API section of `docs/COMPONENT_CONVENTIONS.md`).

## Long trails

There is no collapse in v1. The list wraps (`flex-wrap: wrap`) and never scrolls horizontally, which meets reflow (WCAG 1.4.10). `--aurora-breadcrumb-item-max-inline-size` (default `none`) truncates long labels visually with an ellipsis; the accessible name stays complete. **Revisit** collapsing behind an expand control when a consumer shows trails of more than four levels in layouts narrower than 480px.

## Router recipe

Item links fire a native, composed, cancelable `click`. Take over plain left clicks and leave the browser alone for everything else:

```ts
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('au-breadcrumb-item[href]');
  if (!link || event.defaultPrevented) return;
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  const target = link.getAttribute('target');
  if (modified || event.button !== 0 || (target && target !== '_self')) return;
  event.preventDefault();
  router.push(link.getAttribute('href') ?? '/');
});
```

## Slots, parts, events

- **Slot:** default (`au-breadcrumb-item` only).
- **Parts:** `nav`, `list`.
- **Events:** none. Native `click` on the links. Internal: items dispatch `au-item-update` (bubbles, not composed) when `current` changes; it is not public.
- **Warnings** (once per document and key): `au-breadcrumb:foreign-child`.

## Keyboard and accessibility

- Links are in the normal Tab order; text crumbs are skipped. There are no arrow keys.
- The landmark is `navigation` named by `label`, containing a `list` of `listitem`s.
- **The separator is silent, twice:** each item draws it from CSS `content` with an empty alternative text (`content: '/' / ''`) **and** the separator element has `aria-hidden="true"`, for engines that lack the alternative-text syntax.
- **The last item is the current page:** `aria-current="page"` sits on its inner `<a>`. A current **text** crumb has no link, so `aria-current="page"` sits on its `listitem` host instead (deviation from Navigation API rule 1; whether a screen reader announces it is a Phase 6 check).
- The current item is shown without an underline, in a heavier weight and the text color, while links are underlined: not color alone.

## Theming

Custom properties: `--aurora-breadcrumb-gap`, `--aurora-breadcrumb-separator` (a **quoted** string, default `'/'`, for example `'›'`), `--aurora-breadcrumb-separator-color` and `--aurora-breadcrumb-font-size`. Item properties are in the [`au-breadcrumb-item`](../au-breadcrumb-item/README.md) README. They fall back to semantic Aurora tokens, so default, dark, glass and minimal work without per-theme entries; there is no surface, so nothing is translucent in glass. The separator is mirrored in right-to-left layouts, so directional glyphs point the right way (the default `/` becomes `\`). Forced colors use `LinkText` and `CanvasText`; reduced motion sets transitions to `0s`. Logical properties throughout.

## Limits

- No collapse of long trails, no `disabled` items, no `aria-current` value other than `page`, no `BreadcrumbList` structured data (add your own JSON-LD), no dropdowns on intermediate items.
- Before upgrade, an `au-breadcrumb-item` shows its text but no link (tracked for the prerender/hydration item).
