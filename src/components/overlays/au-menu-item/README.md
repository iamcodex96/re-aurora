# au-menu-item

One command, checkbox or radio choice of an [`au-menu`](../au-menu/README.md). It is only supported inside a menu: the menu discovers its items, owns activation and focus, and writes the attributes listed under "Ownership". The item renders its `role` and `aria-checked` from `type` and `checked`.

## Usage

**The menu does not register its items; import both entrypoints:**

```ts
import '@re-code/aurora/overlays/au-menu';
import '@re-code/aurora/overlays/au-menu-item';
```

```html
<au-menu id="view" aria-labelledby="view-trigger">
  <au-menu-item value="rename"
    ><au-icon slot="start" icon="pencil" decorative></au-icon>Rename</au-menu-item
  >
  <au-menu-item type="checkbox" value="grid" checked>Grid</au-menu-item>
  <au-menu-item type="radio" group="sort" value="asc" checked>Ascending</au-menu-item>
  <au-menu-item type="radio" group="sort" value="desc">Descending</au-menu-item>
  <au-menu-item value="delete" disabled>Delete <span slot="end">Del</span></au-menu-item>
</au-menu>
```

## Properties

| Property   | Type                              | Default | Reflected | Description                                                                                                                                       |
| ---------- | --------------------------------- | ------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`     | `'item' \| 'checkbox' \| 'radio'` | `item`  | yes       | The role is `menuitem`, `menuitemcheckbox` or `menuitemradio`. An unsupported value renders as `item` and logs one warning per document.          |
| `value`    | `string`                          | -       | no        | Reported by `au-menu-select`. Defaults to the trimmed text of the item's default slot.                                                            |
| `checked`  | `boolean`                         | `false` | yes       | State of a `checkbox` or `radio` item. The menu writes it on user activation. A consumer write dispatches nothing and does not touch other items. |
| `group`    | `string`                          | `''`    | no        | Radio exclusivity scope inside one menu: activating a radio item clears every other radio item with the same `group`.                             |
| `disabled` | `boolean`                         | `false` | yes       | The item stays focusable (APG), takes part in arrows and typeahead and cannot be activated. The menu writes `aria-disabled` from it.              |

## Slots

- default: the label. Phrasing content, never interactive.
- `start`: a decorative icon before the label.
- `end`: decorative trailing content, for example a shortcut hint.

## CSS Shadow Parts

| Part    | Description                                                                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check` | The check indicator of a checkable item (an icon for a checkbox, a dot for a radio). Visible only when checked, so the state is not shown by color alone. |
| `start` | The wrapper of the `start` slot.                                                                                                                          |
| `label` | The wrapper of the default slot.                                                                                                                          |
| `end`   | The wrapper of the `end` slot.                                                                                                                            |

## Ownership

Each attribute has exactly one writer.

| Written by | On the item host                                                  |
| ---------- | ----------------------------------------------------------------- |
| Item       | `role`, `aria-checked` (checkable items), and its reflected props |
| Menu       | `tabindex="-1"`, `aria-disabled`, and `checked` on activation     |

Consumers do not write `tabindex` or `aria-disabled` on an item. The item dispatches the internal `au-item-update` event when `type`, `value`, `disabled` or `checked` change, and the menu re-syncs.
