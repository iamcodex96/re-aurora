# au-chip

A compact pill for a **value**: a filter, a tag or a selected facet. A chip is static, selectable (`aria-pressed`) or removable, and a row that mixes the three looks like one set.

**Chip or badge?** A status label that nobody activates (`Published`, `Failed`) is [`au-badge`](../au-badge/README.md). Use `au-chip` when the value is selected, removed or part of a filter row.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step6-chip.md`](../../../../docs/specs/phase5-step6-chip.md).

## Usage

```ts
import '@re-code/aurora/data-display/au-chip';
import {
  CHIP_SIZE,
  CHIP_VARIANT,
  CHIP_REMOVE_REASON,
  CHIP_DEFAULT_REMOVE_LABEL,
} from '@re-code/aurora/data-display/au-chip/constants';
import type {
  AuChipChangeDetail,
  AuChipBeforeRemoveDetail,
  ChipSize,
  ChipVariant,
  ChipRemoveReason,
} from '@re-code/aurora/data-display/au-chip/constants';
```

```html
<au-chip>Draft</au-chip>
<au-chip selectable>Rust</au-chip>
<au-chip removable>TypeScript</au-chip>
<au-chip selectable selected removable size="small" variant="outline">Go</au-chip>
```

## API

### Properties

| Property / attribute           | Type                  | Default    | Reflected | Notes                                                 |
| ------------------------------ | --------------------- | ---------- | --------- | ----------------------------------------------------- |
| `selectable`                   | `boolean`             | `false`    | yes       | Renders the toggle button.                            |
| `selected`                     | `boolean`             | `false`    | yes       | Mutable. Ignored, silently, unless `selectable`.      |
| `removable`                    | `boolean`             | `false`    | yes       | Renders the remove button.                            |
| `removed`                      | `boolean`             | `false`    | yes       | Mutable. Hides the host.                              |
| `disabled`                     | `boolean`             | `false`    | yes       | Disables both buttons. A static chip only dims.       |
| `removeLabel` / `remove-label` | `string`              | `'Remove'` | no        | Trimmed; blank falls back to `Remove`.                |
| `size`                         | `'small' \| 'medium'` | `'medium'` | yes       | An unsupported value renders `medium` and warns once. |
| `variant`                      | `'soft' \| 'outline'` | `'soft'`   | yes       | An unsupported value renders `soft` and warns once.   |

There are no methods.

### Slots

| Slot      | Content                                                           |
| --------- | ----------------------------------------------------------------- |
| (default) | The label: plain text or phrasing content, **never interactive**. |
| `start`   | A leading decorative icon, or an `au-avatar` with `decorative`.   |

### Events

Both follow the [event conventions](../../../../docs/EVENTS.md). The native `click` of either button also reaches the host, retargeted.

| Event              | When                                                             | `detail`                                    | Flags                             |
| ------------------ | ---------------------------------------------------------------- | ------------------------------------------- | --------------------------------- |
| `au-chip-change`   | After a user activation of the toggle button flipped `selected`. | `{ selected: boolean }`                     | bubbles, composed, not cancelable |
| `au-before-remove` | Before a user removal (remove button, or Delete or Backspace).   | `{ reason: 'remove-button' \| 'keyboard' }` | bubbles, composed, **cancelable** |

### Parts

`base`, `button`, `content`, `check`, `start`, `label`, `remove-button`.

### Custom properties

| Property                                    | Fallback                                                                                                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--aurora-chip-background`                  | `soft`: `color-mix(in srgb, var(--aurora-color-text) 10%, var(--aurora-color-canvas))`; `outline`: `--aurora-color-canvas` (both opaque in every theme) |
| `--aurora-chip-color`                       | `--aurora-color-text`                                                                                                                                   |
| `--aurora-chip-border-color`                | `--aurora-color-border` (the `outline` variant; `soft` has no border)                                                                                   |
| `--aurora-chip-radius`                      | `--aurora-radius-pill`                                                                                                                                  |
| `--aurora-chip-font-size-small` / `-medium` | `--aurora-font-size-xs` / `--aurora-font-size-sm`                                                                                                       |
| `--aurora-chip-selected-background`         | `color-mix(in srgb, var(--aurora-color-primary) 12%, var(--aurora-color-canvas))`                                                                       |
| `--aurora-chip-selected-color`              | `--aurora-color-text`                                                                                                                                   |
| `--aurora-chip-selected-border-color`       | `--aurora-color-primary`                                                                                                                                |
| `--aurora-chip-remove-hover-background`     | `color-mix(in srgb, var(--aurora-color-text) 10%, transparent)`                                                                                         |
| `--aurora-chip-focus-ring-color`            | `--aurora-color-focus`                                                                                                                                  |
| `--aurora-chip-transition-duration`         | `--aurora-motion-duration-fast`                                                                                                                         |

## Selection

`selected` is **component-owned on activation**, like a checkbox's `checked`: a click (or Enter or Space) on the toggle flips `selected` and **then** dispatches `au-chip-change` with the new value. The consumer may also write `selected` at any time; that dispatches nothing. Frameworks bind `selected` and listen to `au-chip-change`:

```html
<!-- Vue -->
<au-chip selectable :selected="active" @au-chip-change="active = $event.detail.selected"
  >Rust</au-chip
>
```

```ts
// Lit
html`<au-chip
  selectable
  .selected=${active}
  @au-chip-change=${(e: CustomEvent) => (active = e.detail.selected)}
  >Rust</au-chip
>`;
```

A selected chip shows a check icon as well as a tinted background and a primary border, so the state is not color alone.

## Removal

A user removal (the remove button, or Delete or Backspace on either button) dispatches the cancelable `au-before-remove`. If it is not canceled, the chip sets `removed`, which hides the host at once (no animation). Setting `removed` from code dispatches nothing, and `removed = false` shows the chip again. There is no after-event and the chip never deletes its own element.

**Framework pattern: update your data in the `au-before-remove` handler and do not cancel.** The re-render then removes the element. Cancel only to veto, for example to ask for confirmation.

```html
<ul role="list" aria-label="Active filters">
  <li><au-chip removable>TypeScript</au-chip></li>
  <li><au-chip removable selectable selected>Rust</au-chip></li>
</ul>
<script type="module">
  document.querySelector('ul').addEventListener('au-before-remove', (event) => {
    const chip = event.target;
    removeFilter(chip.textContent.trim());
    // Remove the whole list item, so the list size stays right.
    queueMicrotask(() => chip.closest('li')?.remove());
  });
</script>
```

In list markup, remove the `li` too: a hidden chip inside a kept `li` leaves an empty list item, so the list announces the wrong count.

### Focus after removal

Removing the focused control would drop focus to `<body>`. Before it dispatches `au-before-remove`, the chip records whether focus is inside it and computes a **neighbor**: the next chip of its set in DOM order, else the previous one, that is connected, not `removed`, not `disabled`, displayed and has a button. The set is the `au-chip` children of the chip's parent element, or, when the parent is an `li`, the `au-chip` children of the sibling `li` elements of that list. After a non-canceled dispatch, if focus is still inside the chip or has fallen to `body` (your handler removed the element), the chip focuses the neighbor's control of the same kind (its remove button, or else its toggle). If your handler moved focus elsewhere, that wins. **With no neighbor the chip does not move focus**: move it in the handler, for example to the filter input.

## Keyboard and nesting

- Each chip's buttons are ordinary tab stops (no roving focus, no `listbox`). Enter and Space activate the focused button.
- **Delete** or **Backspace** on either button of a removable chip starts a removal (`reason: 'keyboard'`). Alt, Ctrl and Meta, a held key (`event.repeat`) and IME composition are ignored, so holding the key never walks along the row.
- The DOM is two **sibling** native buttons inside a non-interactive wrapper, never nested. Do not put `au-chip` inside a `button`, `a` or `summary`, and do not slot interactive content into it. When a chip must be a link, use `au-button` link mode or a native link.

## Localization

`remove-label` is the verb of the remove button's name, which reads `<verb> <label>` through `aria-labelledby` (for example "Remove TypeScript"). The word order is verb first, so languages that put the verb last read it awkwardly; a `{label}` template is an open question in the spec (Q2). A removable chip with no label text logs one `au-chip:missing-label` warning per document and the name is the verb alone.

## Accessibility, forced colors, reduced motion, RTL

- The host has no role. A selectable chip is a `button` with `aria-pressed`; a removable chip's remove button has its own name. A static chip is text and not focusable. A disabled chip's buttons are natively disabled.
- The remove button's hit area is at least 24 x 24 CSS px at every size (WCAG 2.5.8): its box is smaller so the chip keeps its height, and a pseudo-element extends the hit area.
- The label is at least 4.5:1 on the chip background, selected or not, in the six theme combinations.
- Forced colors: the chip is `ButtonText` on `ButtonFace`; a selected toggle is `SelectedItem` / `SelectedItemText` with its check; disabled is `GrayText`; focus is `Highlight`.
- Under `prefers-reduced-motion: reduce` every transition is `0s`. Removal has no animation.
- The layout is logical: the check and the start slot sit at the inline start, the remove button at the inline end.
- Recommended markup: `<ul role="list" aria-label="Filters">` with one `li` per chip.

## Chip row or segmented control

Both look like a row of small choices, so route by behavior:

- A set of **selection-only** chips that needs **one tab stop**, a **group name** or a **form value** is [`au-segmented-control`](../../forms/au-segmented-control/README.md) with `multiple` (toggle semantics, arrow-key navigation, `values`, one `FormData` entry per selected option). `au-chip` is **not** a supported item of that control: the chip's inner native toggle button is its own tab stop and would fight the roving tabindex.
- A row that **mixes removable and static pills**, or wraps freely as a list of independent filters, stays a list of `au-chip`. Each chip keeps its own tab stop, its own `au-chip-change` and its `au-before-remove`.

The visual family differs (connected segments against free pills). That is accepted: this section routes by behavior. See `docs/specs/phase5-step7-form-action.md`, SG-D13.

## Known limits and Phase 6 checks

- There is no chip group (no roving focus, no group semantics) and no chip input; a grouped single or multi selection is a later toggle group.
- No color intents in v1; `--aurora-chip-*` covers custom colors. A status is `au-badge`.
- Not yet measured: screen readers (NVDA with Chrome and Firefox, VoiceOver with Safari) for the pressed state, the "Remove <label>" name, Delete or Backspace (browse mode can consume Backspace; the remove button is the primary path) and the focus move; `aria-labelledby` across a slot and the hit area in Firefox and WebKit.
