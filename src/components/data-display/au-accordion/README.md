# au-accordion and au-accordion-item

A set of disclosures: FAQs, settings sections, API reference parameters. Each `au-accordion-item` is a native `<details>` with a real heading in its summary, a chevron and a height animation. `au-accordion` adds a **mode**: `multiple` (the default) or `single`, where opening one item closes the others.

**When is a bare `<details>` enough?** For one disclosure, or a set that needs no shared styling, no heading level and no single mode, use `<details>`. The accordion adds what `<details>` does not: single mode across styled items in separate tree scopes (the native `name` does not cross shadow roots), a heading level for each header, a disabled state, one chevron and one animation.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step6-accordion.md`](../../../../docs/specs/phase5-step6-accordion.md).

## Usage

```ts
import '@re-code/aurora/data-display/au-accordion';
import '@re-code/aurora/data-display/au-accordion-item';
import {
  ACCORDION_MODE,
  ACCORDION_DEFAULT_HEADING_LEVEL,
} from '@re-code/aurora/data-display/au-accordion/constants';
import type {
  AccordionMode,
  AccordionHeadingLevel,
  AuToggleDetail,
} from '@re-code/aurora/data-display/au-accordion/constants';
```

Import **both** modules: `au-accordion` does not import its items. An item also works on its own.

```html
<au-accordion mode="single">
  <au-accordion-item heading-level="2" open>
    <span slot="heading">What is Aurora?</span>
    <p>A themeable Web Components library.</p>
  </au-accordion-item>
  <au-accordion-item heading-level="2">
    <span slot="heading">Does it need a framework?</span>
    <p id="no-framework">No.</p>
  </au-accordion-item>
</au-accordion>
```

A link to `#no-framework` opens the second item and, in single mode, closes the first.

## API

### `au-accordion`

| Property / attribute | Type                     | Default      | Reflected | Notes                                                      |
| -------------------- | ------------------------ | ------------ | --------- | ---------------------------------------------------------- |
| `mode`               | `'multiple' \| 'single'` | `'multiple'` | yes       | An unsupported value behaves as `multiple` and warns once. |

Slot: the default slot takes `au-accordion-item` elements (anything else is rendered but ignored by the mode logic). Part: `base`. No events of its own (the items' `au-toggle` bubbles through it) and no methods.

### `au-accordion-item`

| Property / attribute             | Type                         | Default | Reflected | Notes                                                                                         |
| -------------------------------- | ---------------------------- | ------- | --------- | --------------------------------------------------------------------------------------------- |
| `open`                           | `boolean`                    | `false` | yes       | Mutable. Synced from the native `toggle`; a single-mode parent writes `false` (never `true`). |
| `disabled`                       | `boolean`                    | `false` | yes       | The user cannot toggle it; code and links still can.                                          |
| `headingLevel` / `heading-level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3`     | no        | Anything else renders `3` and warns once.                                                     |

| Slot      | Content                                                                                    |
| --------- | ------------------------------------------------------------------------------------------ |
| `heading` | The header text. **Phrasing content only, never interactive**: the summary is the control. |
| (default) | The panel.                                                                                 |

Parts: `details`, `summary`, `heading`, `chevron`, `content`. No methods.

### Custom properties

| Property                                               | Fallback                                                         |
| ------------------------------------------------------ | ---------------------------------------------------------------- |
| `--aurora-accordion-border-color`                      | `--aurora-color-border` (a block-end border on each item)        |
| `--aurora-accordion-summary-color`                     | `--aurora-color-text`                                            |
| `--aurora-accordion-summary-hover-background`          | `--aurora-color-surface-muted`, then `rgba(127, 127, 127, 0.12)` |
| `--aurora-accordion-summary-padding-block` / `-inline` | `--aurora-spacing-medium`                                        |
| `--aurora-accordion-heading-font-size`                 | `--aurora-font-size-md`                                          |
| `--aurora-accordion-heading-font-weight`               | `--aurora-font-weight-semibold`                                  |
| `--aurora-accordion-content-padding`                   | `--aurora-spacing-medium` (inline and block-end)                 |
| `--aurora-accordion-content-padding-block-start`       | `--aurora-spacing-extra-small` (never below outline plus offset) |
| `--aurora-accordion-focus-ring-color`                  | `--aurora-color-focus`                                           |
| `--aurora-accordion-duration`                          | `--aurora-motion-duration-normal` (180ms)                        |
| `--aurora-accordion-easing`                            | `--aurora-motion-easing-standard`                                |

Set them on the `au-accordion` (or any ancestor): they inherit into the items.

### Events

| Event       | When                            | `detail`            | Flags                             |
| ----------- | ------------------------------- | ------------------- | --------------------------------- |
| `au-toggle` | Every real transition of `open` | `{ open: boolean }` | bubbles, composed, not cancelable |

`au-toggle` is dispatched **from the item**, so `event.target` is the `au-accordion-item` outside the shadow root. It is an after-event (see [`EVENTS.md`](../../../../docs/EVENTS.md)): it also fires for `item.open = true`, for a single-mode close caused by a sibling, and for a link that opens a panel. In single mode, opening B dispatches B's `{ open: true }` first and then each closed sibling's `{ open: false }` in DOM order. The accordion dispatches nothing.

```ts
document.addEventListener('au-toggle', (event) => {
  const { open } = (event as CustomEvent<AuToggleDetail>).detail;
  console.log((event.target as HTMLElement).id, open);
});
```

`au-item-update` is internal (the grouped-components convention) and not part of the contract.

## Single and multiple mode

`multiple` never closes something the user opened. `single` copies the rules of the native `<details name>` group, because the accordion cannot use `name` (it does not cross the items' shadow roots, spike ADS1):

1. **Any** transition of an item to open closes every other open item of the same accordion, whatever caused it: the user, `item.open = true`, a fragment link.
2. All items may be closed at once. Closing is never prevented.
3. When the accordion finds several open items (at load, after `slotchange`, when `mode` is switched to `single`) it keeps the **current** item (the last one it saw open, in either mode) if it is still open and in the list, else the **first open item in DOM order**, and closes the others.

Items are discovered through the default slot, so **nested accordions are independent**: an inner single-mode accordion never closes the outer items. A standalone item has no single mode. Items must be direct (or slot-forwarded) children; layout wrappers are not supported.

## Headings

The summary holds a real heading, `<h{n} part="heading">`, so headings can be navigated. Pick `heading-level` to fit the outline of the page (default 3). The heading's margins and font size are reset, so the level never changes the look.

## Disabled items and platform openings

`disabled` renders `aria-disabled="true"` on the summary and cancels its `click`, which blocks the pointer, Enter and Space. The summary **stays focusable** and reports disabled, so the header can still be read and found. `open` can still change from code, and **platform openings are honored**: a fragment link, a text fragment or find-in-page opens a disabled closed item, because hiding content the user navigated to would be worse. Such an opening is a real transition: it fires `au-toggle` and, in single mode, closes the others. A single-mode close of a disabled open item is also honored.

## Animation

CSS only: the item's `::details-content` transitions `block-size` (from `0` to `auto`, with `interpolate-size: allow-keywords`) and `content-visibility` for `--aurora-accordion-duration`. Under `prefers-reduced-motion: reduce` the component's own media query sets every duration, including the chevron's, to `0s`, so a consumer's custom duration does not escape it. A duration of `0s` opens instantly. Engines without `::details-content` or `interpolate-size` open instantly. A Flux-driven height animation is a later step (Step 8) and will replace this CSS through the same switch.

## Accessibility

- **Native disclosure.** Chromium exposes each summary as a `DisclosureTriangle` named by its heading, with `expanded`, and the heading (with its level) inside it. Collapsed content is hidden from the Tab order and the accessibility tree.
- **Keyboard (native).** Each summary is its own tab stop. Enter and Space toggle it. There is no roving focus and no arrow-key navigation (the APG accordion treats them as optional).
- **No landmarks.** The accordion has no role and a panel is not a `region`, so many panels do not add landmarks.
- **Forced colors.** Summary `CanvasText`, item borders `CanvasText`, disabled `GrayText`, focus outline `Highlight`, chevron `currentColor`.
- **RTL.** The chevron sits at the inline end and is mirrored, then rotates a quarter turn when open.
- **Focus rings.** `::details-content` clips its overflow, so the panel is padded on all four sides: a focus ring on a control at any edge of a panel is not clipped.

## Known limits and Phase 6 checks

Measured in Chromium only. Screen readers (heading inside `summary`, heading navigation, the disabled header), Firefox and WebKit (`::details-content`, `interpolate-size`, fragment and find-in-page auto-expansion around slotted content) are Phase 6. Closed items print closed (the native behavior).
