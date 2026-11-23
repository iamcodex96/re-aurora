# au-breadcrumb-item

One crumb of an [`au-breadcrumb`](../au-breadcrumb/README.md). Spec: `docs/specs/phase5-step5-breadcrumb.md`. It is a `role="listitem"` host that renders a separator and either one native link (`href`) or a non-focusable text crumb (no `href`). It applies the Navigation API through the shared `resolveLinkState` helper, so its `href`, `target`, `rel` and new-tab rules are the same as `au-button` link mode and `au-nav-link`.

It is **not** an `au-nav-link`: the breadcrumb's `aria-current` is parent-owned (last item only), while `au-nav-link`'s is consumer-owned, and one element cannot have both owners.

## Usage

```html
<au-breadcrumb>
  <au-breadcrumb-item href="/docs">Docs</au-breadcrumb-item>
  <au-breadcrumb-item>Core architecture</au-breadcrumb-item>
  <au-breadcrumb-item href="https://example.com" target="_blank">Example</au-breadcrumb-item>
</au-breadcrumb>
```

```ts
import '@re-code/aurora/navigation/au-breadcrumb';
import '@re-code/aurora/navigation/au-breadcrumb-item';
```

## Properties

| Property / attribute            | Type      | Default                | Description                                                                                       |
| ------------------------------- | --------- | ---------------------- | ------------------------------------------------------------------------------------------------- |
| `href`                          | `string`  | -                      | Not reflected. Rendered as written. A blank or missing value renders a text crumb (no warning).   |
| `target`                        | `string`  | -                      | Not reflected. `_blank` adds `rel` tokens and the new-tab indicator.                              |
| `rel`                           | `string`  | -                      | Not reflected. Merged with `noopener noreferrer` for `_blank`; consumer tokens are never removed. |
| `new-tab-label` (`newTabLabel`) | `string`  | `(opens in a new tab)` | Not reflected. Visually hidden text for a link that opens a new tab. Localizable.                 |
| `current`                       | `boolean` | `false`                | Mutable, reflected. **Parent-owned**: `true` on the last item only. A consumer write is reverted. |

There is no `disabled`: a crumb without a destination is a text crumb, not an unavailable link (a deviation from `au-nav-link`, where a blank `href` is unavailable plus a warning; an intermediate level without a page is a normal case in a breadcrumb).

## Rendering

- A non-blank `href` renders `<a part="link">`. A current item with an `href` has `aria-current="page"` on that `<a>`.
- A blank or missing `href` renders `<span part="text">`. A **current** text crumb has `aria-current="page"` on its `listitem` **host** instead, because a `<span aria-current>` inside a list item is exposed only as an unnamed `generic` node (spike SN-S3).
- Every item renders `<span part="separator" aria-hidden="true">` first; the first item hides it.

**Consumer `aria-current` on an item host is not supported.** The item does not forward it. If the host has the attribute when it loads, the item logs one warning per document (`au-breadcrumb-item:aria-current`) and removes it; from then on the host attribute is item-rendered.

## Slots, parts, events

- **Slot:** default (the label).
- **Parts:** `separator`, `link`, `text`, `new-tab-icon`.
- **Events:** the native `click` on the link (composed, cancelable). Internal: `au-item-update` when `current` changes.
- **Warnings** (once per document and key): `au-breadcrumb-item:aria-current`, `au-breadcrumb-item:no-parent` (an item whose parent element is not an `au-breadcrumb`, which would be an orphan `listitem`).

## Theming

Custom properties: `--aurora-breadcrumb-item-color` (links, default `--aurora-color-primary`), `-current-color` (default `--aurora-color-text`), `-hover-color`, `-max-inline-size` (default `none`), `-focus-ring` and `-transition-duration`. The separator uses the `--aurora-breadcrumb-separator*` properties set on the breadcrumb. Text crumbs use `--aurora-color-text-muted`.

## Limits

Not supported in v1: `disabled`, `download`, `aria-label` forwarding, a consumer-written `aria-current`.
