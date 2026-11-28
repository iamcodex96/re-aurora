# au-progress

A linear **progress bar** that wraps one native `<progress>` in its shadow root. The platform keeps the role, the value and the indeterminate mode; the component adds a required name, a readout tied to the value, one owner of `aria-valuetext`, themed cross-engine styling and the reduced-motion and forced-colors rules.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step9-progress-spinner.md`](../../../../docs/specs/phase5-step9-progress-spinner.md). `au-spinner` stays deferred (same spec, section 2).

**Why a component and not the native element.** A bare `<progress>` already gives the role and the values, and the component keeps it. What does not compose is the same vendor pseudo-element styling (`::-webkit-progress-bar`, `::-webkit-progress-value`, `::-moz-progress-bar`, `:indeterminate`) in every app, a required accessible name, a visible readout that matches the value (with localized percent or your own text), and the forced-colors and reduced-motion rules. Without the component, each site rebuilt part of this and several got it wrong (an unnamed bar inside a chatty live region, a reimplemented ARIA widget).

## Usage

```ts
// Eagerly, where the bar is visible on first paint (see "Before the element upgrades").
import '@re-code/aurora/feedback/au-progress';
import {
  PROGRESS_SIZE,
  PROGRESS_DEFAULT_MAX,
  isProgressSize,
  resolveProgress,
  formatProgressPercent,
} from '@re-code/aurora/feedback/au-progress/constants';
import type { ProgressSize, ProgressState } from '@re-code/aurora/feedback/au-progress/constants';
```

```html
<au-progress label="Upload" value="40"></au-progress>
<au-progress label="Running benchmark" show-value value="41"></au-progress>
<au-progress
  label="Timeline progress"
  value="41"
  value-text="41 percent, 2 of 5 segments"
  hide-label
></au-progress>
<au-progress
  label="Loading scene"
  hide-label
  size="small"
  style="--aurora-progress-block-size: 2px"
></au-progress>
```

## API

### Properties

| Property / attribute | Type                  | Default     | Reflected | Notes                                                                                                                                                  |
| -------------------- | --------------------- | ----------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `label`              | `string`              | none        | no        | The accessible name (**required**). A blank or missing label warns once (`au-progress:missing-label`) and leaves the bar unnamed.                      |
| `hide-label`         | `boolean`             | `false`     | yes       | No visible label; the name stays on the bar as `aria-label`.                                                                                           |
| `value`              | `number \| undefined` | `undefined` | no        | Clamped to `[0, max]`. Unset, empty or not a finite number is **indeterminate** (no `value` on the native bar). `0` is determinate.                    |
| `max`                | `number`              | `100`       | no        | A value that is not a number above zero renders `100` and warns once (`au-progress:max`); an unset or removed attribute is `100` with no warning.      |
| `value-text`         | `string`              | none        | no        | Trimmed. Non-blank: `aria-valuetext` on the bar and the readout text. Works while indeterminate too (for example `Preparing…`).                        |
| `show-value`         | `boolean`             | `false`     | yes       | Shows the readout: `value-text` when set, else the localized percent. Always `aria-hidden`. Indeterminate without `value-text`: no readout.            |
| `size`               | `'small' \| 'medium'` | `'medium'`  | yes       | `small` is `0.25rem`, `medium` is `0.5rem`. An unsupported value renders `medium` and warns once (`au-progress:size`). Any other thickness: see below. |

**Slots:** none. **Events:** none (a progress bar is read-only). **Methods:** none. **Host:** no role, no `tabindex`, not focusable, no `aria-*` attribute: the component writes the reflected attributes only.

The readout percent is `Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 })`, where `locale` is the `lang` of the nearest ancestor that has one (`"41 %"` in `fr`), else the runtime default. It is read when the bar renders, so set `lang` before the value changes.

### Parts

`base`, `header` (only rendered when there is a visible label or a readout), `label`, `value` (the readout), `progress` (the native element). `::part(progress)` reaches the element; its vendor pseudo-elements stay internal, so use the custom properties.

### Custom properties

| Property                                   | Fallback                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| `--aurora-progress-fill`                   | `--aurora-color-primary`                                                       |
| `--aurora-progress-track`                  | `color-mix(in srgb, var(--aurora-color-text) 12%, var(--aurora-color-canvas))` |
| `--aurora-progress-radius`                 | `--aurora-radius-pill`                                                         |
| `--aurora-progress-block-size`             | `small`: `0.25rem`; `medium`: `0.5rem`                                         |
| `--aurora-progress-label-color`            | `--aurora-color-text`                                                          |
| `--aurora-progress-value-color`            | `--aurora-color-text-muted`                                                    |
| `--aurora-progress-font-size`              | `--aurora-font-size-sm`                                                        |
| `--aurora-progress-gap`                    | `0.375rem` (between header and bar)                                            |
| `--aurora-progress-transition-duration`    | `--aurora-motion-duration-normal`                                              |
| `--aurora-progress-indeterminate-duration` | `1.5s` (not a motion token: an infinite 0ms animation is not static)           |

## Naming

The name comes from the non-ARIA `label` property. With a visible label the shadow root renders `<label for="progress">` next to `<progress id="progress">`, so the native association names the bar. With `hide-label` no label element is rendered and the bar gets `aria-label`. A **host** `aria-label` or `aria-labelledby` is **not forwarded**: it would leave a role-less `generic` node around the bar. Do not put a `role` or `aria-valuenow` on the host either; the component never writes `role`, `aria-valuenow`, `aria-valuemin` or `aria-valuemax`, because the native element exposes them.

## Values, indeterminate, `value-text` and the readout

- **Determinate:** `value` from `0` to `max`; out-of-range values are clamped, and the readout equals the bar.
- **Indeterminate:** leave `value` unset (assigning `undefined` removes it again). A segment (40% of the track) slides from the inline start to the inline end; under reduced motion the bar is static diagonal stripes of the fill color (a static segment would read as a value).
- **`value-text`** is the one owner of the spoken and visible text: it becomes `aria-valuetext` and the readout. A screen reader reads it instead of the number, so write it as a sentence fragment (`2 of 5 steps`).
- **The readout** is `aria-hidden` always: the bar already exposes its value, so browse mode would read it twice.

## Announcing progress

The component is **not a live region** and never announces. Announce milestones (start, done, failure) once each with `announce()` from `@re-code/aurora/announcer`; never wrap a bar or its readout in `aria-live` or `role="status"` (every step would be announced).

```ts
import { announce } from '@re-code/aurora/announcer';
announce('Export started');
// ... update bar.value as the work advances ...
announce('Export finished');
```

## Loading regions

For a region that is loading, set `aria-busy="true"` on the **region**, not on the bar, and clear it in the same task that inserts the content. An indeterminate `au-progress` is the visual; [`au-skeleton`](../au-skeleton/README.md) is the alternative that shows the shape of the content.

## Theming, forced colors and reduced motion

- **Contrast:** label and readout text meet 4.5:1 in the six theme variants (`AC-9.PG13` and the contrast sweep). The fill against the track is at least 5.17:1 in all six, measured with the default 12% track (the 8% and outline fallbacks of the spec were not needed).
- **Reduced motion:** under `prefers-reduced-motion: reduce` the fill has no transition (`0s`, even with your own `--aurora-progress-transition-duration`) and the indeterminate bar is static stripes.
- **Forced colors:** the fill and the stripes are `Highlight` on a `Canvas` track with a `1px solid CanvasText` border (`forced-color-adjust: none` on the bar). Your custom properties are ignored there.
- **Right to left:** the fill grows from the inline start, the segment travels toward the inline end, and the readout sits at the inline end of the header.

## Before the element upgrades

The element renders nothing until it upgrades. A progress value is runtime state, so an unupgraded element loses nothing the page could have shown. Import it eagerly where the bar is visible on first paint, and add this to **your own** stylesheet to avoid layout shift (there is no global rule in v1):

```css
au-progress:not(:defined) {
  display: block;
  min-block-size: 0.5rem;
}
```

## Known limits

- Only Chromium was measured. **Phase 6:** Firefox (`::-moz-progress-bar`, its fill transition, `:indeterminate::-moz-progress-bar`, the stripes, forced colors) and WebKit pseudo-elements. If styling proves unworkable in one engine, the fallback is that engine's native bar with the label and readout kept.
- Screen readers were not run: the name, the value and `aria-valuetext` as spoken, the indeterminate state, and the readout not being read twice are Phase 6 checks (NVDA with Chrome and Firefox, VoiceOver with Safari). The `aria-valuetext` attribute is asserted on the inner element, since Chromium's accessibility tree does not report it.
- No circular variant, no buffer or secondary value, no segmented steps, no color intents (`--aurora-progress-fill` covers them), no formatter function property, and no `au-spinner`.
