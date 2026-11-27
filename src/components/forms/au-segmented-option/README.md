# au-segmented-option

One segment of an [`au-segmented-control`](../au-segmented-control/README.md). It is only supported inside a group: the group discovers its options, owns the selection and writes the attributes listed under "Ownership". The option renders its `role` and state attribute from `mode` and `selected`. It follows the "Grouped components" convention in `docs/COMPONENT_CONVENTIONS.md`.

## Usage

```html
<au-segmented-control label="View">
  <au-segmented-option value="list" label="List"></au-segmented-option>
  <au-segmented-option value="grid"><strong>Grid</strong></au-segmented-option>
  <au-segmented-option value="board" aria-label="Board">
    <au-icon slot="start" icon="kanban" decorative></au-icon>
  </au-segmented-option>
</au-segmented-control>
```

**The group does not register the option; import both entrypoints:**

```ts
import '@re-code/aurora/forms/au-segmented-control';
import '@re-code/aurora/forms/au-segmented-option';
```

## Properties

| Property   | Type                  | Default | Reflected | Description                                                                          |
| ---------- | --------------------- | ------- | --------- | ------------------------------------------------------------------------------------ |
| `value`    | `string`              | `on`    | yes       | Value the group takes when this option is selected.                                  |
| `label`    | `string`              | -       | no        | Label text, used when the default slot is empty.                                     |
| `disabled` | `boolean`             | `false` | yes       | Excludes the option from selection and navigation. Owned by the consumer.            |
| `selected` | `boolean`             | `false` | yes       | Mutable. Written by the group; a consumer write selects or clears through the group. |
| `mode`     | `'radio' \| 'toggle'` | `radio` | no        | **Parent-owned. Do not set it.** The group writes it from its `multiple` attribute.  |

## Slots

- default: the label content. When it is empty, `label` is shown.
- `start`: a decorative icon placed before the label.

## CSS Shadow Parts

`content`, `start` and `label`. The shadow structure is `<span part="content"><span part="start"><slot name="start"></slot></span><span part="label"><slot>label</slot></span></span>`.

## Ownership

| Written by | On the host                                                                                                                            |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Option     | `role` (`radio` or `button`), `aria-checked` (radio mode) or `aria-pressed` (toggle mode), `value`, `disabled`, `selected` (reflected) |
| Group      | `tabindex`, `aria-disabled`, `selected`, `mode`                                                                                        |

`aria-disabled` is `option.disabled || group disabled`; the option's own `disabled` is never changed by the group.

## Accessibility

- The name is the content (default slot) or `label` when the slot is empty. An **icon-only** option needs an `aria-label` on its host (the host carries the role, so the attribute is valid there). An option with no name logs one warning per document (`au-segmented-option:missing-label`).
- The `start` slot is decorative: do not put the only name there.
- The option emits `au-item-update` (internal, not part of the public contract) when `value`, `disabled`, `selected` or `mode` change, and the group re-syncs on it.

## Non-goals

An option outside a group, a hint per option, links as options, and `au-chip` content (see "Chip row or segmented control" in the group README).
