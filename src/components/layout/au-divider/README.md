# au-divider

A separator between groups of content: horizontal or vertical, with an optional label, an inset for list dividers and a decorative mode.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step6-divider-avatar.md`](../../../../docs/specs/phase5-step6-divider-avatar.md), Part A.

## Usage

```ts
import '@re-code/aurora/layout/au-divider';
import {
  DIVIDER_ORIENTATION,
  DIVIDER_INSET,
  DIVIDER_ALIGN,
} from '@re-code/aurora/layout/au-divider/constants';
import type {
  DividerOrientation,
  DividerInset,
  DividerAlign,
} from '@re-code/aurora/layout/au-divider/constants';
```

```html
<au-divider></au-divider>
<au-divider>Or continue with</au-divider>
<au-divider orientation="vertical"></au-divider>
```

**When a bare `<hr>` is enough.** A plain horizontal rule is `<hr>` plus three CSS declarations, and the catalogue keeps presentation-only wrappers out. Use `<hr>` for that. Use `au-divider` for what `<hr>` cannot express: a **label** (an `<hr>` is void), a **vertical** rule that stretches in a flex row and reports `aria-orientation`, an **inset** that mirrors in RTL, and one consistent rule across an app.

## API

### Properties

| Property / attribute | Type                                      | Default        | Reflected | Notes                                                                                          |
| -------------------- | ----------------------------------------- | -------------- | --------- | ---------------------------------------------------------------------------------------------- |
| `orientation`        | `'horizontal' \| 'vertical'`              | `'horizontal'` | yes       | An unsupported value renders `horizontal` and warns once (`au-divider:orientation`).           |
| `decorative`         | `boolean`                                 | `false`        | yes       | Removes the separator semantics. See "Semantic versus decorative".                             |
| `inset`              | `'start' \| 'end' \| 'both' \| undefined` | `undefined`    | yes       | Shortens the line. An unsupported value (including `none`) means no inset and warns once.      |
| `align`              | `'start' \| 'center' \| 'end'`            | `'center'`     | yes       | Label position. Ignored when unlabelled. An unsupported value renders `center` and warns once. |

**Owned attribute.** `labelled` is set on the host while the default slot has an element or non-whitespace text. It is component-owned: do not write it. It is re-measured on `slotchange`.

**Slot.** The default slot is the label. It is plain text; interactive content in it is not supported.

**Events and methods.** None.

### Parts

`base`, `line`, `line-start`, `line-end`, `label`. The two lines have `part="line line-start"` and `part="line line-end"`.

### Custom properties

| Property                           | Fallback                                           |
| ---------------------------------- | -------------------------------------------------- |
| `--aurora-divider-color`           | `--aurora-color-border`                            |
| `--aurora-divider-thickness`       | `1px`                                              |
| `--aurora-divider-style`           | `solid`                                            |
| `--aurora-divider-inset`           | `--aurora-spacing-medium`                          |
| `--aurora-divider-spacing`         | `0` (block margin; inline margin when vertical)    |
| `--aurora-divider-label-color`     | `--aurora-color-text-muted`                        |
| `--aurora-divider-label-font-size` | `--aurora-font-size-sm`                            |
| `--aurora-divider-label-gap`       | `--aurora-spacing-small` (between label and lines) |

## Semantic versus decorative

By default the base is `role="separator"`. A labelled divider is named by its label (`aria-labelledby`), and a vertical one adds `aria-orientation="vertical"` (horizontal is the default, so it is never written).

Set `decorative` for lists, menus and cards whose structure is already conveyed: the base then has no role, no orientation and no name, and an unlabelled decorative divider exposes nothing. **Visible label text is never hidden**: a decorative labelled divider keeps its label as ordinary text, because text the user can see must not be silent. The lines are always `aria-hidden`.

## Vertical dividers

`orientation="vertical"` is `display: inline-flex` with `align-self: stretch` and `min-block-size: 1em`: it fills the height of a flex row, and is one `1em` tall inside running text. Add `--aurora-divider-spacing` for inline margin.

## Labels, alignment, inset and RTL

- The label sits between two lines. `align="start"` removes the line before the label (so the label is at the inline start), `align="end"` the line after it.
- `inset` shortens the line by `--aurora-divider-inset` at the inline start, end or both (on the block axis when vertical): the usual divider aligned with text after an avatar.
- Inset and alignment are logical, so they mirror under `dir="rtl"`.
- The lines are borders (`border-block-start`, or `border-inline-start` when vertical), never backgrounds.

## Accessibility, forced colors and contrast

- The label is text: muted text on the canvas is at least 4.5:1 in all six theme combinations (asserted in e2e).
- The line is not text and not a control, so WCAG 1.4.11 does not bind it and the default border color stays. **If a divider is the only cue between two groups, raise `--aurora-divider-color`.**
- Forced colors: the line border and the label compute to `CanvasText`; the border width stays.
- The divider has no transition and no animation in any mode.

## Known limits and Phase 6 checks

- Chromium keeps the label's `StaticText` under a labelled separator (spike DS3). A screen reader may read the text twice (spec Q-DV1). If it does, the fallback is `aria-hidden="true"` on the label span; the `aria-labelledby` name still resolves. Decide after the Phase 6 screen-reader check (NVDA with Chrome and Firefox, VoiceOver with Safari).
- Phase 6 also checks that a separator is announced, that a vertical one reports its orientation, and Firefox and WebKit separator naming.
- No resizable splitter (`role="separator"` with a value is `au-splitter`), no spacer, no dashed presets (use `--aurora-divider-style`).
