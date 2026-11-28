# au-splitter

A resizable two-pane layout (code and preview, list and detail) with the APG window splitter semantics: a focusable `role="separator"` with a value, keyboard and pointer resizing, RTL support and one `au-splitter-change` event per interaction.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step7-form-action.md`](../../../../docs/specs/phase5-step7-form-action.md), section 7.1.

## Usage

```ts
import '@re-code/aurora/layout/au-splitter';
import {
  SPLITTER_ORIENTATION,
  SPLITTER_DEFAULT_LABEL,
} from '@re-code/aurora/layout/au-splitter/constants';
import type { SplitterOrientation } from '@re-code/aurora/layout/au-splitter/constants';
```

```html
<au-splitter value="40" label="Resize the editor and the preview" style="block-size: 20rem">
  <div slot="start">Editor</div>
  <div slot="end">Preview</div>
</au-splitter>
```

**Orientation describes the panes.** `horizontal` (the default) puts the panes side by side, so the separator is a vertical bar and reports `aria-orientation="vertical"`. `vertical` stacks the panes, so the separator is a horizontal bar and reports `aria-orientation="horizontal"`.

**Size.** The host is `display: block`. A `horizontal` splitter takes its width from the container and its height from the tallest pane. A `vertical` splitter divides its **block size**, so give the host a definite height (a `block-size`, or a flex or grid parent that sizes it); a percentage cannot divide an auto height.

## API

### Properties

| Property / attribute | Type                         | Default        | Reflected | Notes                                                                                                                                                                                             |
| -------------------- | ---------------------------- | -------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orientation`        | `'horizontal' \| 'vertical'` | `'horizontal'` | yes       | The layout of the panes (see above). An unsupported value renders `horizontal` and warns once (`au-splitter:orientation`).                                                                        |
| `value`              | `number`                     | `50`           | no        | The start pane's share of the container's main size, in percent. Mutable: the component writes it while the user resizes. Clamped to `[min, max]`. A non-finite value renders as the default.     |
| `min`                | `number`                     | `0`            | no        | Lowest `value`. A non-finite value means `0`.                                                                                                                                                     |
| `max`                | `number`                     | `100`          | no        | Highest `value`. A non-finite value means `100`. When `min` is above `max` the two are swapped, with one warning (`au-splitter:bounds`).                                                          |
| `step`               | `number`                     | `5`            | no        | The change of one arrow key, in percent. A value that is not a positive number means `5`.                                                                                                         |
| `label`              | `string`                     | `Resize panes` | no        | The separator's `aria-label`. Trimmed; blank falls back to the default (`SPLITTER_DEFAULT_LABEL`). Name the panes (`Resize the editor and the preview`) when the page has more than one splitter. |
| `disabled`           | `boolean`                    | `false`        | yes       | The separator is not focusable (no `tabindex`), has `aria-disabled="true"` and ignores keys and pointer.                                                                                          |

### Slots

| Slot    | Content                                          |
| ------- | ------------------------------------------------ |
| `start` | The first pane (left, or right in RTL; top).     |
| `end`   | The second pane (right, or left in RTL; bottom). |

Each pane scrolls its own overflow and can shrink to nothing. There is no default slot.

### Events

| Event                | Detail              | Bubbles | Composed | Cancelable |
| -------------------- | ------------------- | ------- | -------- | ---------- |
| `au-splitter-change` | `{ value: number }` | yes     | yes      | no         |

**User-only, once per interaction.** It fires once per handled key that changed `value`, and once at `pointerup` when a drag changed it. It never fires per `pointermove` and never for a programmatic write of `value`. Persist the value from it. The panes can be observed with `ResizeObserver` if you need to follow a drag.

### Parts

`base`, `start`, `separator`, `end`. Style `::part(separator)` for the hit area, or use the custom properties below.

### Custom properties

| Property                                | Fallback                                                        |
| --------------------------------------- | --------------------------------------------------------------- |
| `--aurora-splitter-handle-size`         | `2px` (thickness of the visible line)                           |
| `--aurora-splitter-handle-color`        | `--aurora-color-text-muted`                                     |
| `--aurora-splitter-handle-hover-color`  | `--aurora-color-primary`                                        |
| `--aurora-splitter-handle-active-color` | `--aurora-color-primary` (while dragging)                       |
| `--aurora-splitter-hit-size`            | `1.5rem` (24 CSS px, across the separator)                      |
| `--aurora-splitter-focus-ring-color`    | `--aurora-color-focus`                                          |
| `--aurora-splitter-transition-duration` | `120ms` (the handle color; `0s` under `prefers-reduced-motion`) |

## Keyboard

On the focused separator. Each handled key calls `preventDefault()`. Alt, Ctrl and Meta are not handled, so browser shortcuts keep working.

| Key                   | Effect                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------- |
| ArrowLeft, ArrowRight | `horizontal` only. Change `value` by `step` (swapped under `dir="rtl"`).                     |
| ArrowUp, ArrowDown    | `vertical` only. ArrowDown grows the start pane.                                             |
| Home, End             | `min`, `max`.                                                                                |
| Enter                 | Collapses the start pane to `min`. Pressed again, it restores the value before the collapse. |

## Pointer

`pointerdown` with the primary button on the separator captures the pointer and focuses the separator. Each `pointermove` sets `value` from the pointer position against the base's bounding rectangle (mirrored under RTL), clamped to `[min, max]`, **not snapped to `step`** and rounded to 0.1. `pointerup` or `pointercancel` releases the pointer. While dragging, text selection is off on the base. The separator's hit area is at least 24 CSS px across, with a thinner visible line, and the split sits under the middle of the hit area.

## Persistence

The component stores nothing. Keep the value in the event:

```ts
const splitter = document.querySelector('au-splitter');
splitter.value = Number(localStorage.getItem('editor-split') ?? 50);
splitter.addEventListener('au-splitter-change', (event) => {
  localStorage.setItem('editor-split', String(event.detail.value));
});
```

## Accessibility, forced colors and motion

- The separator has `role="separator"`, `tabindex="0"`, `aria-valuenow` (rounded to an integer), `aria-valuemin`, `aria-valuemax`, `aria-orientation`, `aria-controls` (the start pane, inside the same shadow root) and the `aria-label` from `label`.
- The visible line is at least 3:1 against the canvas in all six theme states (asserted in e2e). The focus ring is drawn on the separator.
- Forced colors: the handle is drawn in `ButtonText`, and in `Highlight` while it is focused, hovered or dragged. The handle is a border, because forced colors erase backgrounds.
- Reduced motion: the handle's color transition is `0s`. There is no animated resizing.

## Not supported

More than two panes, nested splitter coordination, collapse buttons, pixel minimums (`min-start`, `min-end` in px), persistence and continuous change events. Phase 6 still has to check the separator's value in screen readers and pointer capture in Firefox and WebKit.
