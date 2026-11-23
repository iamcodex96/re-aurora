# au-nav-group

A group of navigation links inside [`au-sidebar-nav`](../au-sidebar-nav/README.md): a native disclosure (`<details>` and `<summary>`) by default, or an always visible, named section with `non-collapsible`. Groups nest. Spec: `docs/specs/phase5-step5-sidebar-nav.md`.

## Usage

```html
<au-nav-group>
  <span slot="label">Core architecture</span>
  <au-nav-link href="/docs/core/intro">Introduction</au-nav-link>
  <au-nav-group open>
    <span slot="label">Scheduler</span>
    <au-nav-link href="/docs/core/scheduler/frames">Frames</au-nav-link>
  </au-nav-group>
</au-nav-group>

<au-nav-group non-collapsible>
  <span slot="label">Getting started</span>
  <au-nav-link href="/docs/install">Install</au-nav-link>
</au-nav-group>
```

```ts
import '@re-code/aurora/navigation/au-nav-group';
```

It works outside a sidebar as a plain disclosure, but it is documented and supported only inside an `au-sidebar-nav`. Every group needs a name: put an element with `slot="label"` in it, or the group logs one `au-nav-group:missing-label` warning per document.

## Properties

| Property / attribute                 | Type      | Default | Description                                                                                                                              |
| ------------------------------------ | --------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `open`                               | `boolean` | `false` | Mutable, reflected. Synced **from** the native `toggle` event of the `<details>` and rendered **to** it. Ignored when `non-collapsible`. |
| `non-collapsible` (`nonCollapsible`) | `boolean` | `false` | Reflected. Renders `role="group"` named by the label instead of a disclosure. For always visible section titles.                         |

## Ownership of `open`

You and the user (through the summary) own `open`. The parent `au-sidebar-nav` writes `open = true` **only during a reveal of the current link**, and never writes `open = false`.

## Slots and parts

- **Slots:** `label` (required) and default (links and nested groups).
- **Parts:** `group`, `summary` (collapsible only), `label`, `chevron` (collapsible only) and `items`.

## Structure

```html
<!-- collapsible (default) -->
<details part="group" open>
  <summary part="summary">
    <span part="label"><slot name="label"></slot></span>
    <svg part="chevron" aria-hidden="true" focusable="false">…</svg>
  </summary>
  <div part="items"><slot></slot></div>
</details>

<!-- non-collapsible -->
<div part="group" role="group" aria-labelledby="label">
  <div part="label" id="label"><slot name="label"></slot></div>
  <div part="items"><slot></slot></div>
</div>
```

Hierarchy comes from nested groups. Indentation is a guide line (`border-inline-start`) on each group's `items` part plus padding, so it accumulates with nesting and needs no depth counter.

## Keyboard and accessibility

- Enter and Space on the summary toggle the group (native). The summary is a normal Tab stop; the links of a closed group are neither focusable nor in the accessibility tree.
- A collapsible group is exposed as a `group` containing a disclosure triangle with its expanded state. A non-collapsible group is a `group` named by its label.
- The native marker is hidden and replaced by an `aria-hidden` chevron that rotates when open (and points to the inline end when closed, in RTL too).
- Opening and closing is not animated in v1 (a `::details-content` transition is a Step 8 item).
- Find-in-page expands a closed group in Chromium; the toggle is synced to `open`.

## Events

None public. The native `toggle` of the inner `<details>` does not bubble and is not composed, so it does not leave the shadow root (open question: a public group-toggle event to persist expanded groups).

## Theming

`--aurora-nav-group-gap`, `-indent`, `-guide-color`, `-guide-width`, `-label-color`, `-label-font-weight`, `-summary-hover-background`, `-focus-ring` and `-transition-duration`. They fall back to semantic tokens (the guide line uses `--aurora-color-border`; static labels use `--aurora-color-text-muted` with a heavier weight and a smaller uppercase style, not color alone).

- **Forced colors:** the guide line is `CanvasText`; the chevron's stroke is `currentColor` (`ButtonText` on the summary).
- **Reduced motion:** the chevron rotation and summary hover transitions are `0s`.
- **RTL:** logical properties; the chevron rotates by the same angle in both directions.

## Warnings

Once per document: `au-nav-group:missing-label`.
