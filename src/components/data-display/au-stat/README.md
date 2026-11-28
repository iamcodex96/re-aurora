# au-stat

A metric tile: a label, a value with an optional unit, and an optional change (delta) with a direction. Each stat is **one native description list** (`dl > div > dt + dd`), with no ARIA. The direction is shown by an icon and a hidden word, never by color alone. `live="polite"` announces changes through the shared document announcer.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step9-stat.md`](../../../../docs/specs/phase5-step9-stat.md).

Use it for a number someone needs to read at a glance (a benchmark result, a KPI, a telemetry sample). Use `au-badge` for a status label and `au-card` for the surface: `au-stat` paints no background, border or padding, so a tile is an `au-stat` inside an `au-card`.

## Usage

```ts
import '@re-code/aurora/data-display/au-stat';
import {
  STAT_SIZE,
  STAT_TREND,
  STAT_INTENT,
  STAT_LIVE,
  STAT_DEFAULT_LABELS,
  STAT_TREND_ICON,
} from '@re-code/aurora/data-display/au-stat/constants';
import type {
  StatSize,
  StatTrend,
  StatIntent,
  StatLive,
} from '@re-code/aurora/data-display/au-stat/constants';
```

```html
<au-stat label="Median frame" value="16.7" unit="ms" delta="+0.4 ms" trend="up" intent="danger">
  <span slot="description">vs previous run</span>
</au-stat>

<au-stat label="Throughput" value="1,204" unit="ops/s" delta="+8 %" trend="up" intent="success">
</au-stat>

<!-- a value that changes now and then, announced politely -->
<au-stat label="Benchmark status" value="Finished" live="polite"></au-stat>
```

## API

### Properties

| Property / attribute         | Type                                    | Default       | Reflected | Notes                                                                                            |
| ---------------------------- | --------------------------------------- | ------------- | --------- | ------------------------------------------------------------------------------------------------ |
| `label`                      | `string`                                | `''`          | no        | The `dt` text. Trimmed. A blank label renders an empty `dt` and warns once.                      |
| `value`                      | `string \| number`                      | `''`          | no        | Rendered as written (`String()` for a number). Blank shows the empty state.                      |
| `unit`                       | `string`                                | `''`          | no        | Trimmed. Omitted when blank.                                                                     |
| `delta`                      | `string`                                | `''`          | no        | Trimmed and rendered as written, sign included (`+3.2 %`, `−0.4 ms`).                            |
| `trend`                      | `'up' \| 'down' \| 'flat' \| undefined` | `undefined`   | yes       | Direction. No `trend` means no icon and no direction word. An unsupported value warns once.      |
| `intent`                     | `'neutral' \| 'success' \| 'danger'`    | `'neutral'`   | yes       | Color of the delta row only. An unsupported value renders `neutral` and warns once.              |
| `live`                       | `'off' \| 'polite'`                     | `'off'`       | yes       | Announcements through the document announcer. An unsupported value renders `off` and warns once. |
| `size`                       | `'small' \| 'medium' \| 'large'`        | `'medium'`    | yes       | Font size of the value. An unsupported value renders `medium` and warns once.                    |
| `upLabel` / `up-label`       | `string`                                | `'Up'`        | no        | Visually hidden direction word for `trend="up"`. Blank falls back to the default.                |
| `downLabel` / `down-label`   | `string`                                | `'Down'`      | no        | Same, for `trend="down"`.                                                                        |
| `flatLabel` / `flat-label`   | `string`                                | `'Unchanged'` | no        | Same, for `trend="flat"`.                                                                        |
| `emptyLabel` / `empty-label` | `string`                                | `'No data'`   | no        | Hidden text, and the announcement, for a blank value. Blank falls back to the default.           |

**Slots:** `start` (a decorative leading icon inside the label), `description` (a secondary line, never announced). There is no default slot. **Events and methods:** none. The stat is not interactive and has no native events of its own.

### Parts

`base`, `group`, `label`, `start`, `value`, `number`, `unit`, `delta`, `trend-icon`, `trend-label`, `delta-text`, `description`.

### Custom properties

| Property                          | Fallback                                                   |
| --------------------------------- | ---------------------------------------------------------- |
| `--aurora-stat-label-color`       | `--aurora-color-text-muted`                                |
| `--aurora-stat-label-font-size`   | `--aurora-font-size-sm`                                    |
| `--aurora-stat-value-color`       | `--aurora-color-text`                                      |
| `--aurora-stat-value-font-size`   | the size preset: `--aurora-font-size-xl` / `-2xl` / `-3xl` |
| `--aurora-stat-value-font-weight` | `--aurora-font-weight-semibold`                            |
| `--aurora-stat-unit-color`        | `--aurora-color-text-muted`                                |
| `--aurora-stat-delta-font-size`   | `--aurora-font-size-sm`                                    |
| `--aurora-stat-neutral-color`     | `--aurora-color-text-muted`                                |
| `--aurora-stat-success-color`     | `--aurora-color-success`                                   |
| `--aurora-stat-danger-color`      | `--aurora-color-danger`                                    |
| `--aurora-stat-gap`               | `--aurora-spacing-extra-small`                             |

## Direction versus intent

`trend` says which way the number moved. `intent` says whether that is good. **The component never infers one from the other**, because a frame time going up is bad while a throughput going up is good:

```html
<au-stat
  label="Frame time"
  value="16.7"
  unit="ms"
  delta="+3 %"
  trend="up"
  intent="danger"
></au-stat>
<au-stat
  label="Throughput"
  value="1,204"
  unit="ops/s"
  delta="+8 %"
  trend="up"
  intent="success"
></au-stat>
```

The delta row starts with a decorative icon (`trending-up`, `trending-down` or `minus`), then a visually hidden direction word (`Up`, `Down`, `Unchanged`), then your delta text. The icon shape and the word carry the direction, so color is never the only cue (WCAG 1.4.1). `intent` only colors the row.

- Put the sign in `delta` (`+3 %`, `−0.4 ms`): the component does not add or infer one.
- Good or bad is yours to say in words when it matters: write `"+3 % (slower)"` in `delta`, or say it in the `description` slot. The component adds no "better" or "worse" word.
- A `trend` with no `delta` renders the icon and the word only. An `intent` with neither renders nothing.

## Formatting values

The component does **no number formatting**: `value` and `delta` are rendered as written. Locale and precision belong to you:

```ts
const number = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 1 });
stat.value = number.format(16.74); // "16.7"
stat.delta = `+${number.format(3.2)} %`;
```

Put the unit in `unit` and not inside `value`: the component adds one space between them so the pair reads as one phrase (`16.7 ms`). Digits use `font-variant-numeric: tabular-nums`, so a changing value does not shift sideways.

A blank `value` is a real state (no sample yet): it renders an `aria-hidden` em dash and a visually hidden `empty-label` (`No data`). It is not an error and logs nothing. The unit is not rendered in the empty state.

## Live announcements

`live="polite"` composes one text, for example `Frame time, 16.7 ms, Up +3 %` (the label, the value with its unit, and the direction word with the delta), and sends it to the shared document announcer with a key per instance. Rapid changes collapse to the latest value, and the announcer spaces its writes.

- **Never on first render.** The text present when the stat loads is the baseline and is not announced.
- **Only on a text change.** A re-render with the same text is silent. The text is recomputed when `label`, `value`, `unit`, `delta`, `trend` or any of the four labels changes.
- **Never while hidden.** A stat whose host has no layout box (a closed popover or dock) stays silent and takes the new text as its baseline, so it does not announce a stale value when it is shown.
- **Turning `live` on** announces nothing. **Turning it off**, or removing the stat, cancels a pending announcement.
- **Slotted content is never announced.** `start` and `description` are not part of the text.
- The component renders no `aria-live`, `role="status"` or `role="alert"`. Live regions inside a shadow root are unreliable, and one would speak every part on every change.

**Keep frame-rate telemetry `off`.** Values that change more often than every few seconds (FPS, frame time, canvas draw time) would chatter. Announce source state changes (`Finished`, `Failed`) instead.

## Layout

A stat is its own one-item description list. Lay several out as a list, or a grid of elements:

```html
<ul role="list" aria-label="Benchmark summary" class="kpis">
  <li>
    <au-card>
      <au-stat label="Median frame" value="16.7" unit="ms"></au-stat>
    </au-card>
  </li>
  <li><au-stat label="Throughput" value="1,204" unit="ops/s"></au-stat></li>
</ul>
```

**Never place an `au-stat` inside your own `dl`**: a custom element is not a valid `dl` child. Slotted `description` content must not be interactive (a stat is not focusable and adds no tab stop). A `start` icon should be marked `decorative`.

## Accessibility

- Native semantics: `DescriptionList` > `term` (the label) + `definition`s (the value, the delta, an optional description). The host has no role and no ARIA attribute.
- The trend icon is `aria-hidden`; the hidden direction word is exposed before the delta text.
- Contrast: label, unit and neutral delta use muted text, the value uses text, success and danger use the semantic tokens. All are at least 4.5:1 on the canvas and on the surface, in the four themes and both schemes.
- **Forced colors:** every text and the icon are `CanvasText`; the intent color is dropped, and the icon and the hidden word remain, so the direction survives.
- **Reduced motion:** nothing animates or transitions.
- **RTL:** the layout is logical: the icon sits at the inline start of the delta row and the `start` slot at the inline start of the label. The trend icons are not mirrored.
- **Localization:** translate `up-label`, `down-label`, `flat-label` and `empty-label`.

## Known limits

- Screen readers (NVDA, VoiceOver) were not run: how a one-item description list, the direction word before the delta, the empty state and a polite announcement through the shared announcer are read is a Phase 6 check, as are Firefox and WebKit measurements of the `dl` roles in a shadow root.
- No built-in surface, loading state (use `au-skeleton` in your own busy region), sparkline, count-up animation, assertive mode or number formatting.
