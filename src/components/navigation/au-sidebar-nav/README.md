# au-sidebar-nav

A docs sidebar: a `<nav>` landmark that holds [`au-nav-group`](../au-nav-group/README.md) sections and [`au-nav-link`](../au-nav-link/README.md) items. It reveals the current link (opens the groups that hold it and scrolls the nearest scroll container) and can be used as drawer content. Spec: `docs/specs/phase5-step5-sidebar-nav.md` (shared decisions: `docs/specs/phase5-step5-navbar.md`, Part 0).

## Usage

```html
<au-sidebar-nav label="Documentation">
  <au-nav-group non-collapsible>
    <span slot="label">Getting started</span>
    <au-nav-link href="/docs/install">Install</au-nav-link>
  </au-nav-group>
  <au-nav-group>
    <span slot="label">Core architecture</span>
    <au-nav-link href="/docs/core/intro" aria-current="page">Introduction</au-nav-link>
    <au-nav-group>
      <span slot="label">Scheduler</span>
      <au-nav-link href="/docs/core/scheduler/frames">Frames</au-nav-link>
    </au-nav-group>
  </au-nav-group>
</au-sidebar-nav>
```

**No element registers the others. Import all three entrypoints:**

```ts
import '@re-code/aurora/navigation/au-sidebar-nav';
import '@re-code/aurora/navigation/au-nav-group';
import '@re-code/aurora/navigation/au-nav-link';
```

`au-nav-group` works outside a sidebar as a plain disclosure, but it is documented and supported only inside one.

## Properties

| Property / attribute              | Type      | Default   | Description                                                                                   |
| --------------------------------- | --------- | --------- | --------------------------------------------------------------------------------------------- |
| `label`                           | `string`  | `Sidebar` | Not reflected. The accessible name of the `<nav>`. A blank value falls back.                  |
| `no-auto-reveal` (`noAutoReveal`) | `boolean` | `false`   | Reflected. Turns off the automatic reveal of the current link. `revealCurrent()` still works. |

Use **`label`**, not a host `aria-label`: a host `aria-label` is not forwarded (it would leave a role-less `generic` node around the landmark). A docs page also has `Main`, `Breadcrumb` and `On this page` landmarks, so keep the names distinct. If a desktop copy and a drawer copy of the sidebar are shown in one layout, give them distinct `label`s; a copy hidden with `display: none` leaves the accessibility tree.

## Method

`revealCurrent(): Promise<void>` runs the reveal below on demand, even with `no-auto-reveal`. It resolves once the groups are open and the first scroll attempt has run (a scroll deferred because the sidebar has no size yet is not awaited).

## Ownership

One writer per attribute and prop.

| Element          | Consumer writes                                                               | Element renders                           | Parent (`au-sidebar-nav`) writes       |
| ---------------- | ----------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------- |
| `au-nav-link`    | `href`, `target`, `rel`, `new-tab-label`, `aria-current`, `disabled`, content | the inner `<a>`                           | **nothing**                            |
| `au-nav-group`   | `open`, `non-collapsible`, `label` slot, content                              | `<details>`/`<summary>` or `role="group"` | `open = true` **only** during a reveal |
| `au-sidebar-nav` | `label`, `no-auto-reveal`                                                     | `<nav aria-label>`                        | -                                      |

`aria-current` is yours (or your router's): the sidebar never writes it and never infers the current page from the URL.

## Reveal of the current link

- The **current link** is the **first** of the sidebar's own links (DOM order) whose `aria-current` is a supported token (`page`, `step`, `location`, `date`, `time`, `true`). Links of a nested `au-sidebar-nav` belong to the nested one.
- **Trigger:** on the first sync after load, and whenever the **identity** of the current link changes (a different element, or none to some). Updates that keep the same current link do **not** reveal again, so a user who closes the group holding the current link keeps it closed.
- **Action**, unless `no-auto-reveal` is set: (1) set `open = true` on every collapsible group between the link and the host that is closed; (2) after the next animation frame, scroll the **nearest scroll-container ancestor only** (nearest-edge alignment, instant) so the link is visible. The page never scrolls.
- **Deferred:** if the sidebar has no size when the reveal runs (for example inside a closed `au-dialog`), the scroll waits for the first `ResizeObserver` callback with a non-zero size.
- The scroll container is the consumer's: an `aside` with `overflow: auto`, or the body of an `au-dialog`. The sidebar has no `overflow`, no `position: fixed` or `sticky`, and no `vh` or `dvh` units of its own.

Without `ResizeObserver` or `MutationObserver` (SSR, old runtimes) nothing throws: groups open on load and on `au-item-update`, and the scroll step is skipped when it cannot be deferred.

## As drawer content (`au-dialog placement="start"`)

The supported drawer is [`au-dialog`](../../overlays/au-dialog/README.md) with `placement="start"` (there is no `au-drawer` tag). The sidebar makes no viewport or fixed-position assumptions and no document-level ids, so it works in any container. Name the drawer with `label`, and close it when a link is activated:

```html
<au-dialog id="nav-drawer" placement="start" label="Navigation" light-dismiss>
  <au-sidebar-nav label="Drawer navigation">…</au-sidebar-nav>
</au-dialog>
```

```ts
const drawer = document.getElementById('nav-drawer');
drawer.addEventListener('click', (event) => {
  const activated = event
    .composedPath()
    .some((node) => node instanceof HTMLAnchorElement && node.hasAttribute('href'));
  if (activated) void drawer.hide();
});
```

- The current link is revealed inside the drawer body when the drawer first shows it (a deferred reveal), even when its group is closed and far down the list. The sidebar is not inert inside a modal dialog, and the page does not scroll.
- If the page also shows a desktop sidebar, give the drawer copy a different `label` (axe reports `landmark-unique` otherwise) and different ids (`duplicate-id`). A copy hidden with `display: none` leaves the accessibility tree.
- The drawer closes with `au-close` and `reason: 'api'` when `hide()` is called from the link listener.
- For the scroll lock of a modal drawer, see the "Recipes" section of the `au-dialog` README.

## Router recipe

Links fire a native, composed, cancelable `click`. Take over plain left clicks and leave the browser alone for everything else:

```ts
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('au-nav-link[href]');
  if (!link || event.defaultPrevented) return;
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  const target = link.getAttribute('target');
  if (modified || event.button !== 0 || (target && target !== '_self')) return;
  event.preventDefault();
  router.push(link.getAttribute('href') ?? '/');
});
```

## Slots, parts, events

- **Slot:** default (`au-nav-group` and `au-nav-link`).
- **Parts:** `nav`, `items`.
- **Events:** none of its own in v1. Native `click` on the links. The native `toggle` of a group's `<details>` does not leave the group's shadow root.

## Keyboard and accessibility

- Not a composite widget: links and group summaries are in the normal Tab order. No arrow keys, no roving `tabindex`, no `tree` role. Enter or Space on a summary toggles its group.
- The landmark is `navigation` named by `label`. Groups are `group`s; collapsed content is not in the accessibility tree and cannot take focus.
- Links are **not exposed as list items**, so a consumer's `aria-current` is read once, on the inner link.
- The current link has an indicator bar and a heavier weight, not color alone.

## Theming

Custom properties: `--aurora-sidebar-nav-gap`, `-padding`, `-color`, `-background`. The sidebar sets the private `--_aurora-nav-link-*` context properties on `[part=nav]`, so links stack vertically with an inline-start indicator. They fall back to semantic Aurora tokens, so default, dark, glass and minimal work without per-theme entries. Surfaces are opaque. Forced colors and reduced motion are handled (see [`au-nav-group`](../au-nav-group/README.md)). Logical properties throughout, so RTL needs no change.

## Limits

- No `tree` role, arrow keys or type-ahead; no group header that is also a link; no height animation (Step 8); no inference of the current link from the URL; no persisted group state and no public group-toggle event (v1); no built-in drawer (use `au-dialog placement`), scroll lock or fixed positioning.
- Before upgrade, an `au-nav-link` shows its text but no link (tracked for the prerender/hydration item).
