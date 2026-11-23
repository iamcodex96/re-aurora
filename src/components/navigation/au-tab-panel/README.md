# au-tab-panel

The panel of an [`au-tabs`](../au-tabs/README.md) set, in its **default slot**. It is only supported inside a tab set: the parent owns `active`, `tabindex`, `aria-labelledby` and the `id` when missing.

## Usage

```html
<au-tabs aria-label="Package manager">
  <au-tab slot="tab" value="npm">npm</au-tab>
  <au-tab slot="tab" value="bun">bun</au-tab>
  <au-tab-panel value="npm"><pre>npm i @re-code/aurora</pre></au-tab-panel>
  <au-tab-panel value="bun"
    ><template><pre>bun add @re-code/aurora</pre></template></au-tab-panel
  >
</au-tabs>
```

Import all three components; see the [`au-tabs` README](../au-tabs/README.md).

```ts
import '@re-code/aurora/navigation/au-tabs';
import '@re-code/aurora/navigation/au-tab';
import '@re-code/aurora/navigation/au-tab-panel';
```

## Properties

| Property                    | Type      | Default | Description                                                                                            |
| --------------------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `value`                     | `string`  | -       | Reflected. Pairs the panel with the tab of the same value. A panel without a tab is always hidden.     |
| `active`                    | `boolean` | `false` | Mutable, reflected. **Parent-owned: do not write it.** A consumer write is reverted at the next sync.  |
| `no-tab-stop` (`noTabStop`) | `boolean` | `false` | Reflected. The active panel gets no `tabindex`. Use it when the panel starts with a focusable control. |

## Slots

The default slot is the panel content. **It is rendered only after the panel is first activated** (lazy by default, see below).

## Lazy content

Every panel has a private `activated` state, set the first time `active` becomes `true` and never reset.

- **Before** it is set, the shadow root renders no `<slot>`: the light-DOM children are not slotted, not rendered, not in the accessibility tree and not focusable.
- **On first activation** the panel renders its `<slot>` and, if its **first element child** (whitespace text nodes ignored) is a `<template>`, clones `template.content` into its light DOM right after the template, once.
- **It stays mounted.** After that the slot and any stamped content remain while the panel is inactive (it is only `hidden`); nothing is re-stamped or removed. A `<template>` that is not the first element child is never stamped.

**Limit:** slot gating stops rendering, not existence. Plain light-DOM children are still parsed, custom elements in them still upgrade, and non-lazy images still load. For full deferral wrap the content in a `<template>` that is the first element child. Before the element is defined, plain content renders: Aurora's `dist/styles.css` ships `au-tab-panel:not(:defined) { display: none; }`, and consumers who do not load it should add the same rule.

## Events

None. The panel dispatches the internal `au-item-update` event (bubbling, not composed) when `value` or `active` changes, so its parent can re-sync.

## Host semantics

- `role="tabpanel"` and `hidden` (from `!active`) are rendered by the panel. `:host([hidden]) { display: none !important; }` keeps an inactive panel hidden even if a consumer sets `display` on it. Never write `hidden` yourself.
- The parent writes `tabindex="0"` on the active panel (not with `no-tab-stop`), `aria-labelledby` to the paired tab's id, and a generated `id` only when the panel has none.
- The panel shows a focus ring on `:host(:focus-visible)`.

## CSS custom properties

`--aurora-tab-panel-padding`, `--aurora-tab-panel-focus-ring`.

## CSS Shadow Parts

None: the host is the panel; style it directly.

## Accessibility

- The panel is named by its tab through `aria-labelledby`. Both are light-DOM children of the same host, so the idrefs resolve.
- The active panel is a Tab stop so keyboard users reach its content area from the tab list.
