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

- `au-alert` puts its live-region role (`status`, or `alert` for `danger`, with `aria-atomic="true"` and never `aria-live`) on an element inside its shadow root that wraps the icon, title and message; the dismiss button sits outside it. Live regions announce only changes made after they are in the accessibility tree, so an alert present at page load is read in document order and a newly inserted `status` alert is not reliably announced. Reliable announcement of transient messages is the job of the future `au-toast`. The component never moves focus: consumers move it in the `au-before-dismiss` handler. Screen-reader behavior, especially slotted light-DOM content inside a shadow live region under WebKit and VoiceOver, is checked manually in Phase 6.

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
