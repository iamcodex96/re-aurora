# au-toc

An in-page "On this page" list: it discovers the headings of a container, lists them as links, and marks the heading that is being read with `aria-current="location"`. Spec: `docs/specs/phase5-step5-toc.md` (shared decisions: `docs/specs/phase5-step5-navbar.md`, Part 0).

The list is **derived, not authored**: `au-toc` renders its own `<ol>` in its shadow root. There are no light-DOM items, and the component is the only writer of its links' `aria-current` (Navigation API, rules 2 and 2a). It never changes the consumer's content and never scrolls the page.

## Usage

```html
<aside class="docs-aside">
  <au-toc for="article" selector="h2, h3">
    <h2 slot="heading">On this page</h2>
  </au-toc>
</aside>
<main>
  <article id="article">
    …
    <h2 id="core">Core</h2>
    …
  </article>
</main>
```

```ts
import '@re-code/aurora/navigation/au-toc';
```

## Properties

| Property / attribute         | Type     | Default              | Description                                                                          |
| ---------------------------- | -------- | -------------------- | ------------------------------------------------------------------------------------ |
| `for` (`htmlFor`)            | `string` | -                    | Reflected. The id of the container that holds the headings (see Discovery).          |
| `selector`                   | `string` | `'h2, h3'`           | Reflected. The CSS selector of the headings.                                         |
| `root-margin` (`rootMargin`) | `string` | `'0px 0px -50% 0px'` | Reflected. The `IntersectionObserver` margin, whose bottom value is the active line. |
| `label`                      | `string` | `'On this page'`     | Not reflected. The accessible name of the `<nav>`. A blank value falls back.         |
| `empty` (attribute)          | boolean  | absent               | **Component-owned and read-only.** Present when there is no usable heading.          |

The JavaScript property for `for` is `htmlFor` (as on `au-label`), because `for` is a reserved word in some template languages.

Use **`label`**, not a host `aria-label`: a host `aria-label` is not forwarded (it would leave a role-less `generic` node around the landmark). A docs page also has `Main`, `Sidebar` and `Breadcrumb` landmarks, so keep the names distinct.

## Method

`refresh(): Promise<void>` re-reads the headings on demand, for example after a single-page-app route change that replaced the container.

## Discovery

- **Container:** the element whose id is `for`, looked up in `host.getRootNode()`. Without `for`, the first `main` in the root node, else the root node itself.
- **Headings:** `container.querySelectorAll(selector)`, minus elements inside the `au-toc` host, minus elements with `data-toc-ignore` (or inside one), minus elements **without a non-blank `id`**. A heading without an id is skipped with one warning per document (`au-toc:missing-id`). **Ids are never generated:** generated ids break deep links and are not stable under server rendering.
- **Level:** `aria-level` when the element has `role="heading"`, else the `hN` tag number, else 2.
- **Label:** the trimmed `data-toc-label`, else the `textContent` with whitespace collapsed. A blank label is skipped silently.
- **Nesting:** an entry nests under the closest preceding entry with a lower level (`h2` then `h4` nests the `h4` under the `h2`). Entries at or below the first level are top-level.
- **`href`:** `'#' + encodeURIComponent(id)`.
- **Re-discovery:** a `MutationObserver` on the container (child list, subtree, text, and the attributes `id`, `data-toc-label`, `data-toc-ignore`, `aria-level`) re-reads the headings at most once per animation frame. A change of `for` or `selector` re-resolves at once.

## Empty state and errors

- **No usable heading:** the host gets the boolean attribute `empty` and renders **no `<nav>`**, so there is no empty landmark. `:host([empty])` is `display: none`.
- One warning per document and key: `au-toc:invalid-selector` (the selector throws; renders empty), `au-toc:missing-container` (`for` matches nothing; renders empty), `au-toc:shadow-container` (the container's root node is a shadow root: native fragment navigation only reaches the document tree; it still renders), `au-toc:root-margin` (invalid `root-margin`: the default is used) and `au-toc:missing-id`.

## The active heading

`IntersectionObserver` is the **trigger**, not the source of truth. On each trigger the component reads every heading's `getBoundingClientRect().top` and applies a pure rule (`internal/toc-model.ts`, unit-tested):

1. If the document is scrollable **and scrolled to its end**, the current heading is the last heading whose top is above the viewport bottom (it has entered the viewport, so a short last section that never reaches the line still becomes current). If none qualifies, rule 2 applies.
2. Otherwise it is the **last heading whose top is at or above the activation line**.
3. Otherwise there is none: no link has `aria-current`.

The **activation line** is the viewport top + the viewport height + the bottom value of `root-margin` (px, or % of the viewport height). The default is the middle of the viewport. The root is always the viewport; a custom scroll root is not supported. The viewport height is `window.innerHeight`.

Triggers: an `IntersectionObserver` (thresholds `[0, 1]`), a passive `scrollend` listener on `window` where supported (it covers rule 1), and re-discovery. Without `IntersectionObserver` (old engines, server rendering) the list renders and nothing is ever current. The current link is `aria-current="location"` with `part="link link-current"`.

## Clicks are not intercepted

A link is a native `<a href="#id">`: the browser updates the URL, scrolls, and moves the **sequential focus starting point** to the heading, so a keyboard user continues from there. The `click` is native, composed and cancelable; a router that cancels it must scroll itself.

**Click lock.** After a click that was **not** canceled (checked in a task queued after dispatch; a modified or non-primary click is ignored), the clicked entry becomes current at once and recomputation is suspended until the next `scrollend`. This stops the current link from flickering through intermediate headings during a smooth scroll. Where `scrollend` is missing, the lock lasts 1000 ms; a 3000 ms backstop also releases it where `scrollend` exists, so a click that does not scroll cannot suspend the tracking. A canceled click changes nothing.

### Smooth scrolling and reduced motion

`au-toc` **never scrolls the page itself**. Smooth scrolling is your page's CSS:

```css
@media (prefers-reduced-motion: no-preference) {
  html {
    scroll-behavior: smooth;
  }
}
```

Aurora's global stylesheet already forces `:root { scroll-behavior: auto }` under `prefers-reduced-motion: reduce`, and the media query above keeps your own rule out of that case. For a sticky `au-navbar`, give the headings `scroll-margin-top` so they do not land under it:

```css
article :is(h2, h3) {
  scroll-margin-top: 5rem;
}
```

**`<base href>` caveat:** a `#id` link resolves against the document's base URL. With a `<base href>` that differs from the page URL, fragment links leave the page; write `href` values yourself or remove the base.

### Router recipe (hash routers and SPAs)

Cancel the click and scroll yourself. Leave modified clicks to the browser.

```ts
document.addEventListener('click', (event) => {
  const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement) as
    HTMLAnchorElement | undefined;
  const toc = event.composedPath().some((node) => (node as Element).localName === 'au-toc');
  if (!link || !toc || event.defaultPrevented) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
    return;
  event.preventDefault();
  const id = decodeURIComponent(link.getAttribute('href')?.slice(1) ?? '');
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  history.pushState(null, '', `#${id}`);
});
```

## Keeping the current link visible

When the current link changes, the TOC brings it into view inside **its own nearest scroll container** (for example a sticky `aside` with `max-block-size` and `overflow: auto`), instantly, with the shared domain-internal `navigation/internal/reveal.ts`. It never scrolls the page.

## Slots, parts, events

- **Slot:** `heading` (an optional visible title, for example `<h2 slot="heading">`). It is inside the landmark, and its text is not listed.
- **Parts:** `nav`, `list`, `item`, `link`, `link-current` (the current link also has `link`; `::part()` cannot be combined with an attribute selector).
- **Events:** none in v1. Native `click` on the links.
- **Constants:** `TOC_DEFAULT_SELECTOR`, `TOC_DEFAULT_ROOT_MARGIN`, `TOC_DEFAULT_LABEL` (`au-toc.constants.ts`).

## Keyboard and accessibility

- Every link is in the normal Tab order. There are no arrow keys and no `menu` or `tree` role (not a composite widget).
- The landmark is `navigation` named by `label`, with a real `ol` / `li` list (the items are in the same shadow root as the list, so list semantics are safe here).
- `aria-current="location"` marks the heading being read. It is not shown in the Chromium accessibility tree through the DevTools protocol, so a screen-reader check is a Phase 6 item.
- The current link has an inline-start indicator bar and a heavier weight: not color alone.

## Theming

Custom properties: `--aurora-toc-gap`, `-indent`, `-color`, `-current-color`, `-hover-color`, `-indicator-color`, `-indicator-thickness`, `-font-size`, `-focus-ring` and `-transition-duration`. They fall back to semantic Aurora tokens (`--aurora-color-text-muted` for links, `--aurora-color-text` for the current link, `--aurora-color-primary` for the indicator, `--aurora-color-border` for the guide line), so default, dark, glass and minimal work without per-theme entries. There is no surface. Forced colors use `LinkText`, `CanvasText` and a `Highlight` indicator; reduced motion sets transitions to `0s`. Logical properties throughout, so the indicator sits on the inline-start edge in right-to-left layouts.

## Limits

- No generated ids, no click interception, no smooth scrolling from code and no `behavior` prop.
- No custom scroll root, no multiple containers, no headings inside other shadow roots (warned), and headings in hidden content (such as an inactive tab panel) are listed as they are.
- No collapsing of nested levels, no progress indicator, no `au-toc-change` event.
- Under prerendering the list is empty until the client loads (tracked for the Step 8 prerender/hydration item).
