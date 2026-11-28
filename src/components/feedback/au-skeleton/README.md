# au-skeleton

A decorative **placeholder** for content that is still loading: text bars, a circle or a rectangle, with a shimmer that is static under reduced motion. It is hidden from assistive technology; the loading semantics belong to your region (`aria-busy`) and to a message through `announce()`.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step9-skeleton.md`](../../../../docs/specs/phase5-step9-skeleton.md).

**It is not a loading state for components that own one.** `au-button` keeps its own `loading` state, and every component keeps the states that belong to it. Use `au-skeleton` for content you render yourself (a feed, a card, a table, a lazy route). It was admitted narrowly: one rectangle is a CSS class, and the component exists for what a class cannot give as one contract (`lines` with a shorter last line, three shapes tied to the radius tokens, an enforced `aria-hidden`, one reduced-motion and forced-colors policy, one validation warning).

## Usage

```ts
// In the app shell, eagerly: not in the lazy chunk the skeleton stands in for (see "Before the element upgrades").
import '@re-code/aurora/feedback/au-skeleton';
import {
  SKELETON_SHAPE,
  SKELETON_ANIMATION,
  SKELETON_MAX_LINES,
  normalizeSkeletonLines,
} from '@re-code/aurora/feedback/au-skeleton/constants';
import type {
  SkeletonShape,
  SkeletonAnimation,
} from '@re-code/aurora/feedback/au-skeleton/constants';
```

```html
<au-skeleton shape="text" lines="3"></au-skeleton>
<au-skeleton shape="circle"></au-skeleton>
<au-skeleton shape="rect" style="--aurora-skeleton-block-size: 8rem"></au-skeleton>
```

## API

### Properties

| Property / attribute | Type                           | Default     | Reflected | Notes                                                                                                                       |
| -------------------- | ------------------------------ | ----------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| `shape`              | `'text' \| 'circle' \| 'rect'` | `'text'`    | yes       | An unsupported value renders `text`, warns once (`au-skeleton:shape`) and the attribute is left as written.                 |
| `lines`              | `number`                       | `1`         | no        | `text` only; an integer from 1 to 20 (fractions are floored). Invalid renders one line, above 20 renders twenty; both warn. |
| `animation`          | `'shimmer' \| 'none'`          | `'shimmer'` | yes       | An unsupported value renders `shimmer` and warns once. Reduced motion is always static, whatever the value.                 |

**Slots:** none (slotted content would be hidden too). **Events:** none. **Methods:** none. **Component-owned attribute:** `aria-hidden="true"` on the host, written after every render. A consumer value written between renders stays until the next render; do not write it (documented misuse). The component never sets a role and never sets `aria-busy` anywhere. **Do not put a `role` on the host** (`status`, `progressbar` or any other): the component does not remove it, and it turns the placeholder into an empty live region or an unnamed widget.

With `lines` above 1, every line is full width except the last, which is `--aurora-skeleton-last-line-inline-size` (`60%`). `lines` is ignored (and never warns) for `circle` and `rect`.

### Parts

`base` (the wrapper; for `circle` and `rect` it is also the painted box), `line` (each bar of a `text` skeleton), `line-last` (the last of several lines, which also has `line`).

### Custom properties

| Property                                  | Fallback                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| `--aurora-skeleton-background`            | `color-mix(in srgb, var(--aurora-color-text) 10%, var(--aurora-color-canvas))`   |
| `--aurora-skeleton-highlight`             | `color-mix(in srgb, var(--aurora-color-canvas) 60%, transparent)`                |
| `--aurora-skeleton-animation-duration`    | `1.5s`                                                                           |
| `--aurora-skeleton-radius`                | `text`: `--aurora-radius-sm`; `rect`: `--aurora-radius-md`; `circle`: always 50% |
| `--aurora-skeleton-line-block-size`       | `0.875em`                                                                        |
| `--aurora-skeleton-line-gap`              | `0.5em`                                                                          |
| `--aurora-skeleton-last-line-inline-size` | `60%`                                                                            |
| `--aurora-skeleton-inline-size`           | `100%`                                                                           |
| `--aurora-skeleton-block-size`            | `6rem` (`rect`)                                                                  |
| `--aurora-skeleton-size`                  | `2.5rem` (`circle`, the `au-avatar` medium size)                                 |

The host is `display: block`; a `circle` host is `inline-size: fit-content`. Sizes are layout, so they are custom properties, not props.

## The loading pattern (read this first)

The skeleton is invisible to assistive technology. **You own the loading semantics**, always in this shape:

```html
<section aria-labelledby="feed-title" aria-busy="true">
  <h2 id="feed-title">Latest runs</h2>
  <au-skeleton shape="text" lines="3"></au-skeleton>
</section>
<script type="module">
  import { announce } from '@re-code/aurora/announcer';
  announce('Loading latest runs…'); // polite, once
  // When the data arrives: replace the skeletons, then
  // section.setAttribute('aria-busy', 'false'); announce('Latest runs loaded');
</script>
```

1. Put `aria-busy="true"` on the **region being replaced**, not on the skeleton and not on `body`. Set it to `false` (or remove it) in the same task that inserts the real content.
2. Announce "loading" and "loaded" **once each** through `announce()` (one document queue). Do **not** wrap the region or a progress readout in a hand-built `role="status" aria-live="polite"`: each text change is then announced, and a role plus `aria-live` double-announces in some pairs.
3. Some screen readers suppress a status text inside an `aria-busy` region until the region is no longer busy: keep any visible status text **outside** the busy region.
4. Never put a skeleton inside an interactive element (`button`, `a`, `summary`) and never make it focusable. Move focus only to real content once it exists.
5. A visible "Loading…" text is still recommended for long waits: a skeleton alone is a visual-only cue.
6. A visually hidden class for status text is the consumer's own until the shared utility lands (Phase 2). The skeleton itself needs none.

## Before the element upgrades

A skeleton is most needed during first paint, and an undefined custom element paints nothing. `styles.css` therefore ships one rule, `au-skeleton:not(:defined)`, which draws a static, one-line bar (whatever `lines` says) until the element is defined. **Import `au-skeleton` in the app shell, eagerly**, not in the lazy chunk it stands in for; with `@re-code/aurora/styles.css` loaded, the first paint is the static bar and the upgrade swaps in the real lines.

## Theming, forced colors and reduced motion

- **Colors** are opaque in every theme: the base is the `au-chip` `soft` mix (1.20:1 to 1.31:1 against the canvas in the six themes). It is decorative, so WCAG 1.4.11 does not apply, and it has no text.
- **Reduced motion:** under `prefers-reduced-motion: reduce` every bar is static (`animation: none`, no highlight), written explicitly in the component. The duration is `--aurora-skeleton-animation-duration`, not a motion token: the motion tokens go to `0ms` and an infinite 0ms animation is not static.
- **Forced colors:** backgrounds are forced to `Canvas`, so each bar gets `1px solid GrayText`, `Canvas` and no animation: a visible outline stays.
- **Right to left:** the last line is shortened at the inline end and the shimmer travels from inline start to inline end.

## Known limits

- Screen readers were not run: that a region with `aria-busy="true"` and skeletons is silent in browse mode and that the `announce()` texts are spoken once are Phase 6 checks, as are Firefox and WebKit for the RTL shimmer direction, the `color-mix` colors and the `:not(:defined)` rule.
- No `pulse` animation, no shimmer synchronized across instances, no wrapper that swaps skeleton and content, no `aria-busy` management, and the pre-upgrade bar is always one line.
