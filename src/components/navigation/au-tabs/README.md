# au-tabs

A themeable tab set. `au-tabs` owns the selection, the keyboard behavior, the roving `tabindex`, the IDs and ARIA relations between tabs and panels, and an indicator whose geometry it measures. Its items are light-DOM children: [`au-tab`](../au-tab/README.md) (in the `tab` slot) and [`au-tab-panel`](../au-tab-panel/README.md) (in the default slot). It follows the "Grouped components" convention in `docs/COMPONENT_CONVENTIONS.md` and reuses `src/shared/roving-focus/`. Spec: `docs/specs/phase5-step5-tabs.md`.

Tabs select with `aria-selected`. They never carry `href` or `aria-current` and do no routing; link-style navigation is `au-navbar` / `au-nav-link`.

## Usage

```html
<au-tabs aria-label="Package manager" selected="npm">
  <au-tab slot="tab" value="pnpm">pnpm</au-tab>
  <au-tab slot="tab" value="npm">npm</au-tab>
  <au-tab slot="tab" value="bun" disabled>bun</au-tab>
  <au-tab-panel value="pnpm"><pre>pnpm add @re-code/aurora</pre></au-tab-panel>
  <au-tab-panel value="npm"><pre>npm i @re-code/aurora</pre></au-tab-panel>
  <au-tab-panel value="bun"
    ><template><pre>bun add @re-code/aurora</pre></template></au-tab-panel
  >
</au-tabs>
```

**None of the three registers the others. Consumers import all three:**

```ts
import '@re-code/aurora/navigation/au-tabs';
import '@re-code/aurora/navigation/au-tab';
import '@re-code/aurora/navigation/au-tab-panel';
```

Tabs go in the named slot `tab` (write `slot="tab"` yourself, so they land correctly before the elements upgrade and under SSR). Panels go in the default slot. Items must be direct (or slot-forwarded) children: layout wrappers between `au-tabs` and its items are not supported. An `au-tab` in the default slot, or an `au-tab-panel` in the `tab` slot, is ignored with one warning per document (`au-tabs:wrong-slot`; the tab slot is checked first, so the message names the first misplaced item found). Other elements in either slot are ignored silently.

## Properties

| Property / attribute       | Type                     | Default      | Description                                                                                                                                                    |
| -------------------------- | ------------------------ | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selected`                 | `string \| undefined`    | -            | Mutable, reflected. The `value` of the selected tab. Written on user activation, and when blank (see "Selection model").                                       |
| `orientation`              | `horizontal \| vertical` | `horizontal` | Reflected. Changes the arrow keys, the layout and `aria-orientation`. Invalid values fall back to `horizontal` without a warning.                              |
| `activation`               | `manual \| automatic`    | `manual`     | Reflected. Invalid values fall back to `manual` without a warning.                                                                                             |
| `aria-label` (`ariaLabel`) | `string`                 | -            | Not reflected. Rendered on the shadow `[part=tablist]`. `aria-labelledby` is **not supported** in v1: a light-DOM id cannot reach the shadow tablist. Name it. |

## Selection model

The **effective selection** is resolved on every sync:

1. the first tab whose trimmed `value` equals the trimmed `selected`, **even if it is disabled**;
2. else the first tab that is not skipped (disabled, blank or duplicate);
3. else none.

The component **never rewrites a non-blank `selected`** that matches no tab, so a framework can bind `selected="bun"` before the bun tab exists and it takes effect when the tab arrives. There is no warning for a non-matching value. When `selected` is blank (unset, empty or whitespace) and an effective tab exists, the component writes that tab's value into `selected`, so `tabs.selected` is readable. User activation writes `selected`.

A disabled tab that is the requested `selected` stays selected: it shows `aria-selected="true"` and `aria-disabled="true"`, its panel is visible, and the tab stop is the first enabled tab. Disabling the active tab while it loads therefore does not swap the panel.

Removing the selected tab makes the effective selection fall back **without** rewriting `selected` and without an event; adding a tab with that value selects it again. If the focused tab is removed, focus is lost.

## Pairing tabs and panels

A tab and a panel are paired when their trimmed `value` is equal. Order is irrelevant. First wins on duplicates.

- A tab whose value is blank, or equals an earlier tab's value, is **skipped** like a disabled tab (`aria-disabled="true"`, no `tabindex`) and warned once (`au-tabs:blank-value`, `au-tabs:duplicate-value`).
- A tab with no panel works but has no `aria-controls` (`au-tabs:missing-panel`).
- A panel with no tab, or a duplicate panel value after the first, is always hidden and has no `aria-labelledby` (`au-tabs:orphan-panel`).

Each message names the tag and the value, for example `<au-tab value="bun">`. Warnings are logged once per document and key.

## Ownership of attributes

One writer per attribute.

| Element        | Consumer writes                                       | Item renders (`<Host>`)                                                                      | Parent writes                                                             |
| -------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `au-tab`       | `slot="tab"`, `value`, `disabled`, `id` (optional)    | `role`, `aria-selected`                                                                      | `tabindex`, `aria-disabled`, `aria-controls`, `selected`, `id` if missing |
| `au-tab-panel` | `value`, `no-tab-stop`, `id` (optional)               | `role`, `hidden`; the `<slot>` and stamped `<template>` content after first activation (T13) | `active`, `tabindex`, `aria-labelledby`, `id` if missing                  |
| `au-tabs`      | `selected`, `orientation`, `activation`, `aria-label` | -                                                                                            | `selected` (user activation, blank default)                               |

A consumer `id` is never overwritten (use it for docs deep links). A generated id (`aurora-tab-1`, `aurora-tab-panel-1`) is parent-owned. A consumer `tab.selected = true` on an enabled tab selects through the parent (no event); `tab.selected = false` is reverted at the next sync. `panel.active` is parent-owned: do not write it, a write is reverted. Never write `hidden` on a panel.

## Events

`au-tab-change`, a `CustomEvent<AuTabChangeDetail>` dispatched from the `au-tabs` host: `bubbles: true`, `composed: true`, **`cancelable: false`**.

```ts
interface AuTabChangeDetail {
  value: string;
  previousValue: string | null; // null when there was no effective selection
}
```

It fires **only when the user changes the effective selection** (a click, Enter or Space in manual mode, arrows, Home or End in automatic mode), once per interaction. Programmatic `selected` writes, a consumer `tab.selected = true`, slot changes, removal of the selected tab and the blank-value default dispatch nothing. **Before dispatch** the component sets `host.selected` and the new and old tabs' `selected` properties synchronously, so a listener can read `event.target.selected`. The reflected attributes and `aria-selected` render in Stencil's next update; use `detail` or the properties.

**Nested tab sets:** an inner set's `au-tab-change` bubbles through the outer host. Listeners must check `event.target`:

```ts
outer.addEventListener('au-tab-change', (event) => {
  if (event.target !== outer) return; // came from a nested set
});
```

The internal `au-item-update` event sent by items is not public. See `docs/EVENTS.md`.

## Methods

- `setFocus(options?: FocusOptions): Promise<void>` focuses the tab stop (the selected tab, else the first enabled one). It does nothing when no tab is focusable.

## Keyboard

Keys are handled by a delegated `keydown` on the host for the tab that is the event target; a key in a panel or in a nested set is ignored. Alt, Ctrl and Meta are ignored. `loop` and Home/End are on.

- **Tab** enters the tab list once, on the selected tab (or the first enabled one). The next Tab goes to the **active panel** (it has `tabindex="0"`, unless `no-tab-stop`). Shift+Tab returns.
- **Horizontal:** ArrowRight and ArrowLeft move focus (swapped in right-to-left layouts); ArrowUp and ArrowDown do nothing.
- **Vertical:** ArrowDown and ArrowUp move focus; ArrowRight and ArrowLeft do nothing.
- **Home / End** focus the first / last enabled tab. Disabled tabs are skipped everywhere and cannot be focused by Tab or click.
- **Manual (default):** arrows, Home and End move focus only; **Enter or Space selects** the focused tab (Space does not scroll the page). The roving `tabindex="0"` stays on the selected tab, so Tab from an unselected focused tab goes to the next element in DOM order.
- **Automatic:** arrows, Home and End move focus and select. Enter and Space on the selected tab do nothing.
- **Click** on an enabled tab focuses and selects it. Clicking a disabled tab does nothing.

## Panels, focus and lazy content

The active panel has `tabindex="0"` unless it has `no-tab-stop`. The component does not detect focusable content (an `au-button` keeps its focusable control in its shadow root), so a panel that starts with a form control should set `no-tab-stop`.

**Panels are lazy by default; there is no opt-in and no opt-out prop.** A panel renders no `<slot>` until it is first activated, so its light-DOM children are not rendered, not in the accessibility tree and not focusable. After first activation the slot stays, and the panel is only `hidden` when it is inactive: nothing is re-stamped or removed, so form state, scroll position and stamped components survive switching. Activation follows the effective selection, including the fallback.

**Limit:** gating the slot stops rendering, not existence. Plain light-DOM children are still parsed, custom elements in them still upgrade and run `connectedCallback`, and non-lazy images still load. For full deferral (no upgrade, no network) wrap the content in a `<template>` that is the panel's **first element child**: on first activation the panel clones `template.content` into its light DOM right after the template, once.

```html
<au-tab-panel value="bun">
  <template><au-badge>Only created after bun is selected</au-badge></template>
</au-tab-panel>
```

**Upgrade window:** before `au-tab-panel` is defined it has no shadow root, so plain light-DOM content of every panel renders until it upgrades; only `<template>` content is safe in that window. Aurora ships this rule in `dist/styles.css`. If you do not load that stylesheet, add it yourself:

```css
au-tab-panel:not(:defined) {
  display: none;
}
```

**Frameworks** that need full deferral should render the content conditionally from `selected` or `au-tab-change` rather than rely on a `<template>` child: a framework template compiler may append children as real children instead of into `template.content`. (Whether Vue's and Lit's compilers keep a native, inert `<template>` is an open spike, spec Q3.)

## Indicator

The default indicator is a bar (`[part=indicator]`, `aria-hidden`) at the block-end edge of the selected tab (horizontal) or its inline-start edge (vertical). The component **measures** the effective tab relative to the scroll container `[part=nav]` and writes four read-only custom properties on `[part=nav]` (never on the host `style`): `--aurora-tabs-active-inline-start`, `--aurora-tabs-active-block-start`, `--aurora-tabs-active-inline-size` and `--aurora-tabs-active-block-size`, in `px`, logical (in right-to-left layouts inline-start is measured from the right edge), including scroll offsets so they are in the scroll content's coordinates. Slotted content inherits them. They are measured on every sync, synchronously before `au-tab-change`, and by a `ResizeObserver` on `[part=nav]` and every tab. With no effective tab the sizes are `0px` and `[part=nav]` has the class `tabs--no-indicator`. Setting these properties yourself has no effect.

The indicator transitions its position and size with `--aurora-tabs-indicator-transition-duration`, except before the first non-zero measurement (no slide-in from zero on load, or when a hidden nested set becomes visible).

**Custom indicator:** slot your own into `slot="indicator"`. It replaces the default one and is not a child of the tablist. Mark it `aria-hidden="true"`.

```html
<au-tabs aria-label="Sections">
  <span slot="indicator" aria-hidden="true" class="my-indicator"></span>
  ...
</au-tabs>
<style>
  .my-indicator {
    position: absolute;
    inset-inline-start: var(--aurora-tabs-active-inline-start);
    inset-block-start: var(--aurora-tabs-active-block-start);
    inline-size: var(--aurora-tabs-active-inline-size);
    block-size: var(--aurora-tabs-active-block-size);
  }
</style>
```

**Animating with Flux (recipe, no Flux import in Aurora):** set `--aurora-tabs-indicator-transition-duration: 0s`, slot your own indicator, and on `au-tab-change` animate it from the previous tab's rect to the new tab's rect (`detail.previousValue` and `detail.value` identify both). Honor `prefers-reduced-motion` yourself. A Flux-driven indicator inside Aurora is Step 8.

## Overflow

`[part=nav]` scrolls on the inline axis when horizontal tabs overflow, and on the block axis when vertical. Focusing a tab scrolls it into view natively. Scroll buttons and scrolling the selected tab into view on a programmatic change are not provided.

## Slots

- `tab` - `au-tab` elements only.
- default - `au-tab-panel` elements only.
- `indicator` - an optional custom indicator (decorative).

## CSS Shadow Parts

`base`, `nav` (the scroll container), `tablist` (`role="tablist"`), `indicator` (the default bar) and `panels`.

## CSS custom properties

Inputs. Each falls back to the global semantic tokens (`--aurora-color-border`, `-text`, `-text-muted`, `-primary`, `-focus`) and then to a literal.

`--aurora-tabs-gap`, `--aurora-tabs-border`, `--aurora-tabs-border-width`, `--aurora-tabs-indicator-color`, `--aurora-tabs-indicator-thickness`, `--aurora-tabs-indicator-transition-duration`, `--aurora-tabs-focus-ring`.

Read-only outputs on `[part=nav]`: `--aurora-tabs-active-{inline-start,block-start,inline-size,block-size}`.

Tab and panel tokens are listed in the [`au-tab`](../au-tab/README.md) and [`au-tab-panel`](../au-tab-panel/README.md) READMEs. All four themes (default, dark, glass, minimal) work through the global semantic tokens.

## Accessibility

- `role="tablist"` lives in the `au-tabs` shadow root around the tab slot, with the host `aria-label` (and `aria-orientation="vertical"` only when vertical). Each `au-tab` host carries `role="tab"` and `aria-selected`; each panel host carries `role="tabpanel"` and `aria-labelledby` its tab. "n of N" is computed by the browser.
- Selected is not shown by color alone: the indicator bar is the shape cue, plus a heavier font weight. Disabled tabs are skipped and not focusable (this answers Step 2 Q6).
- A host `aria-label` leaves a role-less `generic` node around the tab list, as `au-button` does; axe reports no violation, and Phase 6 checks it with screen readers.
- Under `forced-colors: active` the indicator is `Highlight`, disabled tabs `GrayText`. `prefers-reduced-motion: reduce` sets the indicator and tab transitions to `0s`.
- A tablist name is recommended, not required, and there is no warning when it is missing.

## Non-goals

`href`, `aria-current` or router behavior on tabs; a group-level `disabled`; focusable disabled tabs; closable, reorderable or draggable tabs; scroll buttons; persistence, URL-hash sync or built-in sync across tab sets (use `au-tab-change`); layout wrappers between `au-tabs` and its items; form association; a Flux-driven indicator inside Aurora; `hidden="until-found"`; `aria-labelledby` on the tab list; a cancelable `au-before-tab-change`; an eager (non-lazy) panel option.
