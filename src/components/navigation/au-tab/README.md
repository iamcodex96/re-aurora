# au-tab

One tab of an [`au-tabs`](../au-tabs/README.md). It is **only supported inside a tab set**, in the `tab` slot: the parent owns the selection, the keyboard behavior, `tabindex`, `aria-disabled`, `aria-controls` and the `id` when missing.

## Usage

```html
<au-tabs aria-label="Package manager">
  <au-tab slot="tab" value="npm">npm</au-tab>
  <au-tab slot="tab" value="pnpm">pnpm</au-tab>
  <au-tab slot="tab" value="bun" disabled>bun</au-tab>
  <au-tab-panel value="npm">...</au-tab-panel>
  ...
</au-tabs>
```

Import all three components; see the [`au-tabs` README](../au-tabs/README.md).

```ts
import '@re-code/aurora/navigation/au-tabs';
import '@re-code/aurora/navigation/au-tab';
import '@re-code/aurora/navigation/au-tab-panel';
```

## Properties

| Property   | Type      | Default | Description                                                                                                                                |
| ---------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `value`    | `string`  | -       | Reflected. Required: it pairs the tab with the panel of the same value. A blank or duplicate value is skipped and warned.                  |
| `disabled` | `boolean` | `false` | Reflected. Consumer-owned; the parent never writes it. A disabled tab is not focusable and not selectable.                                 |
| `selected` | `boolean` | `false` | Mutable, reflected. Written by the parent. Setting `true` on an enabled tab selects it through the parent (no event); `false` is reverted. |

## Slots

The default slot is the label content: text, an `au-icon`, a badge.

## Events

None are public. The tab dispatches the internal `au-item-update` event (bubbling, not composed) when `value`, `disabled` or `selected` changes, so its parent can re-sync. Selection events (`au-tab-change`) come from `au-tabs`.

## Host semantics

- `role="tab"` and `aria-selected="true|false"` are rendered by the tab.
- The tab never renders `tabindex`, `aria-disabled`, `aria-controls` or `id`. The parent writes them: `tabindex="0"` on the single tab stop, `-1` on the other enabled tabs, none on skipped ones; `aria-disabled="true"` on skipped tabs; `aria-controls` to the paired panel's id; and a generated `id` only when the tab has none (a consumer `id` is kept).

## CSS custom properties

Each falls back to the global semantic tokens and then to a literal.

`--aurora-tab-padding-block`, `--aurora-tab-padding-inline`, `--aurora-tab-color`, `--aurora-tab-selected-color`, `--aurora-tab-hover-background`, `--aurora-tab-disabled-opacity`, `--aurora-tab-focus-ring`, `--aurora-tab-transition-duration`.

## CSS Shadow Parts

`content` (the label wrapper).

## Accessibility

- The accessible name comes from the label content.
- The selected tab uses a heavier font weight in addition to the parent's indicator, so selection is not color alone. Disabled tabs use `GrayText` under `forced-colors: active`.
- The focus ring is drawn on the tab host for keyboard focus.
- `prefers-reduced-motion: reduce` sets the tab transition to `0s`.
