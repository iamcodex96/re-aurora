# au-avatar

A person or entity picture with a fallback chain: the image, else initials, else an icon. A named avatar is **one `image` with the label as its name**; a decorative one is hidden.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step6-divider-avatar.md`](../../../../docs/specs/phase5-step6-divider-avatar.md), Part B.

## Usage

```ts
import '@re-code/aurora/data-display/au-avatar';
import {
  AVATAR_SIZE,
  AVATAR_SHAPE,
  AVATAR_LOADING,
  AVATAR_DEFAULT_ICON,
} from '@re-code/aurora/data-display/au-avatar/constants';
import type {
  AvatarSize,
  AvatarShape,
  AvatarLoading,
} from '@re-code/aurora/data-display/au-avatar/constants';
```

```html
<au-avatar label="Ada Lovelace" src="/ada.jpg"></au-avatar>
<au-avatar label="Grace Hopper"></au-avatar>
<au-avatar decorative icon="bot"></au-avatar>
```

## API

### Properties

| Property / attribute | Type                                                             | Default        | Reflected | Notes                                                                        |
| -------------------- | ---------------------------------------------------------------- | -------------- | --------- | ---------------------------------------------------------------------------- |
| `src`                | `string \| undefined`                                            | `undefined`    | no        | Trimmed. Blank means no image.                                               |
| `label`              | `string \| undefined`                                            | `undefined`    | no        | The accessible name and the source of derived initials. Trimmed.             |
| `initials`           | `string \| undefined`                                            | `undefined`    | no        | Trimmed, at most 3 graphemes, kept as written. Blank falls back to label.    |
| `icon`               | `IconName`                                                       | `'user-round'` | no        | Fallback icon when there are no initials.                                    |
| `decorative`         | `boolean`                                                        | `false`        | yes       | Removes the name and hides the avatar.                                       |
| `size`               | `'extraSmall' \| 'small' \| 'medium' \| 'large' \| 'extraLarge'` | `'medium'`     | yes       | 24, 32, 40, 48 and 64 px. An unsupported value renders `medium`, warns once. |
| `shape`              | `'circle' \| 'square'`                                           | `'circle'`     | yes       | An unsupported value renders `circle` and warns once.                        |
| `loading`            | `'lazy' \| 'eager'`                                              | `'lazy'`       | no        | Passed to the `img`. An unsupported value renders `lazy`, without a warning. |

**Owned attribute.** `image-state="loading" | "loaded" | "error"`, present only with a non-blank `src`. Do not write it. **Slots, events and methods:** none.

### Parts

`base`, `image`, `initials`, `icon`.

### Custom properties

| Property                       | Fallback                                        |
| ------------------------------ | ----------------------------------------------- |
| `--aurora-avatar-size`         | the size preset (overrides every preset)        |
| `--aurora-avatar-background`   | `--aurora-color-canvas` (opaque in every theme) |
| `--aurora-avatar-color`        | `--aurora-color-text-muted`                     |
| `--aurora-avatar-border-color` | `--aurora-color-border`                         |
| `--aurora-avatar-border-width` | `1px`                                           |
| `--aurora-avatar-radius`       | `--aurora-radius-md` (square only)              |
| `--aurora-avatar-font-family`  | `--aurora-font-family-body`                     |
| `--aurora-avatar-font-weight`  | `--aurora-font-weight-semibold`                 |
| `--aurora-avatar-ring-width`   | `0` (the group recipe sets it)                  |
| `--aurora-avatar-ring-color`   | `--aurora-color-surface`                        |

## Fallback chain and initials

1. The image, once it has **loaded**.
2. Else the **initials**: `initials` when non-blank, else derived from `label`.
3. Else the **icon**.

The fallback is drawn underneath while the image loads, so there is never an empty circle. A failed image is removed and the initials stay. A `src` change resets the state to `loading`.

An image that settled before the component listened (prerender, hydration, a moved element) is classified at once on load and on reconnection: `complete` with a natural width is `loaded`, otherwise `error`. A deferred lazy image is not `complete`, so it stays `loading`.

Derivation takes the first grapheme of the first word and, with two or more words, of the last word, upper-cased with `toUpperCase()`. Words whose first grapheme has no letter or number (emoji, punctuation) are skipped:

| Label                   | Initials              |
| ----------------------- | --------------------- |
| `Ada Lovelace`          | `AL`                  |
| ` ada   king  lovelace` | `AL`                  |
| `Plato`                 | `P`                   |
| `李小龍`                | `李`                  |
| `émile zola`            | `ÉZ`                  |
| `(she/her) Ada`         | `A`                   |
| `3M Company`            | `3C`                  |
| an emoji only           | none (the icon shows) |

Graphemes come from `Intl.Segmenter`, with a code-point fallback where it is missing. Upper-casing is not locale-aware (a Turkish dotted i needs an explicit `initials`).

## Named versus decorative

A named avatar has `role="img"` and `aria-label` equal to the trimmed `label` on the base, whichever of image, initials or icon shows. The `img` always has `alt=""`, the initials are `aria-hidden` and the icon is decorative, so the name never changes when the image fails.

With `decorative`, or a blank `label`, the base has no role and no name and is `aria-hidden`. A blank label **without** `decorative` also logs one warning per document (`au-avatar:unnamed`): a lone avatar without a name is a bug. Use `decorative` when the name is written next to the avatar, so it is not read twice.

## Group recipe (there is no `au-avatar-group` yet)

A group needs an overflow count with a localizable name, list semantics and a maximum, and the visual stack is a CSS recipe. Build it from a list:

```html
<ul class="group">
  <li><au-avatar label="Ada Lovelace"></au-avatar></li>
  <li><au-avatar label="Grace Hopper"></au-avatar></li>
  <li><au-avatar initials="+3" label="3 more people"></au-avatar></li>
</ul>
```

```css
.group {
  display: flex;
  list-style: none;
  margin: 0;
  padding: 0;
}
.group li + li {
  margin-inline-start: -0.75rem;
} /* toward the inline start: mirrors in RTL */
.group au-avatar {
  --aurora-avatar-ring-width: 2px;
  --aurora-avatar-ring-color: var(--aurora-color-canvas);
}
```

The overflow is an avatar with `initials="+3"` and a `label` you localize ("3 more people"). Revisit a component when a second consumer needs the maximum and overflow logic.

## Accessibility, forced colors and motion

- One `image` node per named avatar (Chromium checked: no other non-ignored node under it). A decorative one is ignored.
- Initials are text: muted text on the opaque canvas is at least 4.5:1 in all six theme combinations (asserted in e2e). The default background is opaque in every theme.
- Forced colors: the base keeps a `CanvasText` border of at least 1px (the shape stays visible without a background), initials and icon are `CanvasText`, the image is not adjusted. The image fills the inside of the border, so the border stays a ring.
- Motion: the image fades in over at most `--aurora-motion-duration-fast`; under `prefers-reduced-motion: reduce` the transition is off.
- RTL: initials keep their own direction (`unicode-bidi: plaintext`), so `+3` is not shown as `3+`.

## Known limits and Phase 6 checks

- No status dot, no color hashing from the name (a contrast risk: set `--aurora-avatar-background`), no `crossorigin`, `referrerpolicy`, `srcset` or `sizes` yet.
- Phase 6: screen-reader check that a named avatar is one image with its name and a decorative one is silent, the `image` node in Firefox and WebKit, and `Intl.Segmenter` fallback on engines without it. Step 8: confirm the `complete` check on a hydrated image that failed before hydration.
