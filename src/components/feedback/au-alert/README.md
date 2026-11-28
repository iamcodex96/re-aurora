# au-alert

An inline message that tells the user about the status or outcome of something on the page: information, success, a warning or an error. It sits in the document flow and can be dismissed. It is not a toast, a banner queue or a dialog.

Status: implemented. Acceptance criteria, decisions and tasks: [`docs/specs/phase5-step3-feedback.md`](../../../../docs/specs/phase5-step3-feedback.md).

## Usage

```ts
import '@re-code/aurora/feedback/au-alert';
import { ALERT_VARIANT, ALERT_LIVE } from '@re-code/aurora/feedback/au-alert/constants';
```

```html
<au-alert variant="success">
  <span slot="title">Profile saved</span>
  Your changes are visible to your team.
</au-alert>

<au-alert variant="danger" dismissible dismiss-label="Close error">
  <span slot="title">Payment failed</span>
  The card was declined. Try another card.
</au-alert>

<!-- A static callout that is part of the page content, not an announcement -->
<au-alert variant="warning" live="off">This action cannot be undone.</au-alert>
```

Framework templates should bind the constants, for example `:variant="ALERT_VARIANT.danger"` in Vue.

## Properties

| Property / attribute             | Type                                    | Default   | Reflected | Description                                                                                                                                                                                                                                        |
| -------------------------------- | --------------------------------------- | --------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`                        | `info \| success \| warning \| danger`  | `info`    | yes       | Intent. Sets the colors, the default icon and the default live-region role. Invalid values render as `info`.                                                                                                                                       |
| `live`                           | `polite \| assertive \| off` (or unset) | unset     | yes       | Overrides the live-region role. When unset or invalid, the variant decides (see the table below).                                                                                                                                                  |
| `dismissible`                    | `boolean`                               | `false`   | yes       | Renders a dismiss button.                                                                                                                                                                                                                          |
| `dismiss-label` (`dismissLabel`) | `string`                                | `Dismiss` | no        | Accessible name of the dismiss button. Trimmed. An empty or whitespace value falls back to `Dismiss`. Set it to localize.                                                                                                                          |
| `dismissed`                      | `boolean`                               | `false`   | yes       | When true, the alert is hidden with `:host([dismissed]) { display: none !important }`. It leaves the accessibility tree, and consumer `display` rules or utilities on the host cannot show it again. Set by the dismiss button or by the consumer. |

Constants (`au-alert.constants.ts`, published at `./feedback/au-alert/constants`):

- `ALERT_VARIANT` = `{ info, success, warning, danger }`, plus the plural alias `ALERT_VARIANTS`. The values come from the foundations `COLOR` constants, as in `au-badge`.
- `ALERT_LIVE` = `{ polite, assertive, off }`.
- `ALERT_DEFAULT_DISMISS_LABEL` = `'Dismiss'`.
- Guards `isAlertVariant` and `isAlertLive`, and the derived `AlertVariant` and `AlertLive` types.

Runtime validation follows the conventions. The component never rewrites a consumer's attribute. An invalid value stays reflected as written, and rendering uses the fallback.

## Live-region contract

The live region is the `part="body"` element inside the shadow root. It wraps the icon, the title slot and the default slot. The dismiss button is a sibling **outside** the region, so its name is never read as part of the message. The host carries no role and no ARIA attributes; they stay the consumer's.

### Role by variant

| Variant   | Default role    | Politeness (implicit) |
| --------- | --------------- | --------------------- |
| `info`    | `role="status"` | polite                |
| `success` | `role="status"` | polite                |
| `warning` | `role="status"` | polite                |
| `danger`  | `role="alert"`  | assertive             |

| `live`      | Role on `part="body"`       |
| ----------- | --------------------------- |
| unset       | the variant default (above) |
| `polite`    | `status`                    |
| `assertive` | `alert`                     |
| `off`       | none (not a live region)    |

**Why `warning` is polite.** An assertive announcement interrupts whatever the user is listening to. Aurora keeps that for errors, the one case where carrying on without hearing the message usually fails. Most warnings are advisory. A time-critical warning, such as a session that is about to expire, opts in with `live="assertive"`.

**Attributes.** The region gets its role and an explicit `aria-atomic="true"`, so a change anywhere in the title or message reads the whole message. `aria-live` is **never** rendered: the role already implies it, and some screen reader and browser pairs announce twice when both are present. With `live="off"`, the region has neither a role nor `aria-atomic`.

### When announcements happen

Live regions only announce changes made after the region is in the accessibility tree. `au-alert` does not work around this, and it is not an announcement service.

| Situation                                                                              | What assistive technology does                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alert present in the initial page (server-rendered or in the first render of the view) | Not announced. It is read in document order, like any content. This is intended: a page load is not an event.                                                                                                                            |
| Alert inserted later with its content already in place                                 | `role="alert"`: announced on insertion by mainstream screen readers (best effort, not guaranteed by the platform). `role="status"`: **not reliably announced**.                                                                          |
| Content of a connected alert changes (title or message text added, removed or edited)  | Announced at the region's politeness, as a whole message (`aria-atomic`).                                                                                                                                                                |
| `variant` or `live` changes on a connected alert                                       | The role updates. This is **not** an announcement trigger; some pairs say nothing. To announce, change the content.                                                                                                                      |
| Alert shown again after `dismissed` goes back to `false`                               | Counts as a new insertion (same rules as row 2).                                                                                                                                                                                         |
| Before the custom element upgrades                                                     | The role only exists from the component's first render. Content that was in place before then counts as an insertion when the role appears. Do not rely on announcements for alerts that are in the page before the Aurora module loads. |

Patterns:

- **Announce a polite message:** keep an empty `au-alert` connected (see "Empty state") and set its content when the message arrives.

### Empty state

When both the `title` slot and the default slot have no assigned content, the alert is **empty**:

- `[part="alert"]` paints nothing: no border, no padding and no background.
- The icon and the dismiss button are not displayed.
- `[part="body"]` stays rendered (not `display: none`), so the live region stays in the accessibility tree and announces content that is added later.

Emptiness is computed on first render and again on every `slotchange`. Whitespace-only text does not count as content.

- **Announce an error:** insert a `variant="danger"` alert, or change the content of a connected one.
- **Static callout that should never interrupt:** `live="off"`.
- **Queued, transient messages that must always be announced:** not this component. They belong to `au-toast` (roadmap Step 4), which owns a global queue and a live region that is always connected.

## Slots

| Slot    | Description                                                                                                                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title` | Optional short heading text. The consumer chooses the element, for example a `<strong>` or an `<h2>` at the right outline level, because `au-alert` imposes no heading level. When the slot is empty, its wrapper is not displayed. |
| default | The message.                                                                                                                                                                                                                        |
| `icon`  | Replaces the default variant icon. The fallback is a decorative `au-icon`. There is deliberately no way to remove the icon, because it is the cue that does not rely on color.                                                      |

Slotted content stays in the light DOM. Links and buttons in the message are allowed and keep their native keyboard behavior.

## Events

| Event               | Detail | Bubbles | Composed | Cancelable | When                                                                                                                                                |
| ------------------- | ------ | ------: | -------: | ---------: | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `au-before-dismiss` | none   |     yes |      yes |        yes | The user activates the dismiss button (click, Enter or Space). It fires synchronously **before** the alert hides, while the button still has focus. |

- If no listener calls `preventDefault()`, the component sets `dismissed = true` right after the event.
- If `preventDefault()` is called, nothing changes: the alert stays visible and focus stays on the button. Use this to animate out first, or to let framework state remove the element.
- Setting `dismissed` from code dispatches nothing.
- `event.target` outside the shadow tree is the `<au-alert>` host.
- Naming follows the `au-before-<action>` rule for cancelable pre-action events (see `docs/EVENTS.md`). `au-toast` reuses `au-before-dismiss`.

```ts
alert.addEventListener('au-before-dismiss', () => {
  // Move focus before the alert hides, or focus is lost.
  document.querySelector<HTMLElement>('#messages-heading')?.focus();
});
```

The native `click` from the inner dismiss button is composed and still reaches the host. Listen to `au-before-dismiss` rather than `click`.

## Focus and keyboard

- The alert has **no** tab stop of its own. Only the dismiss button (when `dismissible`) and any interactive slotted content are tabbable, in DOM order.
- The dismiss button is a native `<button type="button">`: Enter and Space activate it.
- **After dismissal, the component never moves focus.** Hiding a focused button sends focus to `<body>`. Consumers must move focus in the `au-before-dismiss` handler, usually to the heading or control the message relates to. Focus moved there survives the hide.
- No Escape handling. The alert is not modal and usually not focused, so a document-level Escape listener would clash with dialogs and other components.
- The alert never takes focus when it appears. If a message needs focus, for example an error summary at the top of a form, the consumer focuses a heading inside it.

## CSS parts

| Part      | Element                                                         |
| --------- | --------------------------------------------------------------- |
| `alert`   | Outer container (surface, border, layout).                      |
| `body`    | The live region: icon, title and message.                       |
| `icon`    | Wrapper of the `icon` slot / default icon.                      |
| `content` | Wrapper of title and message.                                   |
| `title`   | Wrapper of the `title` slot.                                    |
| `message` | Wrapper of the default slot.                                    |
| `dismiss` | The native dismiss `<button>` (only rendered when dismissible). |

## CSS custom properties

Shared: `--aurora-alert-radius`, `--aurora-alert-padding`, `--aurora-alert-gap`, `--aurora-alert-border-width`, `--aurora-alert-font-family`, `--aurora-alert-font-size`, `--aurora-alert-title-font-weight`, `--aurora-alert-color` (message text, default `--aurora-color-text`), `--aurora-alert-focus-color` (default `--aurora-color-focus`), `--aurora-alert-transition-duration`.

Per variant (`{variant}` = `info`, `success`, `warning`, `danger`): `--aurora-alert-{variant}-background`, `--aurora-alert-{variant}-border`, `--aurora-alert-{variant}-icon-color`.

Defaults follow `au-badge`:

- The success, warning and danger accents derive from `--aurora-color-success`, `--aurora-color-warning` and `--aurora-color-danger`, mixed toward `var(--aurora-color-surface)` for the background and the border. They are not mixed toward `transparent`: page content must not show through the message.
- The info accent is the global `--aurora-color-info` token (every theme defines it), the same one `au-badge` uses; `#205a9a` is only the fallback outside the themes.
- Message text uses `--aurora-color-text` in every variant, never the accent color, so contrast does not depend on the variant.

## Theming, forced colors and motion

- **Themes:** works under default, dark, glass and minimal with no theme-specific component code. Text keeps WCAG AA contrast against the tinted background in each theme. The proof is axe `color-contrast` for every variant in every theme (AC-3.A29). The glass surface token may itself be translucent, so contrast is verified, not assumed.
- **Not color alone:** each variant has its own icon shape: `info` → `info`, `success` → `circle-check`, `warning` → `triangle-alert`, `danger` → `octagon-alert`, the Lucide icons of those names, which are core icons that load with no setup. Wording is the consumer's job: the title or message should state the nature of the message (for example "Error: …").
- **Forced colors:** background `Canvas`, border and icon `CanvasText`, text `CanvasText`. The dismiss button uses `ButtonText`, with a `Highlight` focus outline. Variants stay distinct by icon shape.
- **Reduced motion:** the alert has no enter or exit animation. The dismiss button's hover and focus transitions are `0s` under `prefers-reduced-motion: reduce`.
- **RTL:** layout uses logical properties. The icon sits at inline-start and the dismiss button at inline-end.

## Composition and dependencies

- Renders `au-icon` (primitives layer) through its tag. No import of `au-icon` internals is needed. Stencil's `dist-custom-elements` output defines `au-icon` when `au-alert` is imported. `au-alert` is the first component that renders `au-icon` internally.
- `src/domains/dependencies.json` does **not** change. Primitives are not a product domain, and `check-architecture.mjs` exempts them (it would reject a `feedback -> primitives` entry as an unknown domain). The dismiss control is a native `<button>`, not `au-button`, so there is no `feedback -> actions` edge either. This also avoids nesting a form-associated element.
- Not form-associated.

## Non-goals

- Announcement queueing, timed auto-dismiss, stacking or positioning. These belong to `au-toast`.
- Guaranteed announcement of a newly inserted polite message.
- Escape to dismiss, and moving focus automatically on dismiss or on appearance.
- Enter and exit animations.
- An `open` property, or writing the host's `hidden` attribute.
- A way to remove the icon, and a `closable` alias.
- Action buttons as an API. Put buttons or links in the default slot.
- Page-level banners with landmark roles.
