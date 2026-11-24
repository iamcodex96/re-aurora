# Accessibility principles

Accessibility is part of every component's public contract, not an optional theme. Target WCAG 2.2 AA where applicable and combine automated checks with manual verification.

## Required behavior

- Prefer semantic native HTML and native keyboard behavior. Add ARIA only when native semantics do not express the required behavior.
- Every interactive control needs an accessible name, visible focus indication and predictable keyboard operation.
- Do not communicate state by color alone. Do not rely on blur/transparency for contrast or meaning.
- Honor `prefers-reduced-motion`; preserve functionality when animation is reduced.
- Provide opaque fallbacks for reduced transparency and support `forced-colors: active`.
- Maintain logical reading/focus order at narrow widths and high zoom.
- Focus-managing components must document initial focus, containment, Escape behavior, focus restoration, nested behavior and teardown.

## Verification

For each interactive component, test keyboard-only use, focus visibility, accessible name/role/state, disabled/loading behavior, high zoom/reflow, forced colors, light/dark/optional themes, reduced motion, and axe results. Test components that manage modality or complex focus with at least one screen reader before release.

## Initial component notes

- `au-label` renders a native `<label>` only when `for` is provided; the referenced labelable control must be in the same DOM tree scope. Without `for`, it renders inline text intended for composition within a composite control's native label.
- A composite control with an internal Shadow DOM input must own the `<label>` and input relationship inside that same shadow root. Do not rely on a sibling light-DOM `label[for]` to reach into a shadow root.
- `au-button` uses a native `<button>`, defaults to `type="button"`, forwards an optional `aria-label`, and marks its native control busy while loading. The loading indicator is hidden from the accessibility tree while the original slotted label remains available.

- `au-alert` puts its live-region role (`status`, or `alert` for `danger`, with `aria-atomic="true"` and never `aria-live`) on an element inside its shadow root that wraps the icon, title and message; the dismiss button sits outside it. Live regions announce only changes made after they are in the accessibility tree, so an alert present at page load is read in document order and a newly inserted `status` alert is not reliably announced. Reliable announcement of transient messages is the job of `au-toast`. The component never moves focus: consumers move it in the `au-before-dismiss` handler. Screen-reader behavior, especially slotted light-DOM content inside a shadow live region under WebKit and VoiceOver, is checked manually in Phase 6.

### `au-popover` and `au-tooltip` focus and description behavior

- **Popover role.** None on the host: the content supplies semantics (a heading, a form, a list). It is a disclosure, not a menu or a dialog. The invoker gets its `expanded` state and a `details` relation from the platform (`popovertarget`), also through `au-button`, which forwards the attribute to its inner button as an element reference.
- **Popover focus.** `au-popover` adds no focus management. No focus move on open, except to a slotted descendant with `autofocus`. Tab from the invoker enters the popover and Tab past its end leaves to the element after the invoker. Escape and `hide()` with focus inside restore focus to the invoker. Light dismiss leaves focus on the clicked element. A focus move in an `au-close` handler wins.
- **Tooltip and WCAG 1.4.13.** `au-tooltip` is dismissible (Escape), hoverable (a 150 ms grace period lets the pointer move onto it) and persistent (it stays until hover and focus are both gone, or it is dismissed). It shows on hover after 500 ms and on keyboard focus (`:focus-visible`) at once, never takes focus, and is not a Tab stop.
- **Tooltip description.** The consumer writes `aria-describedby` on the trigger (a native element, or an `au-button`, which forwards it as `ariaDescribedByElements`). The description is present whether the tooltip is open or closed. The tooltip never writes an attribute on the trigger. Only `au-button` forwards today, so other Aurora controls are not supported tooltip triggers.
- **Limits.** Touch does not show a tooltip, so essential information must not live only in one. Tooltips on disabled controls are unsupported.
- **Inside a modal `au-dialog`.** A popover or tooltip must be placed inside the dialog's content. One outside it is shown but inert while the modal is open (it cannot be hovered or clicked), which fails WCAG 1.4.13.
- **Verifying it.** Playwright's accessible-description, aria-snapshot and expanded matchers do not see element-reflected relations or invoker-implied state, so the end-to-end suite reads Chromium's accessibility tree through the DevTools protocol (`tests/e2e/helpers/ax.ts`). Screen-reader behavior of the forwarded description and expanded state is checked manually in Phase 6.

### `au-button` states and link mode

- **Toggle, disclosure and current state.** The consumer writes `aria-pressed`, `aria-expanded`, `aria-haspopup`, `aria-controls` and `aria-current` on the host. `au-button` validates them (closed token sets, one warning per document for an unknown value) and renders a copy on its inner control. It never writes them on the host. A disabled or loading button keeps its state, so a disabled toggle still reports `pressed`.
- **Popover invoker.** While `popovertarget` is in effect, `aria-expanded` is not forwarded: the platform owns the invoker's expanded state.
- **Not color alone.** A pressed button shows an inset ring and a mixed one an inset bar, both shape cues that coexist with the outline focus ring. Forced colors use `SelectedItem` and `SelectedItemText` for pressed.
- **Link mode.** A non-blank `href` renders a native `<a>`: one accessible name, one tab stop, one focus ring. Enter activates and Space does not. `target="_blank"` adds a visually hidden localizable text (`(opens in a new tab)`) and an `aria-hidden` icon, and appends the text to a consumer `aria-label`. An unavailable link (`disabled`, `loading` or a disabled fieldset) is `<a role="link" aria-disabled="true">` without `href`: it is announced as a disabled link, and it is not focusable.
- **`aria-current`** is not in Chromium's accessibility tree (CDP has no `current` property), so tests assert the inner attribute and axe.
- **Known artifact.** A host `aria-haspopup`, `aria-controls`, `aria-describedby` or `aria-label` leaves a role-less `generic` node around the inner control. It cannot be removed from the host, and axe reports no violation. Phase 6 checks NVDA with Firefox and Chrome and VoiceOver with Safari for double announcements, which would block release of this contract.
- **Danger contrast.** The danger button's text uses `--aurora-color-danger-contrast`, which is dark on the light danger colors of the dark themes (at least 4.5:1).

### `au-tabs` tab sets

- **Roles and name.** `role="tablist"` is rendered in the `au-tabs` shadow root around the `tab` slot, named by the host `aria-label` (`aria-labelledby` is not supported in v1), with `aria-orientation="vertical"` only when vertical. Each `au-tab` host has `role="tab"` and `aria-selected`; each `au-tab-panel` host has `role="tabpanel"`, named by its tab through `aria-labelledby`. A tablist name is recommended, not required, and there is no warning without one.
- **Manual activation is the default.** Arrow keys, Home and End move focus only; Enter or Space selects (APG recommends this when showing a panel can be slow, which is the lazy case). `activation="automatic"` selects on focus. The roving `tabindex="0"` stays on the selected tab, so Tab from an unselected focused tab goes to the next element in DOM order.
- **Disabled tabs are not focusable.** They are skipped by the arrows, have no `tabindex` and ignore clicks (this answers Step 2 Q6). A disabled tab that is the requested `selected` stays selected, so disabling the active tab while it loads does not swap the panel.
- **Panel tab stop.** The active panel has `tabindex="0"` so Tab from the tab list reaches the content area; `no-tab-stop` removes it for a panel that starts with a form control. Inactive panels are `hidden` and keep `display: none !important`.
- **Lazy panels.** Content of a panel that has never been selected is not rendered and not in the accessibility tree; a `<template>` as the first element child defers creation.
- **Not color alone.** The selected tab has the indicator bar (shape cue) plus a heavier font weight. Forced colors use `Highlight` for the bar and `GrayText` for disabled tabs.
- **Known artifact.** A host `aria-label` leaves a role-less `generic` node around the tab list, as `au-button` does. Chromium's CDP does not expose "n of N" (a tab node lists only `focusable` and `selected`), so tests assert the tablist structure instead. Phase 6 checks NVDA with Firefox and Chrome and VoiceOver with Safari for tab name, selected state, "n of N", panel name and the host-label artifact.

### `au-navbar` and `au-nav-link` navigation

- **Landmark naming.** The `<nav>` is in the `au-navbar` shadow root and is named from the non-ARIA `label` prop (default `Main`, a blank value falls back). A host `aria-label` is not forwarded, because it would leave a role-less `generic` node around the landmark. A page that carries several navigation landmarks needs a distinct name for each: `Main` (navbar), `Sidebar`, `Breadcrumb` and `On this page` are the defaults of the family. `aria-labelledby` is not supported in v1.
- **List semantics.** `au-nav-link` hosts have no role, so a consumer's host `aria-current` is exposed once, on the inner `<a>`. For that reason navbar links are **not exposed as list items** (a host `role="listitem"` would expose `aria-current` twice, and an inner `<li>` per item fails axe `list` and `listitem`). The landmark and the link names carry the navigation. Phase 6 confirms this in screen readers.
- **Not a composite widget.** Site navigation keeps every link in the normal Tab order. There is no roving `tabindex`, no arrow keys and no `menu`, `menubar` or `tree` role (APG "Disclosure navigation").
- **Disclosure.** The menu button is a native `<button>` named by `menu-label`, with `aria-expanded` and `aria-controls="links"`. Chromium exposes the `aria-controls` relation only while its target is not `hidden`. The links sit inside the `<nav>`, so the landmark persists when they are hidden. Brand and actions are outside it.
- **Closing and focus.** The open panel closes on the menu button, Escape (focus goes to the menu button if it was in the panel), a link click (focus is not moved, the router owns it), an outside press, focus leaving the host and a resize to the expanded layout. `focus-out` is required because the panel overlays content, so it must not hide the focused element (WCAG 2.4.11). A layout change never drops focus to `<body>`: into collapsed, focus in the links moves to the menu button; into expanded, focus on the hidden menu button moves to the `<nav>` (`tabindex="-1"`).
- **Not color alone.** The current link has an indicator bar plus a heavier font weight. Forced colors use `Highlight` for the bar (with `forced-color-adjust: none`) and `GrayText` for a disabled link.
- **Unavailable links** are `role="link"` with `aria-disabled="true"`, not focusable, and their click is canceled and stopped.

### `au-sidebar-nav` and `au-nav-group` navigation

- **Landmark.** `au-sidebar-nav` renders a shadow `<nav>` named from the non-ARIA `label` prop (default `Sidebar`; a blank value falls back and a host `aria-label` is not forwarded). A docs page also has `Main`, `Breadcrumb` and `On this page` landmarks, so give a desktop copy and a drawer copy of the sidebar distinct labels; a copy hidden with `display: none` leaves the accessibility tree.
- **Disclosure with native `<details>` and `<summary>`.** A collapsible `au-nav-group` is exposed as a `group` containing a disclosure triangle with its expanded state (measured in Chromium, spike SN-D1). Enter and Space on the summary toggle it; collapsed content is neither in the accessibility tree nor focusable. The native marker is replaced by an `aria-hidden` chevron. A non-collapsible group is a `role="group"` named by its label. Phase 6 checks that a `summary` inside a shadow root is announced as a disclosure in NVDA and VoiceOver; if it is not, it can become a `<button aria-expanded>` behind the same API.
- **No list items, and why.** Links are not exposed as list items: a role on `au-nav-link` would expose a consumer's `aria-current` twice and an inner `<li>` fails axe. Hierarchy comes from nested `group`s.
- **Not a composite widget.** Links and summaries are in the normal Tab order. There are no arrow keys, no roving `tabindex` and no `tree` role.
- **The reveal never scrolls the page.** The current link's groups open and only the nearest scroll container (the consumer's `aside`, or an `au-dialog` body) is scrolled, instantly (so reduced motion is honored by construction). The reveal runs once per identity of the current link, so a group the user closed stays closed.
- **Not color alone.** The current link has an inline-start bar plus a heavier weight; static group titles are smaller, uppercase and heavier. Forced colors use `Highlight` for the bar, `CanvasText` for the guide line and system colors for the chevron and the focus ring.

### `au-breadcrumb` navigation

- **Landmark and list.** `au-breadcrumb` renders a shadow `<nav>` named from the non-ARIA `label` prop (default `Breadcrumb`; a blank value falls back and a host `aria-label` is not forwarded) around an `<ol>`. Each `au-breadcrumb-item` host has `role="listitem"`; an inner `<li>` fails axe, a slotted host with the role passes (spike SN-A2, SN-A4).
- **The separator is silent, twice.** It is drawn by CSS `content` with an empty alternative text (`'/' / ''`), and its element is `aria-hidden="true"`, for engines without the alternative-text syntax. A plain `content: '/'` is read as `StaticText "/"` (SN-S1), so link names never contain it.
- **The last item is the current page, written by the component.** `aria-current="page"` is on the inner link of the last item. A current **text crumb** has no link, so the attribute is on its `listitem` host: a `<span aria-current>` inside a list item is exposed only as an unnamed `generic` node (SN-S3). Whether a screen reader announces it there is inferred (CDP does not show `aria-current`) and is a Phase 6 check. A consumer `aria-current` on an item is unsupported and removed with a warning, so it can never be announced twice.
- **Text crumbs** (no `href`) are not focusable; links are in the normal Tab order and there are no arrow keys.
- **Not color alone.** Links are underlined; the current item has no underline, a heavier weight and the text color. Forced colors use `LinkText` and `CanvasText` and keep the underline.
- **Long trails wrap** (reflow, WCAG 1.4.10) instead of scrolling sideways; truncation by `--aurora-breadcrumb-item-max-inline-size` is visual only, the accessible name stays complete.

### `au-toc` navigation

- **Landmark and list.** `au-toc` renders a shadow `<nav>` named from the non-ARIA `label` prop (default `On this page`; a blank value falls back and a host `aria-label` is not forwarded) with a real `<ol>` of `<li>` links (the items share one shadow root with the list, so list semantics are safe). With no usable heading the host is `display: none` and there is **no empty landmark**.
- **`aria-current="location"`** marks the heading being read, written only by the component on the inner link. It is not exposed in the Chromium accessibility tree through the DevTools protocol, so the Phase 6 screen-reader check covers it. Nothing is current at the top of the page, before a heading has passed the activation line.
- **Native fragment focus.** Links are plain `<a href="#id">` and clicks are not intercepted, so the browser moves the sequential focus starting point to the heading: after a click, Tab continues from the heading, not from the list. Ids are never generated, so deep links stay stable.
- **No page scroll from code.** Smooth scrolling is the page's CSS inside `@media (prefers-reduced-motion: no-preference)`; Aurora's global stylesheet forces `scroll-behavior: auto` under `reduce`, so a click jumps at once. The only scrolling the component does is instant and inside its own scroll container, to keep the current link visible.
- **Not color alone.** The current link has an inline-start bar and a heavier weight. Forced colors use `LinkText`, `CanvasText` and a `Highlight` bar (with `forced-color-adjust: none`); the focus ring is inset so a scroll container does not clip it.

### Icon semantics in composed controls

`au-icon` applies decorative or meaningful semantics to its custom-element host, not only its internal SVG.
Decorative icons receive `aria-hidden="true"` on the host; meaningful icons expose `role="img"` and
`aria-label` on the host while the internal SVG is hidden. This is important when an icon is slotted into
`au-button` or another composite component: the icon must not contribute an unintended accessible name.

### `au-dialog` focus behavior

- **Role and name.** The native `<dialog>` gives `role="dialog"`, and a modal dialog is exposed as modal without `aria-modal`. A non-empty `label` is the `aria-label`; otherwise the `title` slot names it through `aria-labelledby` (inside the same shadow root). With neither, the component warns once.
- **Initial focus.** Applied right after the dialog opens and before `au-open`: the first light-DOM `autofocus` descendant (native focusable elements only; Aurora hosts do not delegate focus yet), else the built-in close button, else the dialog element itself (`tabindex="-1"`, with no ring unless focused from the keyboard).
- **Containment.** In modal mode, the inert background and containment are native (`showModal()`). There is no custom Tab trap; Tab can leave to the browser UI and come back.
- **Escape.** Modal: the native `cancel` event drives it, and the page's `au-before-close` handler may cancel it (a second Escape without user activation cannot be canceled in Chromium). Non-modal: Escape closes only while focus is inside the dialog.
- **Restoration.** The platform restores focus to the element focused before opening, including a button inside another shadow root such as `au-button`. If that element is gone, focus ends on `<body>`. `au-close` fires after the restore, so a focus move in its handler wins.
- **Nesting.** Dialogs stack in the top layer. Escape closes only the topmost, and focus returns to the control inside the outer dialog that opened it.
- **Teardown.** Removing the host while open removes the native dialog from the top layer. `open` stays `true`, and no event fires. When the host reconnects, the dialog is re-shown without events. Focus is lost on removal, so consumers that move an open dialog should focus the trigger in `au-close`.
- **Scrolling body.** The body is the scroll container. While it overflows it becomes a keyboard-focusable region (`tabindex="0"`) so keyboard users can scroll it; it is not a tab stop otherwise.
- **Screen readers.** Name on open, Escape, return focus and nested behavior are checked manually in Phase 6 (NVDA with Firefox and Chrome, VoiceOver with Safari).

### `au-toast` and `au-toast-region` announcements, focus and modal behavior

- **Announcements.** The region's shadow root always contains two visually hidden announcers, `role="status"` and `role="alert"`, each with `aria-atomic="true"` and never `aria-live`, rendered before any toast exists. `danger` toasts use the `alert` one and the others use `status`, unless `live` overrides it. A toast is announced by **writing its text into the announcer**, not by inserting the toast element, and no visible toast carries a live role, so nothing is announced twice. The text is the `announce` option, else the title and message joined (the action and dismiss labels are never read).
- **Delays.** A text is written only after the region has been connected without interruption for 250 ms (so a freshly created or moved region is in the accessibility tree), after clearing the announcer and waiting 100 ms (so an identical text is announced again). Texts in one announcer are at least 500 ms apart, and a write is cleared after 7000 ms. These delays are internal and are checked with screen readers in Phase 6.
- **Landmark and keyboard.** The visible stack is `role="region"` with a localizable label (`Notifications`), hidden while empty. Toasts are in the Tab order at the region's DOM position (the end of `body` for an auto-created region). A toast with an action never times out, and `danger` toasts are persistent by default, because users of assistive technology cannot pause a timer by hovering. Timers also pause while focus is inside the region.
- **Focus.** Toasts never take focus. When the toast that holds focus leaves, focus moves to the dismiss button of the next toast (else the previous one), and when none is left to the element that was focused before focus entered the region, if it is still connected and visible. Otherwise it is left on `<body>`.
- **Under a modal dialog.** A modal dialog makes everything outside it inert, and the top layer does not escape that, so the region **moves itself into the topmost modal dialog** (and back when it closes), which keeps its announcements and actions usable. Inside an `au-dialog` the toasts sit in the Tab order between the close button and the actions. Escape with focus on a toast closes the dialog and does not dismiss the toast. A modal dialog whose host does not slot content into the dialog leaves the toasts inert, with one warning. Assertions about this behavior must read the CDP AX tree and hit-test (see `docs/TESTING.md`, "Toasts under a modal").
- **Non-color cue, forced colors and motion.** The variant icon (`info`, `circle-check`, `triangle-alert`, `octagon-alert`) is always present. In forced colors a toast has a `CanvasText` border, `Canvas` background and `CanvasText` text, with `ButtonText` buttons and a `Highlight` focus outline. Under `prefers-reduced-motion` every transition is `0s`.
- **Screen readers.** Announcement after region creation, a dedupe re-announcement, a `danger` toast and an announcement right after the region moves into a modal `au-dialog` are checked manually in Phase 6.

### `au-divider` separator

- **Roles.** The base is `role="separator"`, with `aria-orientation="vertical"` only when vertical (Chromium reports `orientation` horizontal and vertical, `AC-6.DV8`). A labelled divider is named by its label through `aria-labelledby` (a separator named `Or`). `decorative` removes the role, the orientation and the name: an unlabelled decorative divider is ignored, and a decorative labelled one exposes its text as ordinary `StaticText` (visible text is never silent, WCAG 1.3.1). The lines are `aria-hidden`.
- **Known gap.** Chromium keeps the label's `StaticText` under a labelled separator, so a screen reader may read it twice (spec Q-DV1). The fallback is `aria-hidden="true"` on the label span. Decided in Phase 6 (NVDA with Chrome and Firefox, VoiceOver with Safari).
- **Contrast, forced colors, motion.** The label is at least 4.5:1 on the canvas in the six theme combinations. The line is not text or a control, so 1.4.11 does not bind it (raise `--aurora-divider-color` when it is the only cue). The line border and the label are `CanvasText` in forced colors. There is no transition or animation.

### `au-avatar` image, initials and icon

- **One image node.** A named avatar is `span[role=img][aria-label]` (the trimmed `label`) whichever fallback shows. The inner `img` has `alt=""`, the initials are `aria-hidden` and the icon is decorative, so the name does not change when the image fails (Chromium: one `image` node, no other non-ignored node under it, `AC-6.AV9`, `AC-6.AV10`).
- **Decorative.** `decorative`, or a blank `label`, gives the base `aria-hidden="true"` with no role or name. A blank label without `decorative` also warns once, because a lone avatar without a name is a bug.
- **Contrast and forced colors.** The default background is the opaque canvas and the initials use muted text: at least 4.5:1 in the six theme combinations. In forced colors the base keeps a `CanvasText` border of at least 1px and initials and icon are `CanvasText`.
- **Motion.** The image fades in over at most `--aurora-motion-duration-fast` and not at all under `prefers-reduced-motion: reduce`.
- **Screen readers.** Phase 6 checks that a named avatar is one image with its name and a decorative one is silent, and measures the `image` node in Firefox and WebKit.

### `au-chip` toggle, remove button and focus after removal

- **Two sibling buttons.** The host has no role. A selectable chip renders a native `button` with `aria-pressed` (Chromium: `button`, named by its label, `pressed` false or true, `AC-6.CH13`). A removable chip renders a **sibling** `button` whose name is `"<remove-label> <label>"` through `aria-labelledby="remove-text label"` (a hidden span plus the slotted label, spike CS1), for example `Remove TypeScript`. A button is never nested in another, so axe reports no `nested-interactive`. A static chip is text and has no button or tab stop.
- **State not by color alone.** A selected chip shows a decorative check icon as well as a tinted background and a primary border (WCAG 1.4.1).
- **Keyboard.** Enter and Space activate the focused button. Delete or Backspace on either button of a removable chip starts a removal; Alt, Ctrl, Meta, a repeating key and IME composition are ignored and not prevented.
- **Focus after removal (WCAG 2.4.3).** The chip computes its neighbor before it dispatches `au-before-remove` and moves focus to it after a non-canceled removal, unless the handler moved focus elsewhere. With no neighbor it does not move focus, and the consumer must (for example to the filter input).
- **Target size (WCAG 2.5.8).** The remove button's hit area is at least 24 x 24 CSS px at every size, through a pseudo-element that does not change the chip's height.
- **Contrast, forced colors, motion.** The label is at least 4.5:1 on the opaque chip background, selected or not, in the six theme combinations. In forced colors the chip is `ButtonText` on `ButtonFace`, a selected toggle is `SelectedItem` / `SelectedItemText`, disabled is `GrayText` and focus is `Highlight`. Transitions are `0s` under `prefers-reduced-motion: reduce`.
- **Screen readers.** Phase 6 checks the pressed state, the "Remove <label>" name, Delete or Backspace (browse mode may consume Backspace; the remove button is the primary path) and the focus move, and measures `aria-labelledby` across a slot and the hit area in Firefox and WebKit.

### `au-code-block` code, copy and scroll region

- **Source and reading.** The shadow `pre > code` holds one element per line (`span`, or `mark` for a highlighted line) separated by literal newline text nodes, under `white-space: pre`. The light DOM is never slotted, so the code is not read twice. Highlighted tokens are `span` elements with a `part` and no role: the accessibility tree under `code` holds only `StaticText`, `InlineTextBox` and `mark` (checked in Chromium by `AC-6.CB28`).
- **Line numbers** are CSS counters on `::before`, declared twice: `content: counter(...)` and `content: counter(...) / ""`. The alternative text keeps the numbers out of the accessibility tree in engines that support it (Chromium: no `StaticText` for any number; without the second declaration every number is read). They are `user-select: none` and never copied.
- **Copy button.** A native `<button type="button">` whose name is fixed (`Copy`, or `copy-label`), with `aria-describedby` pointing to the header label when there is one. The feedback must not live inside the name (WCAG 2.5.3 Label in Name, and a changing name could be announced twice), so the status is `aria-hidden` text beside the button and the spoken feedback is one polite `announce()` with the dedupe key `au-code-block:copy`. Only the latest click changes the state or the announcement.
- **Scroll region.** `div[part=scroller]` gets `tabindex="0"`, `role="group"` and an `aria-label` (`label`, else `code-label`) only while the code overflows, so a keyboard user can scroll it (axe `scrollable-region-focusable`, WCAG 2.1.1) and a short block adds no tab stop. A `group`, not a `region`, so many blocks do not become many landmarks. It is measured with a `ResizeObserver` on the scroller and on the code element and keeps the attributes while it has focus (the precedent is the `au-dialog` body).
- **Highlighted lines** are `mark` elements: a screen reader may say "highlighted". The cue is not only color: an inline-start bar stays in forced colors (`Mark` and `MarkText`).
- **Direction.** The code, the gutter and the bar are left to right in an RTL page; the header follows the page.
- **Screen readers.** Phase 6 checks the button name and description, the announcement and that the status adds no second one, the group name, silent line numbers, `mark` verbosity (spec question Q6) and that token spans add nothing (NVDA with Chrome and Firefox, VoiceOver with Safari). Firefox and WebKit measurements of selection copy, the counter alternative text and `ResizeObserver` overflow are Phase 6 items too.

### Document live-region announcer and the clipboard fallback

- **Roles.** `announce()` (internal, `src/shared/live-announcer/`) writes to one per-document region: a visually hidden `div[data-aurora-live-announcer]` whose open shadow root holds exactly `role="status"` (polite) and `role="alert"` (assertive), each with `aria-atomic="true"`. Neither has `aria-live`, and the host has no `aria-hidden`. The shadow root keeps page CSS and framework hydration away from the announcers. The region is created at the first accepted `announce()`, so it is not in the page before then.
- **Delays.** It uses the toast procedure: a text is written after the host has been in place for 250 ms, after clearing it and waiting 100 ms; texts in one queue are at least 500 ms apart; a write is cleared after 7000 ms. A text with a `key` replaces a pending one with the same key, so repeated "Copied" clicks do not pile up.
- **Under a modal.** Content outside the topmost modal dialog is inert and is not announced, so the host moves into the topmost modal dialog (its insertion host, if it passes the flat-tree check) and back to `body` when it closes. The placement is checked before every write and a write waits while the host moves (about 350 ms on the first announcement after a move). A modal whose host does not slot light DOM into its dialog is remembered once, with one warning naming `live-announcer`; announcements there are inert while it is open.
- **Two pairs of announcers.** `au-toast-region` keeps its own two announcers, so a page can have two pairs. The 500 ms interval is not enforced between them, and a toast and an `announce()` written in the same instant may interrupt each other. Moving the region onto `announce()` is a follow-up. `au-alert` never uses the announcer: its body is the live region.
- **Clipboard fallback focus.** When `navigator.clipboard.writeText` is missing or rejected, `copyText()` copies through a hidden `textarea` (`aria-hidden="true"`, `tabindex="-1"`, read-only) that takes focus for an instant and then gives it back, within one task. The element that had focus gets `focusout` and `focusin`, so an open `au-navbar` panel whose copy button is inside it closes with reason `focus-out`. An input's selection is restored; a selection inside a shadow root is not. Inside a modal dialog the textarea is appended to the dialog's insertion host, because a textarea in `body` is inert and the copy would silently fail.
- **Screen readers.** The first text after lazy creation, a keyed re-announcement, an announcement right after a move into a modal `au-dialog`, a toast and an `announce()` at the same moment, and whether the fallback's transient focus is announced are checked manually in Phase 6 (NVDA with Chrome and Firefox, VoiceOver with Safari).
