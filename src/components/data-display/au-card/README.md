# au-card

A themeable surface container for grouping related content. `au-card` provides four visual treatments and three content regions while leaving the semantics of slotted content to the consumer.

## Usage

```ts
import { CARD_VARIANT } from '@re-code/aurora/data-display/au-card/constants';
import { PADDING } from '@re-code/aurora';
```

Vue template example (the `:` prefix binds JavaScript constants rather than passing their names as strings):

```html
<au-card :variant="CARD_VARIANT.outlined" :padding="PADDING.medium">
  <h2 slot="header">Account details</h2>
  <p>Card content remains consumer-owned semantic HTML.</p>
  <div slot="footer">Updated just now</div>
</au-card>
```

Framework-neutral HTML can still use the serialized values:

```html
<au-card variant="outlined" padding="medium">Content</au-card>
```

## Link card

To make the whole card one link, put one native `<a>` with the class `aurora-card-link` in the heading. The class comes from `@re-code/aurora/styles.css`. There is no new property: the card stays a plain container.

```html
<au-card variant="outlined">
  <h3 slot="header"><a class="aurora-card-link" href="/reports/q3">Quarterly report</a></h3>
  <p>Summary text.</p>
  <div slot="footer">
    <button type="button" style="position: relative; z-index: 1">Share</button>
  </div>
</au-card>
```

How it works: the link's `::after` stretches over the card's container, which is `position: relative`, so a click anywhere on the card follows the link. The card has one link, one tab stop, and one accessible name, which is the heading text. It does not get a role, and the host keeps no `tabindex`.

- **Focus ring.** The ring is drawn on the overlay and is inset, because the card clips its overflow. It uses `--aurora-focus-ring-width` and `--aurora-focus-ring-color` (`Highlight` in forced colors), and it shows for keyboard focus only (`:focus-visible`).
- **Secondary controls.** A button or link inside the card sits under the overlay. Give it `position: relative; z-index: 1` in your own CSS so that it stays clickable.
- **Limits.** Text inside the card cannot be selected by dragging, because the overlay covers it. The overlay radius is the card radius minus the 1px border (`--aurora-card-radius`).
- **Hover.** There is no hover style by default. A recipe: `au-card:has(.aurora-card-link:hover) { --aurora-card-border-color: var(--aurora-color-primary); }`.

The `Usage` story of `Data Display/Card` has a runnable `link-card` section.

## Properties

| Property  | Values                                                                                                              | Default   | Description                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant` | `surface`, `outlined`, `elevated`, `glass`                                                                          | `surface` | Visual treatment of the card surface. Unsupported values fall back to `surface`.                                                                                                                                                                |
| `padding` | `none` and every shared spacing preset (`extraSmall`, `small`, `medium`, `large`, `extraLarge`, `doubleExtraLarge`) | `medium`  | Spacing applied to the default, header and footer regions. Unsupported values fall back to `medium`. Values are available through the shared `PADDING` constant, for example `PADDING.small`. `CARD_PADDINGS` remains as a compatibility alias. |

## Slots

| Slot     | Description                                                   |
| -------- | ------------------------------------------------------------- |
| default  | Main card content.                                            |
| `header` | Optional leading region. Hidden when no content is assigned.  |
| `footer` | Optional trailing region. Hidden when no content is assigned. |

## CSS parts

`container`, `header`, `body`, and `footer` expose the card's surface and content regions for consumer customization.

## CSS custom properties

| Property                              | Purpose                                                  |
| ------------------------------------- | -------------------------------------------------------- |
| `--aurora-card-background`            | Base surface background.                                 |
| `--aurora-card-surface-background`    | `surface` variant background.                            |
| `--aurora-card-outlined-background`   | `outlined` variant background.                           |
| `--aurora-card-elevated-background`   | `elevated` variant background.                           |
| `--aurora-card-glass-background`      | `glass` variant background.                              |
| `--aurora-card-color`                 | Content color.                                           |
| `--aurora-card-border-color`          | Default border color.                                    |
| `--aurora-card-outlined-border-color` | `outlined` variant border color.                         |
| `--aurora-card-elevated-border-color` | `elevated` variant border color.                         |
| `--aurora-card-glass-border-color`    | `glass` variant border color.                            |
| `--aurora-card-radius`                | Surface radius.                                          |
| `--aurora-card-shadow`                | Base shadow fallback.                                    |
| `--aurora-card-elevated-shadow`       | `elevated` variant shadow.                               |
| `--aurora-card-padding`               | Base padding fallback.                                   |
| `--aurora-card-padding-small`         | Small padding.                                           |
| `--aurora-card-padding-medium`        | Medium padding.                                          |
| `--aurora-card-padding-large`         | Large padding.                                           |
| `--aurora-spacing-*`                  | Shared spacing token values used by each padding preset. |
| `--aurora-card-divider-color`         | Header/footer separator color.                           |
| `--aurora-card-glass-blur`            | Glass backdrop blur.                                     |

## Accessibility

The card does not impose an ARIA role or heading level. Use semantic headings, lists, links, and other native elements inside its slots according to the content. The component respects forced-colors mode and does not make a non-interactive card appear interactive. A link card (see above) has one link named by its heading, and keeps the card as a `generic` container.
