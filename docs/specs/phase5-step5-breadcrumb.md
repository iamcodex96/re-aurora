# Phase 5, Step 5: `au-breadcrumb` and `au-breadcrumb-item` (spec)

Status: specified, not implemented. Scope: the `au-breadcrumb` box of "Step 5 — Navigation" in `docs/ROADMAP.md`. **Prerequisite:** `phase5-step5-navbar.md` task 1 (the shared `resolveLinkState`) is green.

The shared decisions (spikes SN-*, N1 to N10) are in `phase5-step5-navbar.md`, Part 0.

Evidence: `re;Flux` docs frontend, wishlist row A.1 #4 (P0): "Core Architecture › Introduction". The breadcrumb is already named in the catalogue's navigation examples. It needs `<nav aria-label>` plus an ordered list, the last item with `aria-current="page"`, and a separator drawn by CSS.

**AC prefixes:** `AC-5.BC*` (spec and e2e) and `AC-5.BCT*` (themes, forced colors, reduced motion, axe). Test levels are those of the navbar spec. Every `it` or `test` title starts with its ID.

---

## 1. Decisions

**Spike SN-S3** (Chromium 156, same method as Part 0 of the navbar spec): in `<ol><li><span aria-current="page">Intro</span></li>`, the span is exposed only as an unnamed `generic` node, with no name and no visible state (CDP cannot show `aria-current`). A `<li aria-current="page">` is a `listitem` node. This decides BC6a.

| #    | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Reason / evidence                                                                                                                                                                                                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| BC1  | **Elements: `au-breadcrumb` (parent) and `au-breadcrumb-item` (item).** Items are **not** `au-nav-link`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Navigation API rule 2a: the breadcrumb's `aria-current` is **parent-owned** (last item only), while `au-nav-link`'s is consumer-owned. One element cannot have both owners.                                                                                                                      |
| BC2  | **Structure:** shadow `<nav part="nav" aria-label>` (from `label`, default `Breadcrumb`, a blank value falls back; N5) containing `<ol part="list"><slot></slot></ol>`. Each item host renders `role="listitem"` through `<Host>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                         | SN-A2: slotted hosts with `role="listitem"` under a shadow list are axe-clean, and an inner `<li>` is not (SN-A4). The host role is safe here because no consumer `aria-current` is accepted on the host (BC5).                                                                                  |
| BC3  | **Item discovery** follows the grouped-components convention: `slot.assignedElements({ flatten: true })` filtered by `au-breadcrumb-item`, in DOM order, on `slotchange` and once in `componentDidLoad`. There is no roving focus (each link is a Tab stop; N4). Any other element in the slot is ignored, with one warning per document (`au-breadcrumb:foreign-child`), because it would be a non-list-item child of the `<ol>` (axe `list`).                                                                                                                                                                                                                                            | Convention. There is no nesting, so the slot is enough.                                                                                                                                                                                                                                          |
| BC4  | **Parent-owned `current`.** `au-breadcrumb-item` has `current` (boolean, mutable, reflected), **written by the parent only**: `true` on the **last** item, `false` on all the others, at every sync. A consumer write is reverted at the next sync: the item dispatches `au-item-update` from `@Watch('current')`, and the parent re-syncs, ignoring updates while its own `syncing` flag is set (tabs T8). When `current` is true, an item with a link renders `aria-current="page"` on its inner `<a>`. A current **text crumb** (no `href`) renders it on its own `listitem` host instead (BC6a).                                                                                       | Navigation API rule 2a with one writer. "The last item is the current page" is the APG pattern.                                                                                                                                                                                                  |
| BC5  | **Consumer `aria-current` on an item host is not supported.** It would sit on a `listitem` (a global attribute on a node with a role; SN-B). The item does not forward it. If the host has the attribute when the item loads (`componentWillLoad`, before its first render), it logs one warning per document (`au-breadcrumb-item:aria-current`). From then on, the host attribute is item-rendered (BC6a), so a later consumer value is overwritten at the next render.                                                                                                                                                                                                                  | It keeps the single writer and avoids a double "current".                                                                                                                                                                                                                                        |
| BC6  | **Item rendering.** A non-blank `href` renders `<a part="link">` from `resolveLinkState` with `unavailable: false` (target, rel and new-tab indicator: Navigation API rules 3 to 5). A blank or missing `href` renders `<span part="text">`, a non-focusable text crumb (for a category with no page). A current item with an `href` is `<a href aria-current="page">` (APG). For a current text crumb, see BC6a. There is **no `disabled`** in v1. A crumb without a destination is a text crumb, not an unavailable link. **Deviation from `au-nav-link`** (where a blank `href` is unavailable plus a warning): in a breadcrumb, an intermediate level without a page is a normal case. | APG breadcrumb, real docs trails.                                                                                                                                                                                                                                                                |
| BC6a | **A current text crumb puts `aria-current` on its `listitem` host**, rendered by the item through `<Host>` from `current && !hasHref`. That is the only case where the host carries it, and nothing is doubled because there is no inner link. **Deviation from Navigation API rule 1** ("on the focusable element that carries the link"): there is no link and no focusable element.                                                                                                                                                                                                                                                                                                     | Spike SN-S3 below: a `<span aria-current>` inside a `listitem` is exposed only as an unnamed `generic`, a role screen readers often skip. A `listitem` is a semantic node. Whether the state is announced there is inferred (CDP cannot show `aria-current`, S6), so it joins the Phase 6 check. |
| BC7  | **Separators by CSS, hidden from assistive technology twice:** each item renders `<span part="separator" aria-hidden="true">` before its link, whose `::before` is `content: var(--aurora-breadcrumb-separator, '/') / ''` (empty alternative text). The first item hides it with `:host(:first-of-type) [part=separator] { display: none; }`. In RTL, the separator is mirrored (`:host(:dir(rtl)) [part=separator] { scale: -1 1; }`), so directional glyphs such as `›` point the right way.                                                                                                                                                                                            | SN-S1: a plain `content` is read. SN-S2: the alternative text removes it. `aria-hidden` covers engines without the alternative-text syntax.                                                                                                                                                      |
| BC8  | **Long trails: no collapse in v1.** The list wraps (`flex-wrap: wrap`) and never scrolls horizontally. An optional `--aurora-breadcrumb-item-max-inline-size` (default `none`) truncates long labels visually with an ellipsis. The accessible name stays complete. **Revisit when** a consumer shows trails of more than four levels in layouts narrower than 480px. Collapsing needs an expand button, focus management and a "n more" announcement, which is its own contract.                                                                                                                                                                                                          | The evidence is 2 to 3 levels. Wrapping meets reflow (WCAG 1.4.10) without new behavior.                                                                                                                                                                                                         |
| BC9  | **Current item visual (not color alone):** non-current links are underlined. The current item has no underline, `--aurora-font-weight-medium` and `--aurora-color-text` (other links use `--aurora-color-primary`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `ACCESSIBILITY.md`: shape cue plus weight.                                                                                                                                                                                                                                                       |
| BC10 | **No events, no keyboard beyond Tab, not form-associated, no warnings beyond BC3 and BC5 plus `au-breadcrumb-item:no-parent`** (an item whose `parentElement` is not an `au-breadcrumb`, which would be an orphan `listitem`).                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Minimum contract.                                                                                                                                                                                                                                                                                |
| BC11 | **Domain.** `navigation`. It imports `src/shared/navigation/`, `src/shared/warn-once.ts` and `dispatchItemUpdate` from `src/shared/roving-focus/`. `src/domains/dependencies.json` is unchanged (N8). Consumers import both entrypoints (T24).                                                                                                                                                                                                                                                                                                                                                                                                                                             | Same as the rest of the family.                                                                                                                                                                                                                                                                  |

## 2. Public API

```html
<!-- au-breadcrumb -->
<nav part="nav" class="breadcrumb" aria-label="Breadcrumb">
  <ol part="list" class="breadcrumb__list">
    <slot></slot>
  </ol>
</nav>

<!-- au-breadcrumb-item (host role="listitem") -->
<span part="separator" aria-hidden="true"></span>
<a part="link" href aria-current?>…<slot></slot>…</a>
<!-- or -->
<span part="text"><slot></slot></span>
<!-- a current text crumb: aria-current="page" on the host (BC6a) -->
```

Consumer markup:

```html
<au-breadcrumb>
  <au-breadcrumb-item href="/docs">Docs</au-breadcrumb-item>
  <au-breadcrumb-item>Core architecture</au-breadcrumb-item>
  <au-breadcrumb-item href="/docs/core/intro">Introduction</au-breadcrumb-item>
</au-breadcrumb>
```

**Ownership table** (copy into the READMEs):

| Element              | Consumer writes                                   | Item renders                                                                                                          | Parent writes                       |
| -------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `au-breadcrumb-item` | `href`, `target`, `rel`, `new-tab-label`, content | `role="listitem"`, the inner `a` or `span`, `aria-current` on the `a`, or on the host for a current text crumb (BC6a) | `current` (`true` on the last only) |
| `au-breadcrumb`      | `label`                                           | `<nav aria-label><ol>`                                                                                                | —                                   |

**`au-breadcrumb`**

| Prop / attribute | Type     | Default        | Notes                            |
| ---------------- | -------- | -------------- | -------------------------------- |
| `label`          | `string` | `'Breadcrumb'` | Not reflected. Blank falls back. |

- **Slots:** default (`au-breadcrumb-item` only). **Parts:** `nav`, `list`.
- **CSS custom properties:** `--aurora-breadcrumb-{gap,separator,separator-color,font-size}`.
- **Package export:** `./navigation/au-breadcrumb`.

**`au-breadcrumb-item`**

| Prop / attribute                | Type      | Default                  | Notes                                       |
| ------------------------------- | --------- | ------------------------ | ------------------------------------------- |
| `href`                          | `string`  | —                        | Not reflected. Blank → text crumb (BC6).    |
| `target`, `rel`                 | `string`  | —                        | Not reflected. Rules 4 and 5.               |
| `new-tab-label` (`newTabLabel`) | `string`  | `'(opens in a new tab)'` | Not reflected.                              |
| `current`                       | `boolean` | `false`                  | Mutable, reflected. **Parent-owned** (BC4). |

- **Slots:** default (label). **Parts:** `separator`, `link`, `text`, `new-tab-icon`.
- **CSS custom properties:** `--aurora-breadcrumb-item-{color,current-color,hover-color,max-inline-size,focus-ring,transition-duration}`.
- **Warnings:** `au-breadcrumb:foreign-child`, `au-breadcrumb-item:aria-current`, `au-breadcrumb-item:no-parent`.
- **Package export:** `./navigation/au-breadcrumb-item`.

## 3. Theming, forced colors, motion

- Semantic tokens with literal fallbacks (`--aurora-color-primary` for links, `--aurora-color-text` for the current item, `--aurora-color-text-muted` for separators and text crumbs). There is no surface, so nothing is translucent in glass.
- Focus ring: `interactions.focus-ring` on `a:focus-visible`.
- **Forced colors:** links `LinkText`, the current item and text crumbs `CanvasText`, separators `CanvasText`. The underline cue survives.
- **Reduced motion:** link color and underline transitions are `0s`.
- Logical properties. The separator is mirrored in RTL (BC7).

## 4. Acceptance criteria

### Fixtures and stories

- **FB**: `<au-breadcrumb>` with items `#i1` (`href="#docs"`, `Docs`), `#i2` (no `href`, `Core architecture`) and `#i3` (`href="#intro"`, `Introduction`).
  Every component ships exactly three stories (`docs/COMPONENT_CONVENTIONS.md`, "Tests and stories"): `Playground`, `Variants` and `Usage`. The earlier per-case stories are folded into numbered `Usage` sections (each with a `data-section`, and every id inside a section prefixed with it, because all sections share one document), so an acceptance criterion below that names an old story runs against the section or story in this table. The rows were not rewritten one by one.

- **`Navigation/Breadcrumb`.** `Playground` is FB (`#before`, `#breadcrumb`, `#docs`, `#core`, `#intro`, `#after`) with `label` as a control, painted on the themed canvas. `Variants` shows a trail ending in a link, one ending in a text crumb and one with a new-tab crumb (`variant-<key>-breadcrumb`). The `Usage` samples also sit on the themed canvas (`--aurora-color-canvas`), because the component has no surface of its own.

| Old story          | `Usage` section    | Notes                                                                                 |
| ------------------ | ------------------ | ------------------------------------------------------------------------------------- |
| `Custom Separator` | `custom-separator` | `--aurora-breadcrumb-separator: '›'`; ids `custom-separator-*`.                       |
| `Long Trail`       | `long-trail`       | Six items in `#long-trail-wrapper` (320px); `long-trail-first` and `long-trail-last`. |
| `Truncated`        | `truncated`        | `--aurora-breadcrumb-item-max-inline-size: 8rem`; `truncated-long`.                   |
| `New Tab`          | `new-tab`          | An external first item (`new-tab-external`).                                          |
| `RTL`              | `rtl`              | `rtl-docs`, `rtl-core`, `rtl-intro`.                                                  |
| (new)              | `basic`            | The Playground trail with the default `label`.                                        |

### Spec

| ID       | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-5.BC1 | spec  | Given FB, When rendered, Then `au-breadcrumb`'s shadow root has `nav[part=nav][aria-label=Breadcrumb]` containing `ol[part=list]` with a default slot. Each item host has `role="listitem"`. Given `label="Fil d'Ariane"`, Then the `nav` label is that. Given `label=" "`, Then `Breadcrumb`.                                                                                                                                                                                                                       |
| AC-5.BC2 | spec  | Given FB, Then `#i3.current` is `true` and the host reflects `current`, and its shadow `a[part=link]` has `href="#intro"` and `aria-current="page"`. `#i1` and `#i2` have `current` `false` and no `aria-current` anywhere in their shadow roots. No item host has an `aria-current` attribute.                                                                                                                                                                                                                      |
| AC-5.BC3 | spec  | Given FB, Then `#i2`'s shadow root has `span[part=text]` and no `a`. Given a last item without `href`, Then its host has `aria-current="page"` and its `span[part=text]` has none. When an item with an `href` is appended after it, Then that host attribute is gone and the new item's `a` has `aria-current="page"`. Every item has `span[part=separator][aria-hidden=true]` before its link or text.                                                                                                             |
| AC-5.BC4 | spec  | Given FB, When a fourth item `#i4` is appended and `slotchange` is awaited, Then `#i4` is current and `#i3` is not. When `#i4` is removed, Then `#i3` is current again. When `#i1.current = true` is set by the consumer, Then after changes it is `false` again. When `#i3.current = false` is set, Then it is `true` again.                                                                                                                                                                                        |
| AC-5.BC5 | spec  | Given an item with `href="https://x.test" target="_blank" rel="author"`, Then its `a` has `target="_blank"`, `rel="author noopener noreferrer"`, a visually hidden `(opens in a new tab)` and `svg[part=new-tab-icon][aria-hidden=true]`. Given `href=" "`, Then a `span[part=text]` is rendered.                                                                                                                                                                                                                    |
| AC-5.BC6 | spec  | (Own file `au-breadcrumb.warnings.spec.tsx`, first render.) Given a `console.warn` spy and FB plus a plain `<a href="#x">` child, two items with a host `aria-current="page"`, and one `au-breadcrumb-item` placed directly in a `div`, rendered twice, Then `console.warn` was called exactly three times, once per key in section 2, each naming the tag. The consumer host `aria-current` is not rendered on any inner element, and after the first render the hosts of non-current items have no `aria-current`. |

### E2E (Chromium)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-5.BC7  | e2e   | Given `Playground`, Then `getByRole('navigation', { name: 'Breadcrumb' })` contains a `list` with exactly three `listitem`s. The links are named exactly `Docs` and `Introduction` (no separator character in either name). The CDP AX tree under the `navigation` contains no `StaticText` node whose name is `/`. The last link's inner `a` has `aria-current="page"`, and its CDP AX node is a non-ignored `link` (the state sits on an exposed node). Given the last item without `href`, Then the host carrying `aria-current="page"` has a non-ignored CDP node with role `listitem`. axe (wcag2a/2aa/21a/21aa) reports no `list`, `listitem` or other serious or critical violation. |
| AC-5.BC8  | e2e   | Given `Playground` after a `#before` button, When Tab is pressed three times, Then focus visits the `Docs` link and then the `Introduction` link (the text crumb is skipped), and then leaves the breadcrumb. When Enter is pressed on `Introduction`, Then `location.hash` is `#intro`. Given a host `click` listener that calls `preventDefault()`, Then a click leaves the hash unchanged.                                                                                                                                                                                                                                                                                               |
| AC-5.BC9  | e2e   | Given `Playground`, Then the first item's `[part=separator]` computes `display: none` and the others do not, and their `::before` `content` contains `/`. Given `Custom Separator`, Then the `::before` content contains `›`. Given `RTL`, Then a separator's computed `scale` is `-1 1` and the first item is the rightmost.                                                                                                                                                                                                                                                                                                                                                               |
| AC-5.BC10 | e2e   | Given `Long Trail` in a 320px wrapper, Then `[part=list]`'s `scrollWidth` ≤ `clientWidth` and the last item's top is greater than the first's (it wrapped). Given `Truncated`, Then a long link's inline size is at most 8rem, its `text-overflow` is `ellipsis`, and its AX name is the full label.                                                                                                                                                                                                                                                                                                                                                                                        |
| AC-5.BC11 | e2e   | Given `Playground`, Then a non-current link's `text-decoration-line` is `underline` and the current link's is `none`. The current link's `font-weight` is greater than the non-current link's.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

### Common (e2e)

| ID        | Level | Given / When / Then                                                                                                                                                                                                                                                                                                                  |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-5.BCT1 | e2e   | Given `Playground` under each theme (default, dark, glass, minimal, glass dark, minimal dark), Then a non-current link's color equals a probe's `var(--aurora-color-primary)`, the current one's equals `var(--aurora-color-text)`, and a separator's equals `var(--aurora-color-text-muted)`. axe `color-contrast` reports nothing. |
| AC-5.BCT2 | e2e   | Given `--aurora-breadcrumb-separator-color: rgb(1, 2, 3)` and `--aurora-breadcrumb-item-color: rgb(4, 5, 6)` on the breadcrumb host, Then the separator and a non-current link compute those colors.                                                                                                                                 |
| AC-5.BCT3 | e2e   | Given `forcedColors: 'active'`, Then a non-current link's color equals a `LinkText` probe, the current one's equals `CanvasText`, the underline cue is still present, and a focused link has a non-`none` outline.                                                                                                                   |
| AC-5.BCT4 | e2e   | Given `reducedMotion: 'reduce'` and `--aurora-breadcrumb-item-transition-duration: 300ms`, Then the link's `transition-duration` values are all `0s`.                                                                                                                                                                                |
| AC-5.BCT5 | e2e   | Given each `Navigation/Breadcrumb` story, When axe runs after asserting the `navigation` role, Then there are no serious or critical violations.                                                                                                                                                                                     |

## 5. Non-goals

- Collapsing long trails behind an expand control (BC8, with its revisit condition).
- `disabled` items, consumer-written `aria-current`, `aria-current` values other than `page` (for example `location` for in-page trails), and inferring the trail from the URL.
- Structured data (`BreadcrumbList` JSON-LD or microdata). Consumers add it to their own markup.
- Dropdowns on intermediate items.

## 6. Tasks for the executer (in order; each green before the next)

1. **Scaffold.** `au-breadcrumb` and `au-breadcrumb-item` directories, READMEs with section 2 (ownership table, the separator custom property, the BC6 deviation note, the router recipe), skeleton `.tsx`, `index.ts`, `tests/`, `stories/`, and the two `package.json` exports. Clear `node_modules/.vitest-cache`.
   **Done when:** `npm run check:architecture` passes.
2. **Specs (RED).** Write AC-5.BC1 to BC5 in `au-breadcrumb.spec.tsx` (item-only assertions may live in `au-breadcrumb-item/tests/`), and BC6 in `au-breadcrumb.warnings.spec.tsx`.
   **Done when:** they fail for the right reason.
3. **Implement** both elements (BC2 to BC7, BC10) with minimal SCSS.
   **Done when:** green, and every earlier Step 5 criterion is still green.
4. **Stories.** The six `Navigation/Breadcrumb` stories.
   **Done when:** Storybook builds and the a11y addon is clean.
5. **E2E.** Write AC-5.BC7 to BC11 (`tests/e2e/breadcrumb.spec.ts`), then fix (separator, wrapping, truncation, current visual).
   **Done when:** green.
6. **Theming.** Write AC-5.BCT1 to BCT5, then complete the SCSS (section 3).
   **Done when:** green under every theme, forced colors and reduced motion.
7. **Docs and close.** `docs/COMPONENT_CATALOG.md`, `docs/ACCESSIBILITY.md` (separator hidden twice, last item current, text crumbs), `src/components/navigation/README.md`, `src/domains/navigation/README.md`. In `docs/ROADMAP.md`, tick the `au-breadcrumb` box and add section 7. Run `npm run check`.
   **Done when:** `npm run check` passes.

## 7. Roadmap items to add (not done in this step)

- **Phase 6:** a screen-reader check that separators are silent and the last item is announced as the current page (NVDA + Firefox, NVDA + Chrome, VoiceOver + Safari). Also check the `content` alternative-text syntax in Firefox and WebKit.
- **Phase 6:** confirm that a screen reader announces "current page" on the `listitem` host of a current text crumb (BC6a). If it does not, the fallback is to warn when the last item has no `href`.
- **Later:** breadcrumb collapse, when the BC8 revisit condition is met.

## 8. Open questions

- **Q1.** Should the current item be a link at all? v1 follows APG (a link with `aria-current="page"` when it has an `href`). Some design systems render the current page as plain text. Consumers can omit `href` on the last item.
- **Q2.** Should `aria-current` on the last item be configurable (`location` for in-page trails, `step` for wizards)? v1: `page` only. It is additive as a parent prop.
- **Q4.** For a current text crumb, is `aria-current` on the `listitem` host (BC6a) better than requiring the last item to have an `href` and warning otherwise? v1: host. Phase 6 decides.
- **Q3.** Is mirroring the separator in RTL (BC7) right for the default `/`, which becomes `\`? The alternative is to mirror only when a custom separator is set, which needs a JS check. v1: always mirror.
