# Component catalogue direction

## Reference, not a blueprint

[Semantic UI](https://semantic-ui.com/introduction/getting-started.html) is a north-star reference for the breadth of UI problems a mature library may cover. It helps Aurora avoid an arbitrary or incomplete component catalogue.

It is **not** a component checklist, implementation blueprint, compatibility target, or requirement to reproduce Semantic UI's API, categories, visual language, or behavior. Aurora must critically evaluate every candidate for modern Web Components, accessibility, composition, theming, bundle cost, and developer experience.

The goal is not to match another library's component count. The goal is to cover recurring interface needs well enough that consumers do not need ad hoc, duplicated solutions for common UI behavior.

## Domain map

The following domains are responsibility boundaries. Examples are illustrative coverage areas, not approved components or a delivery commitment.

| Domain         | Problem space                                    | Illustrative examples                                |
| -------------- | ------------------------------------------------ | ---------------------------------------------------- |
| `actions`      | Triggering commands and actions                  | Button, action group                                 |
| `forms`        | Entering, selecting, and validating values       | Input, checkbox, radio, select, switch, slider, form |
| `layout`       | Reusable structural composition                  | Container, stack, grid, divider, spacer              |
| `navigation`   | Moving between destinations or sections          | Breadcrumb, tabs, pagination, menu                   |
| `data-display` | Presenting structured or descriptive information | Card, badge, avatar, list, table, statistic          |
| `feedback`     | Communicating status, progress, and outcomes     | Alert, message, toast, progress, loader, skeleton    |
| `overlays`     | Layered, transient, or focus-managed interaction | Dialog, popover, tooltip, drawer, context menu       |

Some interface patterns can belong to different domains depending on their actual contract. For example, a dropdown that selects a value is a form control; a menu that triggers commands is an action/navigation composition. Choose the domain from responsibility, not from its visual appearance or the name used by another library.

Cross-cutting behaviors such as focus management, visibility observation, or form-value utilities are not automatically separate component domains. Extract them into foundations/shared only when multiple real consumers justify a stable shared contract. The first two Step 8 foundations exist: the clipboard service `copyText` (public, `@re-code/aurora/clipboard`) and the document live-region announcer `announce()` (public as `@re-code/aurora/announcer` since Step 8), both in `src/shared/` (spec `docs/specs/phase5-step6-foundations.md`).

## Implemented data-display components

### `au-card` — implemented

`au-card` is a reusable content surface, not a clickable interaction. It provides `surface`, `outlined`, `elevated`, and `glass` treatments; `none` and all shared spacing presets for padding; and optional `header` and `footer` slots around a default content slot. It deliberately does not impose an ARIA role or heading level: consumers retain control of semantic headings and content. The component is used by the Typography foundation story as its first production showcase. Its padding values reuse the foundations `PADDING` presets.

### `au-badge` — implemented

`au-badge` provides compact `soft`, `solid`, and `outline` labels with neutral, primary, info, success, warning, and danger intents. It is non-interactive and does not add an ARIA role or live-region behavior.

### `au-code-block` — implemented

`au-code-block` shows source code from a string `code` property or from the light DOM (`<pre><code class="language-ts">`, which stays visible before the element upgrades). It owns one normalization of the text (line endings, edge blank lines, common indentation), a native copy button that uses the shared clipboard service and the document live-region announcer (`au-copy` from the host, a polite "Copied" and a status beside the button, so the button's name never changes), optional CSS-counter line numbers that are neither copied nor read, `highlight-lines` rendered as `mark` elements, and a scroll region that is a named, focusable `group` only while it overflows. Highlighting is a JavaScript `highlighter` property that returns flat `{ text, scope }` tokens as data, never HTML; **no highlighter is bundled** (a unit test guards it), a stale or failing run never changes the displayed code, and code beyond 100 000 characters is not highlighted. It uses a native `<button>` and only the `au-icon` primitive, so `src/domains/dependencies.json` is unchanged. Variants compose as `au-tabs` > `au-tab-panel` > `au-code-block`: there is no tabs slot. Theming is `--aurora-code-block-*` properties with fallbacks to existing tokens; no global token was added. Spec: `docs/specs/phase5-step6-code-block.md`.

### `au-avatar` — implemented

`au-avatar` shows a person or entity as an image, else initials, else an icon, in five sizes (24 to 64 px) and two shapes. A named avatar is one `image` node whose name is `label`, whatever is displayed (the `img` always has `alt=""`); `decorative`, or a blank label (which warns once), hides it. Initials come from `initials` or are derived grapheme-safely from the label (`Intl.Segmenter`, code-point fallback). The component owns `image-state` and classifies an image that settled before it listened. It uses only the `au-icon` primitive, so `src/domains/dependencies.json` is unchanged. **`au-avatar-group` is deferred**: the stack and the "+N" overflow are a documented CSS recipe (`initials="+3"` plus a localizable `label`). Spec: `docs/specs/phase5-step6-divider-avatar.md`, Part B.

## Implemented forms components

### `au-textarea` — implemented

`au-textarea` is a form-associated multi-line text control that wraps a native `<textarea>` in Shadow DOM. It reuses the internal form-control helper (`src/shared/form-control/`) shared with `au-input` for form value, constraint validity, reset, state restore and described-by wiring. It adds `rows` (default 3) and `resize` (`none`, `vertical`, `horizontal`, `both`), keeps native `input` events and forwards one composed `change` from the host, and has no slots. Auto-grow and character counters are deliberately out of scope.

### `au-checkbox` — implemented

`au-checkbox` is a form-associated checkbox that wraps a native `<input type="checkbox">` in Shadow DOM, so keyboard, label clicks and the accessibility-tree `checkbox` role (including `mixed`) come from the platform. It supports checked and indeterminate states, submits its `value` (default `on`) only while checked, resets to its initial checked state and restores browser form state. It shares the form-control helper with `au-input` and `au-textarea`. Group semantics and a `readonly` state are deliberately out of scope.

### `au-switch` — implemented

`au-switch` is a form-associated switch with the same model as `au-checkbox`: a native `<input type="checkbox" role="switch">` in Shadow DOM whose on/off state is exposed natively (the component deliberately sets no `aria-checked`). It submits its `value` (default `on`) only while on, resets and restores like the checkbox, and draws a track and thumb that mirror in right-to-left layouts. It has no `indeterminate` state and is a form value, not an immediate action.

### `au-radio-group` and `au-radio` — implemented

`au-radio-group` is a form-associated radio group and `au-radio` is its item. The group owns the value, one roving tab stop, arrow-key selection (all four arrows, wrapping, as native radios) and the form value; each `au-radio` host carries `role="radio"` and `aria-checked` and renders no native input, because native radio grouping cannot work across shadow roots. The group validates `required` itself through `ElementInternals` and dispatches its own `input` and `change` on user selection only. It reuses the form-control helper (with the new `computed` validity input) and the shared `roving-focus` helper, which `au-tabs` will reuse. Consumers import both entrypoints. `au-radio` outside a group, Home/End keys and a `default-value` property are deliberately out of scope.

### `au-segmented-control` and `au-segmented-option` — implemented

`au-segmented-control` is a form-associated compact row of mutually exclusive options (single: a `radiogroup` of `radio` items, the `au-radio-group` contract) or independent toggles (`multiple`: a `group` of `button` items with `aria-pressed`), and `au-segmented-option` is its item. It is admitted in **`forms`** because what differs from `au-radio-group` is real: one connected control with equal segments, a horizontal default, icon-only segments and a multiple mode that a radio group cannot express (roving focus, pressed state and one form value, otherwise rebuilt by hand). It also differs from `au-chip`, which has its own tab stops and no group value. The group owns the value (`value`, or `values` in multiple mode), one roving tab stop, the form value (one `FormData` entry per selected option under `name` in multiple mode) and the validity (`required` is single mode only); the item's `role` and state attribute come from the parent-owned `mode`. Consumers import both entrypoints. **Chip set verdict (SG-D13):** a selection-only chip set that needs one tab stop, a group name or a form value is `au-segmented-control multiple`; `au-chip` is not a supported item. It uses only shared helpers and `warn-once`, so `src/domains/dependencies.json` is unchanged. Spec: `docs/specs/phase5-step7-form-action.md`, section 1. A sliding indicator is Step 8.

### `au-slider` — implemented

`au-slider` is a form-associated single-value range control on a native `<input type="range">` in Shadow DOM, with the `au-input` shell (a native `<label for>`, hint and error), a visible value readout (`show-value`, `aria-hidden`), decorative marks, a `vertical` orientation and a JS-only `formatter` for the readout and `aria-valuetext`. It is admitted in **`forms`** because a native range gives the role, keyboard, `min`, `max` and `step`, but not a styled track fill that works across engines, a readout tied to the value, localized value text, the Aurora label, hint and error shell, or form-control parity (reset, restore, custom invalid). The value is a number sanitized by one pure helper (`sanitizeRangeValue`: midpoint default, clamp, snap to the step from `min` with ties up, never above `max`), so happy-dom and Chromium agree. The native composed `input` reaches the host and the non-composed `change` is forwarded once. It uses only shared helpers and `warn-once`, so `src/domains/dependencies.json` is unchanged. Spec: `docs/specs/phase5-step7-form-action.md`, section 2. A dual-thumb range, snapping to marks, `readonly` and `required` are deliberately out of scope.

### `au-number-input` — implemented

`au-number-input` is a form-associated number field with **visible, named stepper buttons**. Measured against `au-input type="number"`, which already has `min`, `max`, `step`, native `spinbutton` semantics, arrow-key stepping and native validity, it adds only what the native spin buttons lack: touch-sized, themeable, named steppers (the browser's are tiny, unnamed and absent on most touch devices) and the `input` and `change` events that native `stepUp()` and `stepDown()` never dispatch. It is therefore a thin component on a native `<input type="number" inputmode="decimal">` in the `au-input` shell, with the form-control helper and the native input as the constraint target. The two `button`s are `tabindex="-1"` (the arrow keys already step from the input, as in the APG spinbutton), named by `decrement-label` and `increment-label`, at least 24 by 24 CSS px, and a disabled button marks each limit. Stepping is the pure `stepNumber` helper (native `stepUp` rules, no float drift). It uses `au-icon` only, so `src/domains/dependencies.json` is unchanged. **`au-input type="number"` stays the choice when no stepper is wanted**, and the `au-input` README routes stepper needs here. Spec: `docs/specs/phase5-step7-form-action.md`, section 6.1. Locale-formatted display, units inside the field, press-and-hold auto-repeat, wheel stepping and big-number precision are deliberately out of scope.

### `au-field` — implemented

`au-field` is a minimal wrapper for **native and third-party controls only**. Every Aurora form control owns its label, hint and error inside its own shadow root, so a field around one would give it two writers; the remaining need is a consistent layout and the wiring that is easy to get wrong (generated ids, `for`, `aria-describedby`, `aria-invalid`). The shadow DOM is layout only: the label, the control, the hint and the error are the consumer's own slotted elements, so the id references stay in one tree scope. The field writes an `id` only where there is none, `for` on a `<label>` for a labelable control (otherwise `aria-labelledby`, unless the consumer's is kept), and it **owns `aria-describedby` and `aria-invalid` on the control** (the consumer tokens present at the first wiring are kept). It shows a required marker that follows the control. It has no properties, is not form-associated and dispatches no event. With an Aurora control or several controls as children it logs one warning per document and wires nothing or only the first. Spec: `docs/specs/phase5-step7-form-action.md`, section 6.2. Wrapping Aurora controls, fieldsets and groups of controls (use `fieldset` and `legend`), horizontal layouts and validation logic are deliberately out of scope.

### `au-select` — implemented

`au-select` is a form-associated select that wraps a native `<select>` in Shadow DOM, so the picker, keyboard behavior and option semantics stay the browser's. Options are declared as light-DOM `<option>` / `<optgroup>` children and read into descriptors (a `MutationObserver` re-reads them); the host renders no slot and has no `options` property. It reuses the form-control helper unchanged, keeps the native composed `input` event and forwards one `change`. `size` is Aurora density, not the native rows attribute. `multiple`, a `placeholder` property (write `<option value="">Choose…</option>`), a `default-value` property, customizable select and a filterable list (that is `au-combobox`) are deliberately out of scope.

## Implemented navigation components

### `au-tabs`, `au-tab` and `au-tab-panel` — implemented

`au-tabs` is a themeable tab set with two item kinds: `au-tab` (in the `tab` slot) and `au-tab-panel` (in the default slot). The parent owns the selection (`selected`, resolved to the requested tab even when disabled, else the first enabled one, and never rewritten when it matches no tab yet), the roving `tabindex`, the generated ids and the `aria-controls` and `aria-labelledby` pairing by `value`. `role="tablist"` lives in its shadow root with the host `aria-label`. Activation is manual by default (arrows move focus, Enter or Space selects) or `automatic`; `orientation` is `horizontal` or `vertical`, and RTL swaps the horizontal arrows. Disabled tabs are skipped and not focusable (this answers Step 2 Q6). **Panels are lazy with no opt-out**: a panel renders no `<slot>` until it is first selected, and a `<template>` as its first element child is stamped once; after that it stays mounted. The user-only, non-cancelable `au-tab-change` event carries `{ value, previousValue }`. The parent measures the selected tab and writes four read-only `--aurora-tabs-active-*` custom properties on `[part=nav]` for a default or slotted indicator, which also gives a Flux consumer the numbers to animate (no Flux import). All three live in `navigation`, depend only on shared helpers, and `src/domains/dependencies.json` is unchanged. Consumers import all three entrypoints. Contract: `docs/specs/phase5-step5-tabs.md`.

### `au-navbar` and `au-nav-link` — implemented

`au-navbar` is a site header with `brand`, `links` and `actions` slots. It owns a `<nav>` landmark named by the non-ARIA `label` prop (default `Main`; a host `aria-label` is not forwarded), a collapse to a menu button below a breakpoint (`collapse`: `sm` to `xxl`, `always` or `never`; the bar measures its own inline size with a `ResizeObserver` and writes the component-owned `collapsed` attribute), the open panel that overlays the page below the bar, its closing rules (menu button, Escape, link, outside press, focus-out, resize), focus on layout changes and an optional `sticky` position. It is not modal. The `au-navbar-toggle` event is dispatched after every real transition, including programmatic ones (`reason: 'api'`), and is not cancelable. `au-nav-link` renders one native `<a>` in its shadow root through the shared `resolveLinkState` helper (so `au-button` link mode, `au-nav-link` and later `au-breadcrumb-item` share one implementation of the link rules); its host has no role, `aria-current` is consumer-owned and rendered on the inner link only, and the current link shows an indicator bar plus a heavier weight. Navigation is not a composite widget: each link is its own tab stop. Both live in `navigation`, import only shared helpers, and `src/domains/dependencies.json` is unchanged. Consumers import both entrypoints. Contract: `docs/specs/phase5-step5-navbar.md`.

### `au-sidebar-nav` and `au-nav-group` — implemented

`au-sidebar-nav` is a docs sidebar: a shadow `<nav>` named by the non-ARIA `label` prop (default `Sidebar`; a host `aria-label` is not forwarded) that holds `au-nav-group` sections and the shared `au-nav-link` item. A collapsible `au-nav-group` is a native `<details>` and `<summary>` (its reflected `open` is synced from the `toggle` event and rendered to the element); `non-collapsible` renders a named `role="group"` instead. Hierarchy is nested groups, with a guide line and an indent on each group's `items` part, so there is no depth counter and no list semantics on the links. Navigation is not a composite widget: every summary and link is in the Tab order. The parent writes nothing on an `au-nav-link` and writes `open = true` on a group only while it reveals the current link: the first link (DOM order) whose `aria-current` is a supported token. The reveal runs on load and whenever that link's identity changes, opens the closed groups on its path and scrolls only the nearest scroll container, instantly (the shared, domain-internal `navigation/internal/reveal.ts`, which the TOC will reuse), deferring until the sidebar has a size (for example inside a closed `au-dialog`). `revealCurrent()` does it on demand and `no-auto-reveal` turns the automatic reveal off. The sidebar makes no viewport or fixed-position assumptions, so it works as drawer content in an `au-dialog` (README recipe). Both live in `navigation`, import only shared helpers, and `src/domains/dependencies.json` is unchanged. Consumers import `au-sidebar-nav`, `au-nav-group` and `au-nav-link`. Contract: `docs/specs/phase5-step5-sidebar-nav.md`.

### `au-breadcrumb` and `au-breadcrumb-item` — implemented

`au-breadcrumb` is a shadow `<nav>` named by the non-ARIA `label` prop (default `Breadcrumb`; a host `aria-label` is not forwarded) around an ordered list of `au-breadcrumb-item` crumbs. Each item host is a `role="listitem"` (an inner `<li>` does not pass axe) that renders a separator and either one native link (`href`, through the shared `resolveLinkState`) or a non-focusable text crumb for a level without a page. **The last item is the current page and the component writes it:** `current` is parent-owned (`true` on the last item only, reverted on a consumer write), and `aria-current="page"` sits on the inner link, or on the `listitem` host for a current text crumb, which is the only case where an item host carries it. A consumer `aria-current` on an item host is unsupported: it is removed with one warning. The separator is drawn by CSS (`--aurora-breadcrumb-separator`, mirrored in right-to-left layouts) and is silent twice: an empty alternative text after the `content` and `aria-hidden`. The list wraps and never scrolls sideways; `--aurora-breadcrumb-item-max-inline-size` truncates long labels visually while the name stays complete. Navigation is not a composite widget: every link is its own tab stop. Both live in `navigation`, import only shared helpers, and `src/domains/dependencies.json` is unchanged. Consumers import both entrypoints. Contract: `docs/specs/phase5-step5-breadcrumb.md`.

### `au-toc` — implemented

`au-toc` is an in-page "On this page" list. It renders its own `<nav>` (named by the non-ARIA `label` prop, default `On this page`; a host `aria-label` is not forwarded) with a real `ol` / `li` list in its shadow root, from headings it discovers: the element whose id is `for` (else the first `main`, else the document) filtered by `selector` (default `h2, h3`). Ids are never generated: a heading without one is skipped with a warning, and `data-toc-ignore` and `data-toc-label` give the consumer control. Nested levels follow the heading levels, and a `MutationObserver` re-reads the list at most once per frame (`refresh()` does it on demand). With no usable heading the host gets the component-owned `empty` attribute and renders no landmark. The heading being read is `aria-current="location"`, decided by a pure rule over fresh geometry (the last heading at or above the activation line, or the last one that entered the viewport when the page is scrolled to its end); `IntersectionObserver` only triggers it, and without it nothing is ever current. Links are native fragment links: clicks are not intercepted, the browser scrolls and moves the sequential focus starting point, and a click that is not canceled makes its entry current at once and suspends tracking until `scrollend`, so the link does not flicker during a smooth scroll. The component never scrolls the page (smooth scrolling is the page's CSS, honoring reduced motion) and only keeps the current link visible inside its own scroll container, through the shared domain-internal `navigation/internal/reveal.ts`. It lives in `navigation`, imports only shared helpers, and `src/domains/dependencies.json` is unchanged. Contract: `docs/specs/phase5-step5-toc.md`.

## Implemented feedback components

### `au-alert` — implemented

`au-alert` is an inline message with `info`, `success`, `warning` and `danger` variants and an optional dismiss button. The live region is `part="body"` inside the shadow root (`role="status"`, or `role="alert"` for `danger`; the `live` property overrides it, and `live="off"` makes it static), so the dismiss button's name is never read as part of the message. It renders a decorative `au-icon` per variant as the non-color cue, is not form-associated, and never moves focus. Dismissal fires the cancelable `au-before-dismiss` event and then sets the reflected `dismissed` property. Announcement queueing, auto-dismiss and stacking belong to `au-toast`. `au-spinner` and `au-progress` were evaluated in the same step and deferred; the verdict and revisit triggers are in `docs/specs/phase5-step3-feedback.md`.

### `au-toast` and `au-toast-region` — implemented

`au-toast-region` is the per-document outlet for transient notifications, and `au-toast` is one rendered message (icon, optional title, message, optional action, dismiss button). Consumers call `showToast(options)` from `@re-code/aurora/feedback/au-toast/service`: the region owns the FIFO queue (`max-visible`, default 3), dedupe by `key`, the timers (paused by pointer, focus and a hidden page), the announcement of each toast through the document announcer (keyed `au-toast:<id>`, one queue shared with every `announce()` caller), and the placement (six viewport positions). It sits in the top layer through `popover="manual"`, and it moves itself into the topmost modal dialog so toasts keep working while one is open. Dismissal reuses the cancelable `au-before-dismiss` event with `{ reason, id }`. Both live in `feedback`; `src/domains/dependencies.json` is unchanged. Contract: `docs/specs/phase5-step4-toast.md`.

## Implemented overlays components

### `au-dialog` — implemented

`au-dialog` is a themed dialog on the native `<dialog>` element in Shadow DOM. It is modal by default (`showModal()`: top layer, inert background, native Escape and focus restore) and non-modal with the `non-modal` property. It has a reflected `open` property, `show()` and `hide(returnValue?)` methods, `title`, default and `actions` slots, and an optional built-in close button (a native `<button>`, not `au-button`). The cancelable `au-before-close` event fires only for closes the dialog starts (Escape, the close button, a backdrop click with `light-dismiss`); `au-open` and `au-close` fire on every real transition, including programmatic ones. It adds a deterministic initial focus (`autofocus` descendant, then the close button, then the dialog itself) and leaves containment and focus restore to the platform. Its surface is opaque in every theme. Its `placement` property (`center`, `start`, `end`, `top`, `bottom`) turns it into a drawer attached to a viewport edge, as presentation only: the native element, focus, Escape, light dismiss, events and name are unchanged, and there is no separate `au-drawer` tag. Page scroll lock, swipe to close, an alert-dialog variant, a declarative close attribute and a slotted `<form method="dialog">` are deliberately out of scope. The spec is `docs/specs/phase5-step4-overlays.md` (Part B); the drawer is in `docs/specs/phase5-step7-form-action.md`, section 4.

### `au-popover` — implemented

`au-popover` is a non-modal disclosure surface on the Popover API. The host is the `[popover]` element (`popover="auto"`), so it needs no wrapper and has no CSS parts. It is opened by a native `popovertarget` trigger, on a native button or on an `au-button` (which forwards `popovertarget` to its inner button), or by the reflected `open` property and the `show()` and `hide()` methods. The platform provides the top layer, Escape, light dismiss, focus return and the implicit anchor, and the component syncs `open` from the native `beforetoggle`. `au-before-close` is always non-cancelable in v1 and `au-open` and `au-close` come from the native `toggle`. `placement` has eight values with flip. Where CSS anchor positioning is missing, an internal helper positions it. Where the Popover API is missing, it degrades to visible content in flow with one warning. The spec is `docs/specs/phase5-step4-popover-tooltip.md` (Part C).

### `au-tooltip` — implemented

`au-tooltip` is a short plain-text description of a trigger, shown on hover (500 ms) and on keyboard focus, on `popover="hint"` where supported and `popover="manual"` otherwise. The consumer writes `aria-describedby` on the trigger and `for` on the tooltip, and the tooltip only binds listeners and writes nothing on the trigger. It never takes focus and has no events. It is dismissible, hoverable and persistent (WCAG 1.4.13). `au-button` forwards `aria-describedby` to its inner button as an element reference, which is the only supported Aurora trigger in v1. Interactive content belongs in `au-popover`. The spec is `docs/specs/phase5-step4-popover-tooltip.md` (Part C).

### `au-menu` and `au-menu-item` — implemented

`au-menu` is the APG menu button pattern: its own `popover="auto"` host (so it is anchored, in the top layer, and closed by Escape and light dismiss) that carries `role="menu"` and takes focus into an item when it opens. It is admitted in **`overlays`**, not built on `au-popover`, because a menu must move focus, own the arrow keys and typeahead, and close on Tab and on activation, and nesting an `au-popover` in its shadow root would break `popovertarget` scoping. It shares the popover lifecycle with `au-popover` through an internal controller, with no dependency edge. The consumer wires the trigger (`popovertarget` and `aria-haspopup="menu"`) and names the menu (`aria-labelledby` to the trigger, or `aria-label`); the menu only binds ArrowDown and ArrowUp on the trigger. `au-menu-item` is a `menuitem`, `menuitemcheckbox` or `menuitemradio` (`type`, `checked`, `group`, `value`, `disabled`, a `start` and an `end` slot); disabled items stay focusable. The menu dispatches one `au-menu-select` per user activation, plus `au-open` and `au-close` with a reason. Submenus, a menubar and context menus are non-goals. `src/domains/dependencies.json` is unchanged. The spec is `docs/specs/phase5-step7-form-action.md`, section 3.

## Implemented layout components

### `au-container` — implemented

`au-container` provides a token-backed maximum-width wrapper, inline gutters, optional horizontal centering, and block-axis spacing. Its `gutter` and `margin` properties consume the shared `PADDING` and `MARGIN` presets. It does not impose a page landmark; consumers retain semantic ownership of slotted content.

### `au-chip` — implemented

`au-chip` is admitted as a **separate component, not an `au-badge` extension** (a role-less status label would become one or two tab stops). Being honest about the overlap: a selectable-only chip is `au-button` with `aria-pressed` and a static-only chip is `au-badge`; the contract neither covers is **removal** (a second control with its own localized name, a Delete or Backspace policy, a cancelable `au-before-remove` and focus that survives the removal) together with one visual family across static, selectable and removable chips. Selection is component-owned on activation (`au-chip-change`, user-only), removal hides the host through the reflected `removed` state, and the DOM is two sibling native buttons. It uses only the `au-icon` primitive and `warn-once`, so `src/domains/dependencies.json` is unchanged. A chip group, chip input and color intents are deferred. Spec: `docs/specs/phase5-step6-chip.md`.

### `au-accordion` and `au-accordion-item` — implemented

`au-accordion` and `au-accordion-item` are admitted in **`data-display`** because a bare `<details>` cannot give a styled set single mode: the native `name` group does not cross the items' shadow roots (spec spike ADS1), so the parent enforces the same rules as the platform (any opening closes the others, all may be closed, the current or first open item wins at load). Each item is a native `<details>` with a real heading inside its `summary` (`heading-level`, default 3), a disabled state (`aria-disabled` plus click prevention; platform openings such as fragment links are honored), a chevron and a CSS height animation (`::details-content` and `interpolate-size`) that reduced motion switches off. `au-toggle` is the after-event, dispatched from the item on every real transition. A single disclosure with no shared styling stays a bare `<details>`. Spec: `docs/specs/phase5-step6-accordion.md`; Flux-driven animation is Step 8.

### `au-divider` — implemented

### `au-combobox` — implemented

`au-combobox` is a form-associated editable combobox with a popup listbox (ARIA 1.2, list autocomplete with automatic selection), for the API reference search, a command palette and long option lists that need filtering. It was **lifted from "Not now"** (spec decision X7): forms and overlays are green, which was the revisit condition. It is admitted in **`forms`** because composition cannot reproduce its contract: `aria-activedescendant` management with DOM focus kept in the input, the popup lifecycle, polite result announcements through the document announcer and form value parity (a selection, not free text). Options are data (`options`, JS only), filtering is local (`contains`, `starts-with`) or left to the consumer (`none`, the async mode), and the form value is the selected option's `value`. The popup is a `manual` popover anchored to the field with the shared anchored helpers (`src/shared/anchored/`, which moved out of `overlays` for this), with the script positioner as the fallback. It uses only shared helpers and `warn-once`, so `src/domains/dependencies.json` is unchanged. **`au-select` stays the native choice for short, unfiltered lists.** Spec: `docs/specs/phase5-step7-form-action.md`, section 5. Multiple selection, free-text values, option groups, a clear button, a component-owned debounce or fetch and a light-DOM `<option>` source are deliberately out of scope.

**A standalone `au-listbox` is not built (verdict, spec 5.6).** It has no evidence of its own: single selection is `au-radio-group` or `au-segmented-control`, multiple selection is `au-segmented-control multiple` or checkboxes, and a list of commands is `au-menu`. The listbox stays internal to `au-combobox`. Revisit when a persistent, focusable selection list (for example a transfer list) is requested by two consumers.

`au-divider` is admitted **narrowly**: a plain horizontal rule is `<hr>` plus three CSS declarations and stays outside the catalogue, so the component rests on what `<hr>` cannot express. One structure serves every case, a `div` with `role="separator"` holding two decorative border lines and a label span (`<hr>` is void). It supports a **label** (the slotted text names the separator through `aria-labelledby`; the component owns the `labelled` attribute), **vertical** orientation (stretches in a flex row, `aria-orientation` only when vertical), logical **inset** and label **align**, and **`decorative`**, which removes the semantics while visible label text stays readable. The lines are borders so forced colors keep them. It has no dependency, event or method, and imports only `warn-once`. Spec: `docs/specs/phase5-step6-divider-avatar.md`, Part A.

### `au-splitter` — implemented

`au-splitter` is a resizable two-pane layout (code and preview, list and detail) with the APG window splitter semantics. It is admitted in **`layout`** because there is no native equivalent: CSS `resize` has no keyboard, no semantics and no value, and building the pattern by hand means a focusable `role="separator"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-controls`, arrow, Home, End and Enter keys, pointer capture and RTL. The two panes are the `start` and `end` slots in a three-track grid whose middle track is zero-sized, so the split sits under the middle of the 24 CSS px hit area. `value` is the start pane's share in percent (a percentage survives container resizes and needs no measurement), `orientation` names the layout of the panes, and the user-only `au-splitter-change` event fires once per key and once at `pointerup`, never per `pointermove`. It has no dependency and imports only `warn-once` and a pure key helper, so `src/domains/dependencies.json` is unchanged. Spec: `docs/specs/phase5-step7-form-action.md`, section 7.1. More than two panes, nested coordination, collapse buttons, pixel minimums, persistence and continuous change events are deliberately out of scope.

### Theme provider element — not built

A `<au-theme-provider>` would only set one attribute that consumers can already write (`data-aurora-theme` on any element), so it fails "composition first". What is worth sharing is the **mapping and persistence rules** (`system`, the forced light theme on the root, the color-scheme axis of glass and minimal, and storage failures), and those are a framework-neutral module, `applyTheme`, `readTheme` and `restoreTheme` from `@re-code/aurora/theme` (`src/foundations/themes/theme.ts`), plus a `theme-switcher` recipe in the `au-segmented-control` `Usage` story. See `docs/THEMING.md` and spec section 7.2.

## Component admission criteria

Before adding a public component, answer these questions:

1. **Recurring need:** Does it solve a common UI problem across more than one plausible application, rather than a single product's page-specific requirement?
2. **Composition first:** Can consumers compose existing components or native HTML without duplicating meaningful behavior or accessibility logic?
3. **Distinct contract:** Does it need its own public API, state model, events, slots, keyboard behavior, or form semantics?
4. **Accessibility:** Can its accessible name, role, state, focus, keyboard interaction, and assistive-technology behavior be specified and tested?
5. **Theming:** Can its appearance be expressed through semantic/component tokens and CSS parts without imposing a visual theme?
6. **Modularity:** Can it be imported without pulling unrelated domains or integrations that the component does not use into the consumer bundle?
7. **Maintenance value:** Is the value of a shared implementation greater than the API, testing, documentation, and long-term maintenance cost?

A component should be proposed when the answers establish a real reusable abstraction. A visual wrapper around one native element, an application-specific workflow, or a pattern that composes cleanly from existing primitives should generally remain outside the public catalogue.

## Implementation sequence

For each approved candidate:

1. Record the user problem, use cases, non-goals, and alternatives considered.
2. Choose its domain based on responsibility.
3. Define its public contract and accessibility acceptance criteria.
4. Write failing tests before implementation (RED).
5. Implement the smallest behavior that satisfies the contract (GREEN).
6. Refactor while preserving behavior and domain boundaries (REFACTOR).
7. Add Storybook examples, package-entry verification, and browser tests appropriate to the component.

The catalogue is expected to evolve. Candidates can be deferred, combined, replaced by native platform capabilities, or rejected as new evidence emerges.
