# au-table

An enhancer for a **native `<table>` that you write**: sortable headers, a scroll region that is a keyboard stop only while it overflows, and a sticky header. It is **not a data grid**.

Status: implemented. Contract, decisions and acceptance criteria: [`docs/specs/phase5-step9-table.md`](../../../../docs/specs/phase5-step9-table.md).

**What it is not.** There is no virtualization, pagination, row selection, column resizing, reordering or hiding, filtering, expandable rows, `grid` role or arrow-key navigation, and no data props: the table is your markup. Without `au-table`, a plain `<table>` is still the native answer for a static table. The component never creates, moves or removes a node in your table, and it never reorders rows.

## Usage

```ts
import '@re-code/aurora/data-display/au-table';
import { TABLE_SIZE, TABLE_SORT_DIRECTION } from '@re-code/aurora/data-display/au-table/constants';
import type { AuSortDetail, TableSize } from '@re-code/aurora/data-display/au-table/constants';
```

The cell styles are in the global stylesheet, so load it too (it also styles the table before the element upgrades, and with no script):

```ts
import '@re-code/aurora/styles.css';
```

```html
<au-table
  sort-key="ms"
  sort-direction="ascending"
  sticky-header
  striped
  style="--aurora-table-max-block-size: 24rem"
>
  <table>
    <caption>
      Benchmark results
    </caption>
    <thead>
      <tr>
        <th scope="col" data-table-sort="name"><button type="button">Engine</button></th>
        <th scope="col" data-table-sort="ms" data-table-numeric>
          <button type="button">Frame time (ms)</button>
        </th>
        <th scope="col">Notes</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Flux</th>
        <td data-table-numeric>4.2</td>
        <td>Fast path</td>
      </tr>
    </tbody>
  </table>
</au-table>
```

## API

| Property / attribute               | Type                          | Default       | Reflected | Notes                                                                                       |
| ---------------------------------- | ----------------------------- | ------------- | --------- | ------------------------------------------------------------------------------------------- |
| `sortKey` / `sort-key`             | `string \| undefined`         | unset         | yes       | The `data-table-sort` value of the sorted header. Written by the component on a user click. |
| `sortDirection` / `sort-direction` | `'ascending' \| 'descending'` | `'ascending'` | yes       | An unsupported value is `ascending` (also on the attribute) and warns once.                 |
| `stickyHeader` / `sticky-header`   | `boolean`                     | `false`       | yes       | Needs a bounded block size on the scroller, see below.                                      |
| `striped`                          | `boolean`                     | `false`       | yes       | Even `tbody` rows get the stripe background.                                                |
| `size`                             | `'small' \| 'medium'`         | `'medium'`    | yes       | Cell padding and font size. An unsupported value renders `medium` and warns once.           |
| `label`                            | `string`                      | unset         | no        | Name of the scroll region while it overflows. Falls back to the caption, then to `Table`.   |

**Slot:** the default slot, one `<table>`. The first `table` among the assigned elements is used; none logs `au-table:no-table` and more than one logs `au-table:multiple-tables`. **Part:** `scroller`. **Methods:** none. **Owned host attribute:** `scrollable`, present while the scroller overflows.

**Event `au-sort`** (bubbles, composed, **not cancelable**): fired once after a **user** activation of a sortable header changed the sort. `detail` is `{ key: string; direction: 'ascending' | 'descending' }`, the new state, which is already in `sortKey`, `sortDirection` and `aria-sort` when your listener runs. Writing the properties from code never fires it. The name is generic, like `au-toggle` and `au-copy`, because it reports an ordering you must carry out, not the value of a control. See [`docs/EVENTS.md`](../../../../docs/EVENTS.md). The native `click` of your own elements is not re-emitted.

**Consumer data attributes:** `data-table-sort="<key>"` on a `thead` `th` that holds a `<button type="button">`, and `data-table-numeric` on a `th` or `td`.

### Ownership

| Node                              | Attribute                                                    | Writer                                                                               |
| --------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `au-table` host                   | `sort-key`, `sort-direction`                                 | You, **and** the component on a user activation                                      |
| `au-table` host                   | `size`, `striped`, `sticky-header`, `label`                  | You (reflected, except `label`)                                                      |
| `au-table` host                   | `scrollable`                                                 | The component                                                                        |
| shadow `[part=scroller]`          | `tabindex`, `role`, `aria-label`                             | The component, only while it overflows                                               |
| `th[data-table-sort]` (light DOM) | `aria-sort`                                                  | **The component. Do not bind it:** a value you write is overwritten at the next sync |
| `th[data-table-sort]` (light DOM) | `data-table-sort`, `scope`, `data-table-numeric`, the button | You                                                                                  |
| every other table node            | everything                                                   | You (the component writes nothing)                                                   |

## Markup

- **Caption and name.** The `<caption>` is the table's name and the name of the scroll region. A table without a caption is named by `aria-label` or `aria-labelledby` on the `table` itself (same tree scope); `label` names only the scroll region.
- **Headers.** Use `<th scope="col">` in `thead` and `<th scope="row">` for a row header. The cells you write are styled directly under the table, its `thead`, `tbody` and `tfoot`, or its rows. A nested table inside a cell is not styled.
- **Numeric columns.** Put `data-table-numeric` on the header **and on each cell** of the column: `<col>` cannot carry `text-align`. The cells are end-aligned with tabular numerals. In a numeric sortable header the indicator comes first, so the label lines up with the figures below it.

## Sorting

1. **Header contract.** `<th scope="col" data-table-sort="ms"><button type="button">Time</button></th>` in the `thead`. The key is the trimmed attribute value, and keys must be unique (two headers with the same key are both marked sorted). The component does not inject the button, because frameworks own that DOM. A blank key makes the header unsortable (`au-table:sort-key`); a sortable header without a button warns once (`au-table:sort-button`) and still gets `aria-sort` when it is the sorted column.
2. **State model.** Bind `sort-key` and `sort-direction` and listen to `au-sort`, as you would for a checkbox. A click or Enter or Space on a header button moves the sort: a different column starts `ascending`, the same column flips. There is no unsorted third state. Exactly one header has `aria-sort` at a time; a `sort-key` that matches no header marks none and is kept as written.
3. **You sort the data.** The component reports the order and never moves a row.

   ```ts
   // A framework: sort the array and let the framework render the rows.
   table.addEventListener('au-sort', ({ detail }) => {
     rows = sortBy(rows, detail.key, detail.direction);
   });
   ```

   ```ts
   // Static HTML: reorder the DOM rows by the text of the sorted column.
   const collator = new Intl.Collator(undefined, { numeric: true });
   table.addEventListener('au-sort', ({ detail }) => {
     const body = table.querySelector('tbody');
     const column = [...table.querySelectorAll('thead th')].findIndex(
       (th) => th.dataset.tableSort === detail.key,
     );
     const sign = detail.direction === 'ascending' ? 1 : -1;
     body.append(
       ...[...body.rows].sort(
         (a, b) =>
           sign * collator.compare(a.cells[column].textContent, b.cells[column].textContent),
       ),
     );
   });
   ```

4. **Vetoing a sort.** The component acts on a click that is not default-prevented. Call `preventDefault()` on the button's click to cancel it.
5. **Focus after a re-render.** Focus stays on the activated button. If your framework replaces the `thead` and with it the button element, restoring focus is yours. `aria-sort` is put back on a replaced `thead` automatically.
6. **Announcing the new order.** There is none in v1: screen readers often do not speak a changed `aria-sort` on the focused header. If you want one, call `announce()` from `@re-code/aurora/announcer` in your `au-sort` handler (for example "Sorted by Frame time, ascending").

The indicator is CSS content with an **empty alternative text**, so it is drawn but never spoken, and it is a different shape for unsorted, ascending and descending (it is not only a color).

## Overflow and sticky header

- **A focusable scroller, only when needed.** The scroller is `overflow: auto`. While it overflows on either axis it gets `tabindex="0"`, `role="group"` and `aria-label`, and the host gets `scrollable`, so a keyboard user can scroll it (WCAG 2.1.1). Its name is `label`, else the caption text, else `Table`. It watches the size of the scroller **and** of the table, so a cell that grows is noticed. While the scroller has focus the attributes stay, and they are re-evaluated when focus leaves. In the Tab order the scroller comes **before** the sort buttons, because it is their ancestor.
- **Sticky header.** `sticky-header` makes the `thead` cells `position: sticky` inside the scroller, with an opaque background. The scroller scrolls on both axes, so the header only sticks when its **block size is bounded**: set `--aurora-table-max-block-size` (for example `24rem`), or `au-table::part(scroller) { max-block-size: 24rem; }`. A fixed `block-size` on the part is not detected. Without a bound the header scrolls with the page and the component warns once (`au-table:sticky-header`).
- **Why not sticky to the page?** A header that sticks to the page while the table also scrolls sideways is impossible with one wrapper: an `overflow: auto` box is the scroll container on both axes. This is a limit, not an option.

## Theming

Custom properties are set on the `au-table` host and inherited by the cells.

| Property                                              | Fallback                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------- |
| `--aurora-table-max-block-size`                       | `none`                                                              |
| `--aurora-table-color`                                | `--aurora-color-text`                                               |
| `--aurora-table-border-color`                         | `--aurora-color-border`                                             |
| `--aurora-table-header-background`                    | `color-mix(in srgb, --aurora-color-text 6%, --aurora-color-canvas)` |
| `--aurora-table-header-color`                         | `--aurora-color-text`                                               |
| `--aurora-table-header-font-weight`                   | `--aurora-font-weight-semibold`                                     |
| `--aurora-table-cell-padding-block-small` / `-medium` | `--aurora-spacing-extra-small` / `--aurora-spacing-small`           |
| `--aurora-table-cell-padding-inline`                  | `--aurora-spacing-medium`                                           |
| `--aurora-table-font-size-small` / `-medium`          | `--aurora-font-size-sm` / `--aurora-font-size-md`                   |
| `--aurora-table-stripe-background`                    | `color-mix(in srgb, --aurora-color-text 4%, --aurora-color-canvas)` |
| `--aurora-table-caption-color`                        | `--aurora-color-text-muted`                                         |
| `--aurora-table-sort-hover-background`                | `--aurora-color-surface-muted`                                      |
| `--aurora-table-focus-ring-color`                     | `--aurora-focus-ring-color` (the sort buttons and the scroller)     |

- **Cell styles are global.** `::slotted()` cannot reach the cells of a light-DOM table, so the rules live in `styles.css` with **zero specificity** (`:where(au-table > table > ...)`): any rule of yours wins, and a table is styled before the element upgrades. The table keeps `display: table` and `border-collapse: separate`, so borders travel with a sticky header. **Inside your own shadow root**, adopt `styles.css` there too, or the table is unstyled there.
- **Forced colors.** Headers are `Canvas` with `CanvasText`, cell borders `CanvasText`, the sort button `ButtonText` with the indicator in `currentcolor`, the focus outline `Highlight`, and there is no stripe background.
- **Reduced motion.** The only transition is the sort button's hover background (`--aurora-motion-duration-fast`), which is `0s` under `prefers-reduced-motion: reduce`. Nothing animates.
- **RTL.** Everything is logical: the indicator is at the inline end, numeric cells align to the inline end and the caption to the inline start.
- **Print.** The scroller is `overflow: visible` with no block-size limit, sticky cells are static and stripes are kept.

## Warnings

Each is logged once per document: `au-table:no-table`, `au-table:multiple-tables`, `au-table:size`, `au-table:sort-direction`, `au-table:sort-key`, `au-table:sort-button` and `au-table:sticky-header`.

## Known limits

Not measured yet (Phase 6): screen readers (the table name, column headers, `aria-sort` as spoken after activation, the silent indicator, the scroller group), and sticky cells inside the shadow scroller, `content` alternative text and native focusable scrollers in Firefox and WebKit. Chromium does not expose `aria-sort` in its accessibility tree, so it is asserted as an attribute. Not in v1: an announcement of the new order, a per-column first direction, an unsorted third state, a header that sticks to the page, a sticky first column and a `caption` property (the native `<caption>` is the API).
