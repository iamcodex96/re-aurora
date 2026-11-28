import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import {
  TABLE_SIZE,
  TABLE_SORT_DIRECTION,
  type AuSortDetail,
  type TableSize,
  type TableSortDirection,
} from '../au-table.constants';
import './au-table.stories.scss';

interface TableStoryArgs {
  size: TableSize;
  striped: boolean;
  stickyHeader: boolean;
  sortKey: string;
  sortDirection: TableSortDirection;
  label: string;
}

/**
 * The recipe from the README: the component never reorders rows, so the `au-sort` handler does.
 * This one sorts the DOM rows of a static table by the text of the column whose header has the key.
 */
const collator = new Intl.Collator(undefined, { numeric: true });
const sortRows = (event: Event): void => {
  const host = event.currentTarget as HTMLElement;
  const { key, direction } = (event as CustomEvent<AuSortDetail>).detail;
  const table = host.querySelector('table');
  const body = table?.tBodies[0];
  const headerRow = table?.tHead?.rows[0];
  if (!table || !body || !headerRow) return;
  const index = Array.from(headerRow.cells).findIndex(
    (cell) => cell.getAttribute('data-table-sort') === key,
  );
  if (index < 0) return;
  const sign = direction === TABLE_SORT_DIRECTION.ascending ? 1 : -1;
  const text = (row: HTMLTableRowElement): string => row.cells[index]?.textContent?.trim() ?? '';
  body.append(...Array.from(body.rows).sort((a, b) => sign * collator.compare(text(a), text(b))));
};

const sortHeader = (key: string, label: string, numeric = false) => html`
  <th scope="col" data-table-sort=${key} ?data-table-numeric=${numeric}>
    <button type="button">${label}</button>
  </th>
`;

/** Constant fragments with no dynamic part: a re-render never touches rows the handler reordered. */
const BENCHMARK_BODY = html`
  <tbody>
    <tr>
      <th scope="row">Flux</th>
      <td data-table-numeric>4.2</td>
      <td>Fast path</td>
    </tr>
    <tr>
      <th scope="row">Rx</th>
      <td data-table-numeric>7.9</td>
      <td>Steady</td>
    </tr>
    <tr>
      <th scope="row">Zone</th>
      <td data-table-numeric>12.4</td>
      <td>Heavy</td>
    </tr>
    <tr>
      <th scope="row">Signals</th>
      <td data-table-numeric>5.6</td>
      <td>Fine grained</td>
    </tr>
  </tbody>
`;

const meta = {
  title: 'Data Display/Table',
  argTypes: {
    size: { control: 'inline-radio', options: Object.values(TABLE_SIZE) },
    striped: { control: 'boolean' },
    stickyHeader: { control: 'boolean' },
    sortKey: { control: 'inline-radio', options: ['', 'name', 'ms'] },
    sortDirection: { control: 'inline-radio', options: Object.values(TABLE_SORT_DIRECTION) },
    label: { control: 'text' },
  },
  args: {
    size: TABLE_SIZE.medium,
    striped: false,
    stickyHeader: true,
    sortKey: 'ms',
    sortDirection: TABLE_SORT_DIRECTION.ascending,
    label: '',
  },
  render: (args: TableStoryArgs) => html`
    <div class="table-story-stage">
      <au-table
        size=${args.size}
        sort-key=${args.sortKey}
        sort-direction=${args.sortDirection}
        label=${args.label}
        ?striped=${args.striped}
        ?sticky-header=${args.stickyHeader}
        style="--aurora-table-max-block-size: 14rem"
        @au-sort=${sortRows}
      >
        <table>
          <caption>
            Benchmark results
          </caption>
          <thead>
            <tr>
              ${sortHeader('name', 'Engine')} ${sortHeader('ms', 'Frame time (ms)', true)}
              <th scope="col">Notes</th>
            </tr>
          </thead>
          ${BENCHMARK_BODY}
        </table>
      </au-table>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'An enhancer for a native table you write: sortable headers (aria-sort, a native button and the au-sort event; you sort the rows), a scroll region that is a named tab stop only while it overflows, and a sticky header. It is not a data grid. The cell styles come from styles.css.',
      },
    },
  },
} satisfies Meta<TableStoryArgs>;

export default meta;
type Story = StoryObj<TableStoryArgs>;

export const Playground: Story = {};

const stickyRows = Array.from({ length: 24 }, (_, index) => index + 1);

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="table-story-grid">
      <section class="table-story-cell" data-variant="plain">
        <p class="table-story__caption">Plain</p>
        <au-table>
          <table>
            <caption>
              Plain table
            </caption>
            <thead>
              <tr>
                <th scope="col">Engine</th>
                <th scope="col" data-table-numeric>Frame time (ms)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Flux</th>
                <td data-table-numeric>4.2</td>
              </tr>
              <tr>
                <th scope="row">Rx</th>
                <td data-table-numeric>7.9</td>
              </tr>
            </tbody>
          </table>
        </au-table>
      </section>

      <section class="table-story-cell" data-variant="sorted-ascending">
        <p class="table-story__caption">Sorted ascending</p>
        <au-table sort-key="ms" sort-direction="ascending" @au-sort=${sortRows}>
          <table>
            <caption>
              Sorted ascending
            </caption>
            <thead>
              <tr>
                ${sortHeader('name', 'Engine')} ${sortHeader('ms', 'Frame time (ms)', true)}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Flux</th>
                <td data-table-numeric>4.2</td>
              </tr>
              <tr>
                <th scope="row">Rx</th>
                <td data-table-numeric>7.9</td>
              </tr>
            </tbody>
          </table>
        </au-table>
      </section>

      <section class="table-story-cell" data-variant="sorted-descending">
        <p class="table-story__caption">Sorted descending</p>
        <au-table sort-key="name" sort-direction="descending" @au-sort=${sortRows}>
          <table>
            <caption>
              Sorted descending
            </caption>
            <thead>
              <tr>
                ${sortHeader('name', 'Engine')} ${sortHeader('ms', 'Frame time (ms)', true)}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Zone</th>
                <td data-table-numeric>12.4</td>
              </tr>
              <tr>
                <th scope="row">Rx</th>
                <td data-table-numeric>7.9</td>
              </tr>
            </tbody>
          </table>
        </au-table>
      </section>

      <section class="table-story-cell" data-variant="striped">
        <p class="table-story__caption">Striped</p>
        <au-table striped>
          <table>
            <caption>
              Striped rows
            </caption>
            <thead>
              <tr>
                <th scope="col">Engine</th>
                <th scope="col" data-table-numeric>Frame time (ms)</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            ${BENCHMARK_BODY}
          </table>
        </au-table>
      </section>

      <section class="table-story-cell" data-variant="sticky">
        <p class="table-story__caption">Sticky header</p>
        <au-table sticky-header striped style="--aurora-table-max-block-size: 10rem">
          <table>
            <caption>
              Sticky header
            </caption>
            <thead>
              <tr>
                <th scope="col">Run</th>
                <th scope="col" data-table-numeric>Time (ms)</th>
              </tr>
            </thead>
            <tbody>
              ${stickyRows.map(
                (run) =>
                  html`<tr>
                    <th scope="row">Run ${run}</th>
                    <td data-table-numeric>${(run * 1.7).toFixed(1)}</td>
                  </tr>`,
              )}
            </tbody>
          </table>
        </au-table>
      </section>

      <section class="table-story-cell" data-variant="small">
        <p class="table-story__caption">Small</p>
        <au-table size="small">
          <table>
            <caption>
              Small cells
            </caption>
            <thead>
              <tr>
                <th scope="col">Engine</th>
                <th scope="col" data-table-numeric>Frame time (ms)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Flux</th>
                <td data-table-numeric>4.2</td>
              </tr>
              <tr>
                <th scope="row">Rx</th>
                <td data-table-numeric>7.9</td>
              </tr>
            </tbody>
          </table>
        </au-table>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="table-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const apiRows = [
  ['sortKey', 'string', 'unset'],
  ['sortDirection', "'ascending' | 'descending'", "'ascending'"],
  ['stickyHeader', 'boolean', 'false'],
  ['size', "'small' | 'medium'", "'medium'"],
];

const copyName = (event: Event): void => {
  const name = (event.currentTarget as HTMLElement).getAttribute('data-copy') ?? '';
  void navigator.clipboard?.writeText(name);
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="table-usage">
      <header class="table-usage__intro">
        <p class="table-usage__eyebrow">DATA DISPLAY / TABLE</p>
        <h1>Using tables</h1>
        <p>
          <code>au-table</code> wraps one native <code>&lt;table&gt;</code> that you write. It adds
          sortable headers (<code>aria-sort</code>, a native button, the
          <code>au-sort</code> event), a scroll region that is a named tab stop only while it
          overflows, and a sticky header. It never creates or reorders a node of the table, and it
          is not a data grid: there is no selection, resizing, paging or virtualization. The cell
          styles come from <code>styles.css</code>, so a table is styled before the element
          upgrades.
        </p>
      </header>

      <section class="table-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'A native table inside the element',
          html`Write a normal table with <code>thead</code>, <code>tbody</code> and
            <code>th scope</code>. Without script it is already styled; with
            <code>au-table</code> it also scrolls safely.`,
        )}
        <div class="table-usage__sample">
          <au-table>
            <table>
              <caption>
                Engines
              </caption>
              <thead>
                <tr>
                  <th scope="col">Engine</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td>Fast path</td>
                </tr>
                <tr>
                  <th scope="row">Rx</th>
                  <td>Steady</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>&lt;au-table&gt;&lt;table&gt;…&lt;/table&gt;&lt;/au-table&gt;</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="caption">
        ${usageHeading(
          '02 / CAPTION AND NAME',
          'The caption names the table',
          html`The <code>&lt;caption&gt;</code> is the table's name and also the name of the scroll
            region. A table without a caption takes <code>aria-label</code> on the
            <code>table</code> itself; <code>label</code> names only the scroll region.`,
        )}
        <div class="table-usage__sample">
          <au-table label="Quarterly totals">
            <table aria-label="Quarterly totals">
              <thead>
                <tr>
                  <th scope="col">Quarter</th>
                  <th scope="col" data-table-numeric>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Q1</th>
                  <td data-table-numeric>120</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>&lt;table aria-label="Quarterly totals"&gt; label="Quarterly totals"</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="sortable">
        ${usageHeading(
          '03 / SORTABLE',
          'Headers with a button and a key',
          html`Write
            <code
              >&lt;th scope="col" data-table-sort="ms"&gt;&lt;button
              type="button"&gt;Time&lt;/button&gt;&lt;/th&gt;</code
            >. A click or Enter or Space sets <code>sort-key</code> and <code>sort-direction</code>,
            writes <code>aria-sort</code> and then fires <code>au-sort</code>. You sort the rows in
            the handler. Click a header.`,
        )}
        <div class="table-usage__sample">
          <au-table sort-key="ms" sort-direction="ascending" @au-sort=${sortRows}>
            <table>
              <caption>
                Sortable benchmark results
              </caption>
              <thead>
                <tr>
                  ${sortHeader('name', 'Engine')} ${sortHeader('ms', 'Frame time (ms)', true)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td data-table-numeric>4.2</td>
                </tr>
                <tr>
                  <th scope="row">Signals</th>
                  <td data-table-numeric>5.6</td>
                </tr>
                <tr>
                  <th scope="row">Rx</th>
                  <td data-table-numeric>7.9</td>
                </tr>
                <tr>
                  <th scope="row">Zone</th>
                  <td data-table-numeric>12.4</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>data-table-sort="ms" sort-key="ms" @au-sort</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="sticky-header">
        ${usageHeading(
          '04 / STICKY HEADER',
          'Sticky inside a bounded scroller',
          html`<code>sticky-header</code> keeps the header row visible while the table scrolls
            inside its own region. The region must have a bounded block size:
            <code>--aurora-table-max-block-size</code>. A header cannot stick to the page while the
            table also scrolls sideways.`,
        )}
        <div class="table-usage__sample">
          <au-table sticky-header style="--aurora-table-max-block-size: 9rem">
            <table>
              <caption>
                Runs
              </caption>
              <thead>
                <tr>
                  <th scope="col">Run</th>
                  <th scope="col" data-table-numeric>Time (ms)</th>
                </tr>
              </thead>
              <tbody>
                ${stickyRows.map(
                  (run) =>
                    html`<tr>
                      <th scope="row">Run ${run}</th>
                      <td data-table-numeric>${(run * 1.3).toFixed(1)}</td>
                    </tr>`,
                )}
              </tbody>
            </table>
          </au-table>
          <code>sticky-header style="--aurora-table-max-block-size: 9rem"</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="overflow">
        ${usageHeading(
          '05 / OVERFLOW',
          'A focusable scroll region, only when needed',
          html`When the table is wider or taller than its box, the scroller becomes a named group
            with <code>tabindex="0"</code>, so a keyboard user can scroll it. It is named by
            <code>label</code>, else the caption, else "Table". It stays out of the Tab order when
            nothing overflows.`,
        )}
        <div class="table-usage__sample table-usage__sample--narrow">
          <au-table label="Wide results">
            <table class="table-usage__wide">
              <caption>
                Wide results
              </caption>
              <thead>
                <tr>
                  <th scope="col">Engine</th>
                  <th scope="col">Description</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td>A long description that needs more room than the box gives it</td>
                  <td>Another long cell so the table overflows sideways</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>label="Wide results"</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="numeric">
        ${usageHeading(
          '06 / NUMERIC COLUMNS',
          'End-aligned, tabular figures',
          html`<code>data-table-numeric</code> on a <code>th</code> and on each cell of its column
            aligns to the inline end with tabular numerals. A <code>&lt;col&gt;</code> cannot carry
            alignment, so the marker is per cell.`,
        )}
        <div class="table-usage__sample">
          <au-table>
            <table>
              <caption>
                Totals
              </caption>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col" data-table-numeric>Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Licences</th>
                  <td data-table-numeric>1,204.50</td>
                </tr>
                <tr>
                  <th scope="row">Support</th>
                  <td data-table-numeric>88.00</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>data-table-numeric</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="striped">
        ${usageHeading(
          '07 / STRIPED',
          'Every other body row',
          html`<code>striped</code> gives even <code>tbody</code> rows
            <code>--aurora-table-stripe-background</code>. Text keeps 4.5:1 on the stripe in every
            theme.`,
        )}
        <div class="table-usage__sample">
          <au-table striped>
            <table>
              <caption>
                Striped
              </caption>
              <thead>
                <tr>
                  <th scope="col">Engine</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td>Fast path</td>
                </tr>
                <tr>
                  <th scope="row">Rx</th>
                  <td>Steady</td>
                </tr>
                <tr>
                  <th scope="row">Zone</th>
                  <td>Heavy</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>striped</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="sizes">
        ${usageHeading(
          '08 / SIZES',
          'Small and medium',
          html`<code>size</code> is <code>small</code> or <code>medium</code> (the default). It maps
            the Flux <code>density</code> values: <code>compact</code> is <code>small</code>,
            <code>comfortable</code> is <code>medium</code>.`,
        )}
        <div class="table-usage__row">
          <div class="table-usage__sample">
            <au-table size="small">
              <table>
                <caption>
                  Small
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Engine</th>
                    <th scope="col">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Flux</th>
                    <td>Fast</td>
                  </tr>
                </tbody>
              </table>
            </au-table>
            <code>size="small"</code>
          </div>
          <div class="table-usage__sample">
            <au-table size="medium">
              <table>
                <caption>
                  Medium
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Engine</th>
                    <th scope="col">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Flux</th>
                    <td>Fast</td>
                  </tr>
                </tbody>
              </table>
            </au-table>
            <code>size="medium"</code>
          </div>
        </div>
      </section>

      <section class="table-usage__section" data-section="row-headers">
        ${usageHeading(
          '09 / ROW HEADERS',
          'th scope="row"',
          html`The first cell of a row can be a <code>th scope="row"</code>: it names the row for a
            screen reader and keeps the native bold weight.`,
        )}
        <div class="table-usage__sample">
          <au-table>
            <table>
              <caption>
                Row headers
              </caption>
              <thead>
                <tr>
                  <th scope="col">Engine</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td>Fast path</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>&lt;th scope="row"&gt;</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="api-reference">
        ${usageHeading(
          '10 / RICH CELLS',
          'An API reference',
          html`Cells are your own markup: <code>code</code> elements and a button per row work as in
            any table. This replaces a hand-written <code>div { overflow: auto }</code> shell, which
            has no tab stop and no name.`,
        )}
        <div class="table-usage__sample">
          <au-table label="Properties">
            <table>
              <caption>
                Properties
              </caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">Default</th>
                  <th scope="col">Copy</th>
                </tr>
              </thead>
              <tbody>
                ${apiRows.map(
                  ([name, type, fallback]) =>
                    html`<tr>
                      <th scope="row"><code>${name}</code></th>
                      <td><code>${type}</code></td>
                      <td><code>${fallback}</code></td>
                      <td>
                        <au-button
                          variant="ghost"
                          size="small"
                          aria-label=${`Copy ${name}`}
                          data-copy=${name}
                          @click=${copyName}
                          >Copy</au-button
                        >
                      </td>
                    </tr>`,
                )}
              </tbody>
            </table>
          </au-table>
          <code>&lt;td&gt;&lt;code&gt;…&lt;/code&gt;&lt;/td&gt;</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="static-html-sort">
        ${usageHeading(
          '11 / SORTING STATIC HTML',
          'Reorder the rows in the handler',
          html`The component reports the requested order and never moves a row. For a static table,
          reorder the DOM rows; for framework data, sort the array and let the framework render.`,
        )}
        <div class="table-usage__sample">
          <pre class="table-usage__code"><code>table.addEventListener('au-sort', ({ detail }) => {
  const body = table.querySelector('tbody');
  const column = [...table.querySelectorAll('thead th')]
    .findIndex((th) => th.dataset.tableSort === detail.key);
  const sign = detail.direction === 'ascending' ? 1 : -1;
  body.append(...[...body.rows].sort((a, b) =&gt;
    sign * collator.compare(a.cells[column].textContent, b.cells[column].textContent)));
});</code></pre>
        </div>
      </section>

      <section class="table-usage__section" data-section="shadow-root">
        ${usageHeading(
          '12 / INSIDE A SHADOW ROOT',
          'Adopt styles.css there too',
          html`The cell rules are global CSS with zero specificity. Inside a consumer's own shadow
            root, adopt <code>styles.css</code> there as well, or the table is unstyled.`,
        )}
        <div class="table-usage__sample">
          <pre class="table-usage__code"><code>const sheet = new CSSStyleSheet();
sheet.replaceSync(stylesText);
shadowRoot.adoptedStyleSheets = [sheet];</code></pre>
        </div>
      </section>

      <section class="table-usage__section" data-section="limits">
        ${usageHeading(
          '13 / LIMITS',
          'What it does not do',
          html`There is no virtualization, pagination, row selection, column resizing or hiding,
            filtering, expandable rows, <code>grid</code> role or arrow-key navigation. It does not
            announce the new order, and a header cannot stick to the page.`,
        )}
        <div class="table-usage__sample">
          <ul class="table-usage__list">
            <li>Keys of sortable headers must be unique.</li>
            <li>Do not bind <code>aria-sort</code>: the component owns it.</li>
            <li>
              A fixed <code>block-size</code> on the part is not detected: use max-block-size.
            </li>
          </ul>
        </div>
      </section>

      <section class="table-usage__section" data-section="rtl">
        ${usageHeading(
          '14 / RIGHT TO LEFT',
          'Logical layout',
          html`The sort indicator sits at the inline end, numeric cells align to the inline end and
          the caption to the inline start.`,
        )}
        <div class="table-usage__sample" dir="rtl">
          <au-table sort-key="ms" sort-direction="ascending">
            <table>
              <caption>
                نتائج
              </caption>
              <thead>
                <tr>
                  ${sortHeader('name', 'المحرك')} ${sortHeader('ms', 'الزمن', true)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td data-table-numeric>4.2</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>dir="rtl"</code>
        </div>
      </section>

      <section class="table-usage__section" data-section="theming">
        ${usageHeading(
          '15 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-table-*</code> property with a fallback to a semantic
            token. Forced colors use system colors, reduced motion removes the hover transition, and
            print drops the scroller and the sticky header.`,
        )}
        <div class="table-usage__sample">
          <au-table class="table-usage__themed" striped>
            <table>
              <caption>
                Themed
              </caption>
              <thead>
                <tr>
                  <th scope="col">Engine</th>
                  <th scope="col">Notes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Flux</th>
                  <td>Fast path</td>
                </tr>
                <tr>
                  <th scope="row">Rx</th>
                  <td>Steady</td>
                </tr>
              </tbody>
            </table>
          </au-table>
          <code>--aurora-table-header-background, --aurora-table-cell-padding-inline</code>
        </div>
      </section>
    </main>
  `,
};
