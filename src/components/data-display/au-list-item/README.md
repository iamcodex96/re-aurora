# au-list-item

One row of an [`au-list`](../au-list/README.md): a `role="listitem"` host with four slots (title, `leading`, `description`, `trailing`). With an `href` it renders one native link around the title, stretched over the whole row (one tab stop, one focus ring); without one it is a static row. It takes its link rules (`href`, `target`, `rel`, `new-tab-label`, the unavailable link) from the shared Navigation API helper, as `au-nav-link` does.

Status: implemented. The full API (properties, slots, parts, ownership, theming, warnings and the link-row rules) is documented once, in the [`au-list` README](../au-list/README.md), because the two tags are one contract. Spec: [`docs/specs/phase5-step9-list.md`](../../../../docs/specs/phase5-step9-list.md).

```html
<au-list aria-label="Modules">
  <au-list-item href="/lab/springs" current="page">
    Springs
    <span slot="description">Damped harmonic motion</span>
  </au-list-item>
</au-list>
```

- It attaches its shadow root with `delegatesFocus: true`: it has at most one focusable element, the inner link. `item.focus()` reaches the link. A static or disabled row takes no focus, even when a static row holds a slotted control.
- `current` is a prop (not the host `aria-current`) because the host is a `listitem`: the item writes `aria-current` on its link, or on itself when it is static.
- It has no stories of its own: see `Data Display / List`.
