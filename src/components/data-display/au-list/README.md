# au-list and au-list-item

A list of rows with a leading mark, a title, a description and trailing metadata, and **one native link per row** when a row has an `href`. `au-list` is the `list`; each `au-list-item` is a `listitem`.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step9-list.md`](../../../../docs/specs/phase5-step9-list.md). The item's own page is [`au-list-item`](../au-list-item/README.md). Import both tags.

**When not to use it.** The component is admitted narrowly, for the interactive row.

- A plain list of text is `<ul role="list">` with a few utilities. Use `au-list` when rows are links, or when you want the leading / description / trailing layout.
- Label and value pairs are a native `<dl>` or an [`au-stat`](../au-stat/README.md).
- A site navigation tree is `au-sidebar-nav`. A list of links that needs no layout is `au-nav-link` items or plain anchors.
- Selection, a listbox and drag to reorder are out of scope.

## Usage

```ts
import '@re-code/aurora/data-display/au-list';
import '@re-code/aurora/data-display/au-list-item';
import { LIST_SIZE } from '@re-code/aurora/data-display/au-list/constants';
import type { ListSize } from '@re-code/aurora/data-display/au-list/constants';
```

```html
<h2 id="modules">Modules</h2>
<au-list aria-labelledby="modules" dividers>
  <au-list-item href="/lab/springs" current="page">
    <au-icon slot="leading" icon="info" decorative></au-icon>
    Springs
    <span slot="description">Damped harmonic motion</span>
    <span slot="trailing">3 min</span>
  </au-list-item>
  <au-list-item href="/lab/easings">Easings</au-list-item>
  <au-list-item>A row with no link</au-list-item>
</au-list>
```

## API

### `au-list`

| Property / attribute | Type                  | Default    | Reflected | Notes                                                                                      |
| -------------------- | --------------------- | ---------- | --------- | ------------------------------------------------------------------------------------------ |
| `size`               | `'small' \| 'medium'` | `'medium'` | yes       | Row density. An unsupported value renders `medium` (also on the attribute) and warns once. |
| `dividers`           | `boolean`             | `false`    | yes       | A border above every row but the first. They are borders, so forced colors keep them.      |

**Slot:** the default slot, `au-list-item` elements only. Any other element (a `template`, `script` or `style` excepted) is not a `listitem` and warns once (`au-list:foreign-child`). **Part:** `base`. **Events and methods:** none.

### `au-list-item`

| Property / attribute            | Type      | Default                | Reflected | Notes                                                                                                     |
| ------------------------------- | --------- | ---------------------- | --------- | --------------------------------------------------------------------------------------------------------- |
| `href`                          | `string`  | -                      | no        | A non-blank value turns the row into a link. Rendered as written, never sanitized.                        |
| `target`                        | `string`  | -                      | no        | `_blank` adds `rel` tokens and the new-tab indicator.                                                     |
| `rel`                           | `string`  | -                      | no        | Merged with `noopener noreferrer` for `_blank`. Your tokens are never removed.                            |
| `new-tab-label` (`newTabLabel`) | `string`  | `(opens in a new tab)` | no        | Visually hidden text that tells a screen reader a link opens a new tab. Localizable.                      |
| `current`                       | `string`  | -                      | no        | `page`, `step`, `location`, `date`, `time` or `true`. `false`, empty and unset render nothing. See below. |
| `disabled`                      | `boolean` | `false`                | yes       | Link rows only: the unavailable-link rule. A static row ignores it.                                       |

**Slots:** the default slot is the title (phrasing content); `description` is the subtitle; `leading` is a decorative icon or `decorative` avatar; `trailing` is short metadata, a badge or a decorative chevron.

**Parts:** `base`, `leading`, `content`, `label` (static row), `link` (link row), `description`, `trailing`, `new-tab-icon`.

**Events and methods:** none. The native `click` of the link reaches the host, retargeted to the `au-list-item`. **Component-owned attributes:** `role="listitem"`, and `has-leading`, `has-description`, `has-trailing`, which collapse an empty slot.

### Ownership

| Node                 | Attribute                                                                            | Writer                                                                            |
| -------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `au-list` host       | `role`                                                                               | `au-list` (always `list`; a consumer value is overwritten)                        |
| `au-list` host       | `aria-label`, `aria-labelledby`, `aria-describedby`                                  | You                                                                               |
| `au-list` host       | `size`, `dividers`                                                                   | You (reflected)                                                                   |
| `au-list-item` host  | `role`                                                                               | `au-list-item` (always `listitem`)                                                |
| `au-list-item` host  | `has-leading`, `has-description`, `has-trailing`                                     | `au-list-item`, from its slots                                                    |
| `au-list-item` host  | `aria-current`                                                                       | `au-list-item`, only for a static row with `current`; a consumer value is removed |
| `au-list-item` host  | `href`, `target`, `rel`, `new-tab-label`, `current`, `disabled`                      | You or your router                                                                |
| inner `a[part=link]` | `href`, `target`, `rel`, `role`, `aria-disabled`, `aria-current`, `aria-describedby` | `au-list-item`                                                                    |

The list writes nothing on its items: no attribute, no prop and no `tabindex`.

## Naming the list

The component writes no name. Name the list on the **host**, in your own tree scope: `aria-label="Modules"`, or `aria-labelledby` pointing to a heading. A named `list` is read as "Modules, list, 3 items". The role is component-owned. For another role, wrap the list instead of overwriting it:

```html
<div role="log" aria-live="polite" aria-label="Events">
  <au-list size="small" aria-label="Events"> ... </au-list>
</div>
```

## Link rows

- **One native link per row, around the title.** The `<a>` holds only the default slot (and the hidden new-tab text). Its `::after` is stretched over the whole row, so a click on the leading mark, the description or the trailing content follows the link, even for a positioned slotted element such as a badge.
- **Name and description.** The link's accessible name is the title only. The description slot is its accessible description (`aria-describedby`, set only while a description exists). Leading and trailing content is outside the link: it is read as adjacent text in browse mode, so keep it decorative or short metadata. Put a status that matters in the title or the description.
- **One tab stop, one focus ring.** Tab stops once per row, and the ring is drawn inset on the whole row. There are no arrow keys: a list of links is not a composite widget.
- **`current`.** On a link row it is `aria-current` of the inner link, shown by a bar at the inline start and a heavier title (not color alone). On a **static** row it is `aria-current` of the `listitem` host (a list of steps). Your `current` is the only input: the component never infers it from the URL. Do not write `aria-current` on the host yourself; it is removed with one warning.
- **`disabled`.** The link loses its `href`, gets `role="link"` and `aria-disabled="true"`, leaves the Tab order and cancels its click. It is muted with a `not-allowed` cursor and no hover.
- **New tab.** `target="_blank"` adds `noopener noreferrer`, a visually hidden text (`new-tab-label`) and an inline icon (`new-tab-icon`).
- **Router.** There is no router property and no navigate event. Cancel the composed `click` at the document and navigate yourself; the event's `target` there is the `au-list-item`.
- **Drag to select.** Text inside a link row cannot be selected by dragging, the same limit as a card link.

## Slot rules

- **In a link row, slots are phrasing, non-interactive content.** A link, button, form control, `[tabindex]` element, or an `au-button`, `au-chip`, `au-nav-link`, `au-input`, `au-checkbox`, `au-switch`, `au-select`, `au-combobox`, `au-segmented-control` or `au-slider` in any slot would sit under the link and add a tab stop. The row warns once (`au-list-item:interactive-content`).
- **A static row may hold one control**, for example a trailing `au-switch` in a settings list. That control is the row's only tab stop, and nothing is warned. A click on the row text does not focus it.

## Sizes, dividers and theming

- `size="small"` is the compact density; the Flux `density="compact"` maps to `small` and `comfortable` to `medium`.
- `dividers` draws `border-block-start` on every item but the first.

| Property                                             | Fallback                                                  |
| ---------------------------------------------------- | --------------------------------------------------------- |
| `--aurora-list-item-padding-block-small` / `-medium` | `--aurora-spacing-extra-small` / `--aurora-spacing-small` |
| `--aurora-list-item-padding-inline`                  | `--aurora-spacing-medium`                                 |
| `--aurora-list-item-gap`                             | `--aurora-spacing-small`                                  |
| `--aurora-list-item-font-size-small` / `-medium`     | `--aurora-font-size-sm` / `--aurora-font-size-md`         |
| `--aurora-list-item-color`                           | `--aurora-color-text`                                     |
| `--aurora-list-item-description-color`               | `--aurora-color-text-muted`                               |
| `--aurora-list-item-hover-background`                | `--aurora-color-surface-muted` (an available link only)   |
| `--aurora-list-item-radius`                          | `--aurora-radius-md`                                      |
| `--aurora-list-item-current-indicator-color`         | `--aurora-color-primary`                                  |
| `--aurora-list-item-current-indicator-thickness`     | `3px` (an inline-start bar)                               |
| `--aurora-list-item-focus-ring-color`                | `--aurora-focus-ring-color`                               |
| `--aurora-list-divider-color`                        | `--aurora-color-border`                                   |
| `--aurora-list-item-transition-duration`             | `--aurora-motion-duration-fast` (the hover background)    |

- **Forced colors.** The link title is `LinkText`, the description and static text `CanvasText`, a disabled title `GrayText`, the current bar `Highlight`, dividers `CanvasText` and the focus ring `Highlight`. The hover background is dropped.
- **Reduced motion.** Under `prefers-reduced-motion: reduce` the hover transition is `0s`. There are no other animations.
- **RTL.** The layout is logical: leading at the inline start, trailing at the inline end, the current bar on the inline-start edge.

## Warnings

Each is logged once per document: `au-list:foreign-child`, `au-list:size`, `au-list-item:no-parent`, `au-list-item:aria-current`, `au-list-item:current` and `au-list-item:interactive-content`.

## Known limits

Not measured yet (Phase 6): screen readers (the list name from the host, the link name and description read twice or once, `aria-current` on a link and on a static `listitem`, the unavailable row), and the stretched overlay, the `has-*` slot detection and `delegatesFocus` in Firefox and WebKit. A button row, a secondary action in a link row and ordered lists are not in v1.
