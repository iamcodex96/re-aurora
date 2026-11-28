import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { contrastRatio } from './helpers/button';
import { paintThemedCanvas } from './helpers/contrast';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  analyze,
  applyTheme,
  axSubtree,
  axSubtreeFlat,
  expectNoSeriousViolations,
  focusChain,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/Table';
const POLL = { timeout: 5000 };
const STYLES = '<link rel="stylesheet" href="/dist/styles.css">';

const openTableStory = (page: Page, request: APIRequestContext, name: string): Promise<void> =>
  openStoryAt(page, request, TITLE, name, 'au-table >> nth=0');

/**
 * A consumer page: the built `au-table` module and `/dist/styles.css` (the cell rules live there),
 * the document title and language that axe needs (DD-18) and the themed canvas.
 */
async function openPage(page: Page, markup: string): Promise<void> {
  await openModuleFixture(page, 'au-table', `${STYLES}${markup}`);
  await page.waitForFunction(
    () => getComputedStyle(document.documentElement).getPropertyValue('--aurora-color-text') !== '',
  );
  await page.evaluate(() => {
    document.title = 'Table';
    document.documentElement.lang = 'en';
  });
  await paintThemedCanvas(page);
  await frames(page, 2);
}

const bodyRows = (count: number, numeric = true): string =>
  Array.from(
    { length: count },
    (_, index) =>
      `<tr><th scope="row">Run ${index + 1}</th><td${numeric ? ' data-table-numeric' : ''}>${(
        (index + 1) *
        1.5
      ).toFixed(1)}</td><td>Note ${index + 1}</td></tr>`,
  ).join('');

/** The fixture of the spec (FT): a caption, two sortable headers, a plain one and rows. */
const tableMarkup = (
  options: { caption?: string | null; rows?: number; style?: string } = {},
): string => {
  const caption = options.caption === undefined ? 'Benchmark results' : options.caption;
  return `<table${options.style ? ` style="${options.style}"` : ''}>
    ${caption === null ? '' : `<caption>${caption}</caption>`}
    <thead><tr>
      <th scope="col" data-table-sort="name"><button type="button">Name</button></th>
      <th scope="col" data-table-sort="ms" data-table-numeric><button type="button">Time</button></th>
      <th scope="col">Notes</th>
    </tr></thead>
    <tbody>${bodyRows(options.rows ?? 3)}</tbody>
  </table>`;
};

/** Reorders the tbody rows by the text of the column with the key: the consumer's `au-sort` handler. */
const INSTALL_SORT_HANDLER = (): void => {
  const collator = new Intl.Collator(undefined, { numeric: true });
  const host = document.querySelector('au-table') as HTMLElement;
  (window as unknown as { __sorts: unknown[] }).__sorts = [];
  document.addEventListener('au-sort', (event) => {
    const detail = (event as CustomEvent<{ key: string; direction: string }>).detail;
    (window as unknown as { __sorts: unknown[] }).__sorts.push({
      target: (event.target as Element).localName,
      detail,
    });
  });
  host.addEventListener('au-sort', (event) => {
    const { key, direction } = (event as CustomEvent<{ key: string; direction: string }>).detail;
    const table = host.querySelector('table') as HTMLTableElement;
    const index = Array.from(
      (table.tHead as HTMLTableSectionElement).rows[0]?.cells ?? [],
    ).findIndex((cell) => cell.getAttribute('data-table-sort') === key);
    const body = table.tBodies[0] as HTMLTableSectionElement;
    const sign = direction === 'ascending' ? 1 : -1;
    body.append(
      ...Array.from(body.rows).sort(
        (a, b) =>
          sign *
          collator.compare(a.cells[index]?.textContent ?? '', b.cells[index]?.textContent ?? ''),
      ),
    );
  });
};

const sorts = (page: Page): Promise<Array<{ target: string; detail: unknown }>> =>
  page.evaluate(
    () => (window as unknown as { __sorts: Array<{ target: string; detail: unknown }> }).__sorts,
  );

/** A computed property of a light-DOM element, optionally of a pseudo-element. */
const styleOf = (
  page: Page,
  selector: string,
  property: string,
  pseudo: string | null = null,
): Promise<string> =>
  page.evaluate(
    ([target, prop, pseudoElement]) => {
      const element = document.querySelector(target as string);
      if (!element) throw new Error(`not found: ${target as string}`);
      return getComputedStyle(
        element,
        (pseudoElement as string | null) ?? undefined,
      ).getPropertyValue(prop as string);
    },
    [selector, property, pseudo] as const,
  );

/** A computed property of the shadow scroller of the first table. */
const scrollerStyle = (page: Page, property: string): Promise<string> =>
  page.evaluate(
    (prop) =>
      getComputedStyle(
        document
          .querySelector('au-table')
          ?.shadowRoot?.querySelector('[part="scroller"]') as Element,
      ).getPropertyValue(prop),
    property,
  );

/** The text of an element as a range box, so the content of a flex button can be measured. */
const textBox = (page: Page, selector: string) =>
  page.evaluate((target) => {
    const element = document.querySelector(target) as Element;
    const range = document.createRange();
    range.selectNodeContents(element);
    const { left, right, top, bottom } = range.getBoundingClientRect();
    return { left, right, top, bottom, centerX: (left + right) / 2 };
  }, selector);

const boxOf = (page: Page, selector: string) =>
  page.evaluate((target) => {
    const { left, right, top, bottom, width, height } = (
      document.querySelector(target) as Element
    ).getBoundingClientRect();
    return { left, right, top, bottom, width, height, centerX: left + width / 2 };
  }, selector);

const scrollerAttributes = (page: Page) =>
  page.evaluate(() => {
    const host = document.querySelector('au-table') as HTMLElement;
    const scroller = host.shadowRoot?.querySelector('[part="scroller"]') as HTMLElement;
    return {
      tabindex: scroller.getAttribute('tabindex'),
      role: scroller.getAttribute('role'),
      label: scroller.getAttribute('aria-label'),
      scrollable: host.hasAttribute('scrollable'),
    };
  });

/** Tab order from the button before the table to the button after it (measured, see the report). */
const ORDER_AFTER_BEFORE = ['scroller', 'Name', 'Time', 'After'];

const NO_ATTRIBUTES = { tabindex: null, role: null, label: null, scrollable: false };

test.describe('Given au-table in Storybook', () => {
  test('AC-9.TB8 When the Variants story is shown, Then the AX tree has a table named by its caption with rows, headers named by their button text and cells, and axe is clean', async ({
    page,
    request,
  }) => {
    await openTableStory(page, request, 'Variants');
    await expect(page.locator('au-table table')).not.toHaveCount(0);

    const table = await axSubtreeFlat(page, 'table', 'Sorted ascending');
    expect(table, 'a table named "Sorted ascending" must be in the AX tree').not.toBeNull();
    const nodes = table?.nodes ?? [];
    expect(nodes.some((node) => node.role === 'row')).toBe(true);
    expect(nodes.some((node) => node.role === 'cell')).toBe(true);
    const headers = nodes.filter((node) => node.role === 'columnheader').map((node) => node.name);
    expect(headers).toEqual(['Engine', 'Frame time (ms)']);
    expect(nodes.filter((node) => node.role === 'button').map((node) => node.name)).toEqual([
      'Engine',
      'Frame time (ms)',
    ]);

    const state = await page.evaluate(() => {
      const host = document.querySelector('[data-variant="sorted-ascending"] au-table') as Element;
      const headers = Array.from(host.querySelectorAll('th[data-table-sort]'));
      const focusable = headers.map((header) => {
        const button = header.querySelector('button') as HTMLButtonElement;
        button.focus();
        return document.activeElement === button;
      });
      return {
        focusable,
        sorted: host.querySelector('th[data-table-sort="ms"]')?.getAttribute('aria-sort'),
        direction: host.getAttribute('sort-direction'),
        other: host.querySelector('th[data-table-sort="name"]')?.getAttribute('aria-sort'),
      };
    });
    expect(state.focusable).toEqual([true, true]);
    expect(state.sorted).toBe(state.direction);
    expect(state.other).toBeNull();
    await expectNoSeriousViolations(page);
  });
});

test.describe('Given au-table in a module fixture', () => {
  test('AC-9.TB9 When a sortable header is used with the keyboard, Then focus moves through the buttons, Enter and Space sort once each, the handler reorders the rows and focus stays', async ({
    page,
  }) => {
    await openPage(
      page,
      `<button id="before" type="button">Before</button>
       <au-table>${tableMarkup()}</au-table>
       <button id="after" type="button">After</button>`,
    );
    await page.evaluate(INSTALL_SORT_HANDLER);

    await page.focus('#before');
    const visited: string[] = [];
    for (let step = 0; step < 3; step += 1) {
      await page.keyboard.press('Tab');
      visited.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
    }
    expect(visited).toEqual(['Name', 'Time', 'After']);

    await page.focus('th[data-table-sort="ms"] button');
    const rowNames = () =>
      page.evaluate(() =>
        Array.from(
          document.querySelectorAll('tbody tr'),
          (row) => (row as HTMLTableRowElement).cells[0]?.textContent,
        ),
      );
    expect(await rowNames()).toEqual(['Run 1', 'Run 2', 'Run 3']);
    await page.keyboard.press('Enter');
    expect(await sorts(page)).toEqual([
      { target: 'au-table', detail: { key: 'ms', direction: 'ascending' } },
    ]);
    // Ascending by the text of the time column: 1.5, 3.0, 4.5.
    expect(await rowNames()).toEqual(['Run 1', 'Run 2', 'Run 3']);
    expect(
      await page.evaluate(() => (document.activeElement as HTMLElement).textContent?.trim()),
    ).toBe('Time');

    await page.keyboard.press('Space');
    expect(await sorts(page)).toHaveLength(2);
    expect((await sorts(page))[1]?.detail).toEqual({ key: 'ms', direction: 'descending' });
    expect(await rowNames()).toEqual(['Run 3', 'Run 2', 'Run 1']);
    expect(
      await page.evaluate(() => (document.activeElement as HTMLElement).textContent?.trim()),
    ).toBe('Time');

    // The ring is inset: the button box inflated by outline width plus offset stays inside its th.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const button = document.activeElement as HTMLElement;
      const style = getComputedStyle(button);
      const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      const box = button.getBoundingClientRect();
      const cell = (button.closest('th') as HTMLElement).getBoundingClientRect();
      return {
        visible: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
        reach,
        inside:
          box.left - reach >= cell.left - 0.5 &&
          box.right + reach <= cell.right + 0.5 &&
          box.top - reach >= cell.top - 0.5 &&
          box.bottom + reach <= cell.bottom + 0.5,
      };
    });
    expect(ring.visible).toBe(true);
    expect(ring.inside).toBe(true);
    // Inset: the outline is drawn inside the button box, so it reaches no further than its edge.
    expect(ring.reach).toBeLessThanOrEqual(0);
  });

  test('AC-9.TB10 When the table overflows, Then the scroller is a named focusable group that arrow keys scroll, named by label, caption text or the default', async ({
    page,
  }) => {
    await openPage(
      page,
      `<button id="before" type="button">Before</button>
       <div style="inline-size: 320px"><au-table id="t">${tableMarkup({ style: 'min-inline-size: 48rem' })}</au-table></div>
       <button id="after" type="button">After</button>`,
    );
    const scroller = page.locator('#t [part="scroller"]');
    await expect(scroller).toHaveAttribute('tabindex', '0', POLL);
    await expect(page.locator('#t')).toHaveAttribute('scrollable', '');
    const group = await axSubtree(page, 'group', 'Benchmark results');
    expect(group, 'a group named "Benchmark results"').not.toBeNull();
    expect(JSON.stringify(group)).toContain('"role":"table"');

    // The scroller is reachable with Tab. It is the ancestor of the slotted table in the flat tree, so
    // the browser visits it before the sort buttons (design finding: the spec text says after).
    await page.focus('#before');
    const order: string[] = [];
    for (let step = 0; step < 4; step += 1) {
      await page.keyboard.press('Tab');
      order.push(
        await page.evaluate(() => {
          const active = document.activeElement as HTMLElement;
          return active.shadowRoot?.activeElement
            ? 'scroller'
            : (active.textContent?.trim() ?? active.localName);
        }),
      );
    }
    expect(order).toEqual(ORDER_AFTER_BEFORE);

    await page.evaluate(() =>
      (
        document.querySelector('#t')?.shadowRoot?.querySelector('[part="scroller"]') as HTMLElement
      ).focus(),
    );
    await page.keyboard.press('ArrowRight');
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.querySelector('#t')?.shadowRoot?.querySelector('[part="scroller"]')
                ?.scrollLeft ?? 0,
          ),
        POLL,
      )
      .toBeGreaterThan(0);

    const results = await analyze(
      new AxeBuilder({ page }).withRules(['scrollable-region-focusable']),
    );
    expect(results.violations).toEqual([]);

    await page.evaluate(() => document.querySelector('#t')?.setAttribute('label', 'Résultats'));
    await expect
      .poll(async () => (await axSubtree(page, 'group', 'Résultats')) !== null, POLL)
      .toBe(true);

    await page.evaluate(() => {
      document.querySelector('#t')?.removeAttribute('label');
      document.querySelector('#t caption')?.remove();
    });
    await expect
      .poll(async () => (await axSubtree(page, 'group', 'Table')) !== null, POLL)
      .toBe(true);

    await page.evaluate(() => {
      const caption = document.createElement('caption');
      caption.textContent = 'First name';
      document.querySelector('#t table')?.prepend(caption);
    });
    await expect
      .poll(async () => (await axSubtree(page, 'group', 'First name')) !== null, POLL)
      .toBe(true);
    // Vue updates text by writing the nodeValue of the text node.
    await page.evaluate(() => {
      (document.querySelector('#t caption')?.firstChild as Text).nodeValue = 'Second name';
    });
    await expect
      .poll(async () => (await axSubtree(page, 'group', 'Second name')) !== null, POLL)
      .toBe(true);
  });

  test('AC-9.TB11 When the overflow comes and goes, Then the scroller attributes follow it, also for a growing cell, and a focused scroller keeps them until focus leaves', async ({
    page,
  }) => {
    await openPage(
      page,
      `<button id="before" type="button">Before</button>
       <div id="box" style="inline-size: 320px"><au-table id="t">${tableMarkup({ style: 'min-inline-size: 48rem' })}</au-table></div>
       <button id="after" type="button">After</button>`,
    );
    await expect
      .poll(() => scrollerAttributes(page), POLL)
      .toMatchObject({ tabindex: '0', scrollable: true });

    await page.evaluate(
      () => ((document.querySelector('#box') as HTMLElement).style.inlineSize = '2000px'),
    );
    await expect.poll(() => scrollerAttributes(page), POLL).toEqual(NO_ATTRIBUTES);

    // A cell that grows overflows without any size change of the scroller.
    await page.evaluate(() => {
      (document.querySelector('#box') as HTMLElement).style.inlineSize = '400px';
      (document.querySelector('#t table') as HTMLElement).style.minInlineSize = '0';
    });
    await expect.poll(() => scrollerAttributes(page), POLL).toEqual(NO_ATTRIBUTES);
    await page.evaluate(() => {
      const cell = document.querySelector('tbody td:last-child') as HTMLElement;
      cell.style.whiteSpace = 'nowrap';
      cell.textContent = 'x'.repeat(200);
    });
    await expect
      .poll(() => scrollerAttributes(page), POLL)
      .toMatchObject({ tabindex: '0', scrollable: true });

    // A focused scroller keeps its attributes after the overflow ended, and drops them on blur.
    await page.evaluate(() =>
      (
        document.querySelector('#t')?.shadowRoot?.querySelector('[part="scroller"]') as HTMLElement
      ).focus(),
    );
    await page.evaluate(
      () => ((document.querySelector('#box') as HTMLElement).style.inlineSize = '4000px'),
    );
    await frames(page, 4);
    expect((await scrollerAttributes(page)).tabindex).toBe('0');
    await page.keyboard.press('Tab');
    await expect.poll(() => scrollerAttributes(page), POLL).toEqual(NO_ATTRIBUTES);
  });

  test('AC-9.TB12 When the header is sticky in a bounded scroller, Then it sticks to the scroller and covers the body; without sticky-header it scrolls away', async ({
    page,
  }) => {
    const markup = (sticky: boolean) =>
      `<au-table ${sticky ? 'sticky-header' : ''} style="--aurora-table-max-block-size: 12rem">${tableMarkup({ rows: 40 })}</au-table>`;
    const measure = () =>
      page.evaluate(() => {
        const scroller = document
          .querySelector('au-table')
          ?.shadowRoot?.querySelector('[part="scroller"]') as HTMLElement;
        scroller.scrollTop = 300;
        return new Promise<{
          height: number;
          scrollTop: number;
          scrollerTop: number;
          headerTop: number;
          hitIsHeader: boolean;
        }>((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const header = document.querySelector('thead th') as HTMLElement;
              const box = scroller.getBoundingClientRect();
              const headerBox = header.getBoundingClientRect();
              const hit = document.elementFromPoint(
                headerBox.left + headerBox.width / 2,
                box.top + 4,
              );
              resolve({
                height: box.height,
                scrollTop: scroller.scrollTop,
                scrollerTop: box.top,
                headerTop: headerBox.top,
                hitIsHeader: hit === header || header.contains(hit),
              });
            }),
          ),
        );
      });

    await openPage(page, markup(true));
    const sticky = await measure();
    expect(sticky.height).toBeLessThanOrEqual(192);
    expect(sticky.scrollTop).toBeGreaterThan(0);
    expect(Math.abs(sticky.headerTop - sticky.scrollerTop)).toBeLessThanOrEqual(1);
    expect(sticky.hitIsHeader).toBe(true);

    await openPage(page, markup(false));
    const plain = await measure();
    expect(plain.headerTop).toBeLessThan(plain.scrollerTop - 1);
  });

  test('AC-9.TB13 When sticky-header has no block-size limit, Then one warning is logged and the header does not stick to the page', async ({
    page,
  }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning') warnings.push(message.text());
    });
    await openPage(
      page,
      `<au-table sticky-header>${tableMarkup({ rows: 40 })}</au-table>
       <au-table sticky-header>${tableMarkup({ rows: 5 })}</au-table>`,
    );
    await frames(page, 4);
    const own = warnings.filter(
      (text) => text.includes('au-table') && text.includes('sticky-header'),
    );
    expect(own).toHaveLength(1);

    const top = await page.evaluate(() => {
      const table = document.querySelector('au-table') as HTMLElement;
      window.scrollTo(0, table.getBoundingClientRect().top + window.scrollY + 100);
      return new Promise<number>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            resolve(
              (document.querySelector('thead th') as HTMLElement).getBoundingClientRect().top,
            ),
          ),
        ),
      );
    });
    expect(top).toBeLessThan(0);
  });

  test('AC-9.TB14 When striped, numeric and small are set, Then the cells compute the stripe, the numeric alignment and the compact padding', async ({
    page,
  }) => {
    await openPage(
      page,
      `<au-table id="striped" striped>${tableMarkup({ rows: 4 })}</au-table>
       <au-table id="plain">${tableMarkup({ rows: 2 })}</au-table>
       <au-table id="small" size="small">${tableMarkup({ rows: 2 })}</au-table>`,
    );
    const stripe = await probe(
      page,
      'background',
      'color-mix(in srgb, var(--aurora-color-text) 4%, var(--aurora-color-canvas))',
    );
    const transparent = 'rgba(0, 0, 0, 0)';
    const background = (selector: string) => styleOf(page, selector, 'background-color');
    expect(await background('#striped tbody tr:nth-child(2) td')).toBe(stripe);
    expect(await background('#striped tbody tr:nth-child(4) td')).toBe(stripe);
    expect(await background('#striped tbody tr:nth-child(1) td')).toBe(transparent);
    expect(await background('#striped tbody tr:nth-child(3) td')).toBe(transparent);
    expect(await background('#plain tbody tr:nth-child(2) td')).toBe(transparent);
    expect(await background('#plain tbody tr:nth-child(1) td')).toBe(transparent);

    for (const selector of [
      '#plain thead th[data-table-numeric]',
      '#plain tbody td[data-table-numeric]',
    ]) {
      expect(await styleOf(page, selector, 'text-align')).toBe('end');
      expect(await styleOf(page, selector, 'font-variant-numeric')).toBe('tabular-nums');
    }
    expect(await styleOf(page, '#plain thead th:first-child', 'text-align')).toBe('start');

    const alignment = await page.evaluate(() => {
      const cell = document.querySelector('#plain thead th[data-table-numeric]') as HTMLElement;
      const button = cell.querySelector('button') as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(button);
      return {
        gap: cell.getBoundingClientRect().right - range.getBoundingClientRect().right,
        padding: parseFloat(getComputedStyle(cell).paddingRight),
      };
    });
    expect(Math.abs(alignment.gap - alignment.padding)).toBeLessThanOrEqual(1);

    const smallPadding = await page.evaluate(() => {
      const probeElement = document.createElement('div');
      probeElement.style.paddingTop = 'var(--aurora-spacing-extra-small)';
      document.body.append(probeElement);
      const expected = getComputedStyle(probeElement).paddingTop;
      probeElement.remove();
      return {
        expected,
        small: getComputedStyle(document.querySelector('#small tbody td') as Element)
          .paddingBlockStart,
        medium: getComputedStyle(document.querySelector('#plain tbody td') as Element)
          .paddingBlockStart,
      };
    });
    expect(smallPadding.small).toBe(smallPadding.expected);
    expect(smallPadding.medium).not.toBe(smallPadding.small);
  });

  test('AC-9.TB16 When sortable headers are unsorted, ascending and descending, Then the indicator is a distinct silent shape per state, and RTL mirrors the layout', async ({
    page,
  }) => {
    await openPage(
      page,
      `<au-table id="states" sort-key="a" sort-direction="descending">
        <table><caption>States</caption><thead><tr>
          <th id="unsorted" scope="col" data-table-sort="u"><button type="button">Unsorted</button></th>
          <th id="asc" scope="col" data-table-sort="b"><button type="button">Ascending</button></th>
          <th id="desc" scope="col" data-table-sort="a"><button type="button">Descending</button></th>
          <th id="plain" scope="col"><button type="button">Plain</button></th>
          <th id="plain-text" scope="col">Text</th>
        </tr></thead><tbody><tr><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td></tr></tbody></table>
      </au-table>`,
    );
    // The component owns aria-sort, so each state is produced by the properties.
    await page.evaluate(() => {
      const host = document.querySelector('#states') as HTMLElement;
      host.setAttribute('sort-key', 'b');
      host.setAttribute('sort-direction', 'ascending');
    });
    await expect(page.locator('#asc')).toHaveAttribute('aria-sort', 'ascending');
    const unsorted = await styleOf(page, '#unsorted button', 'content', '::after');
    const ascending = await styleOf(page, '#asc button', 'content', '::after');
    await page.evaluate(() => {
      const host = document.querySelector('#states') as HTMLElement;
      host.setAttribute('sort-key', 'a');
      host.setAttribute('sort-direction', 'descending');
    });
    await expect(page.locator('#desc')).toHaveAttribute('aria-sort', 'descending');
    const descending = await styleOf(page, '#desc button', 'content', '::after');
    for (const content of [unsorted, ascending, descending]) {
      expect(content).not.toBe('none');
      expect(content).not.toBe('normal');
      expect(content).toMatch(/\/ ""$/);
    }
    expect(new Set([unsorted, ascending, descending]).size).toBe(3);
    for (const selector of ['#plain button', '#plain-text', '#plain']) {
      expect(['none', 'normal']).toContain(await styleOf(page, selector, 'content', '::after'));
    }

    // RTL: the indicator sits at the inline end (left), the text starts on the right.
    await page.evaluate(() => document.body.setAttribute('dir', 'rtl'));
    await frames(page, 2);
    const button = await boxOf(page, '#desc button');
    const text = await textBox(page, '#desc button');
    expect(text.centerX).toBeGreaterThan(button.centerX);
    const rtl = await page.evaluate(() => {
      const caption = document.querySelector('#states caption') as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(caption);
      return {
        captionGap: caption.getBoundingClientRect().right - range.getBoundingClientRect().right,
        captionPadding: parseFloat(getComputedStyle(caption).paddingRight),
      };
    });
    expect(Math.abs(rtl.captionGap - rtl.captionPadding)).toBeLessThanOrEqual(1);

    await page.evaluate(() =>
      document.querySelector('#states tbody td')?.setAttribute('data-table-numeric', ''),
    );
    const numeric = await page.evaluate(() => {
      const cell = document.querySelector('#states tbody td') as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(cell);
      return {
        gap: range.getBoundingClientRect().left - cell.getBoundingClientRect().left,
        padding: parseFloat(getComputedStyle(cell).paddingLeft),
      };
    });
    expect(Math.abs(numeric.gap - numeric.padding)).toBeLessThanOrEqual(1);
  });

  test('AC-9.TB17 When forced colors are active, Then the table uses system colors and the indicator stays visible', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openPage(
      page,
      `<au-table id="t" striped sort-key="ms" style="--aurora-table-max-block-size: 6rem">${tableMarkup({ rows: 6 })}</au-table>`,
    );
    const system = (color: string) => probe(page, 'color', color);
    const background = (color: string) => probe(page, 'background', color);
    expect(await styleOf(page, 'thead th:first-child', 'background-color')).toBe(
      await background('Canvas'),
    );
    expect(await styleOf(page, 'thead th:first-child', 'color')).toBe(await system('CanvasText'));
    expect(
      parseFloat(await styleOf(page, 'tbody td', 'border-bottom-width')),
    ).toBeGreaterThanOrEqual(1);
    expect(await styleOf(page, 'tbody td', 'border-bottom-color')).toBe(await system('CanvasText'));
    expect(await styleOf(page, 'thead th:first-child button', 'color')).toBe(
      await system('ButtonText'),
    );
    const indicator = await styleOf(page, 'thead th:first-child button', 'content', '::after');
    expect(['none', 'normal', '""']).not.toContain(indicator);
    expect(await styleOf(page, 'thead th:first-child button', 'color', '::after')).toBe(
      await system('ButtonText'),
    );
    expect(await styleOf(page, 'tbody tr:nth-child(2) td', 'background-color')).toBe(
      await background('Canvas'),
    );

    await expect.poll(() => scrollerAttributes(page), POLL).toMatchObject({ tabindex: '0' });
    // Tab reaches the scroller first, then the first sort button.
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#t > div');
    expect(await scrollerStyle(page, 'outline-color')).toBe(await system('Highlight'));
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('button');
    expect(await styleOf(page, 'thead th:first-child button', 'outline-color')).toBe(
      await system('Highlight'),
    );
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`AC-9.TB18 When reduced motion is ${reducedMotion}, Then the sort button transition follows the preference and nothing animates`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openPage(page, `<au-table id="t" sort-key="ms">${tableMarkup()}</au-table>`);
      const durations = await page.evaluate(() => {
        const read = (element: Element) => getComputedStyle(element).transitionDuration;
        return {
          buttons: Array.from(document.querySelectorAll('th button'), read),
          headers: Array.from(document.querySelectorAll('th'), read),
          scroller: read(
            document.querySelector('#t')?.shadowRoot?.querySelector('[part="scroller"]') as Element,
          ),
        };
      });
      if (reducedMotion === 'reduce') {
        for (const value of [...durations.buttons, ...durations.headers, durations.scroller]) {
          expect(value).toBe('0s');
        }
      } else {
        for (const value of durations.buttons) expect(parseFloat(value)).toBeGreaterThan(0);
      }
      const animated = await page.evaluate(() => {
        const elements = [
          ...Array.from(document.querySelectorAll('au-table, au-table *')),
          ...Array.from(document.querySelector('#t')?.shadowRoot?.querySelectorAll('*') ?? []),
        ];
        return elements.filter((element) => getComputedStyle(element).animationName !== 'none')
          .length;
      });
      expect(animated).toBe(0);
    });
  }

  test('AC-9.TB19 When a consumer overrides a cell rule or a token, Then the zero-specificity rules lose and a nested table is not styled', async ({
    page,
  }) => {
    await openPage(
      page,
      `<style>au-table td { padding: 0 }</style>
       <au-table id="rule">${tableMarkup({ rows: 2 })}</au-table>
       <au-table id="token" style="--aurora-table-cell-padding-inline: 3px">${tableMarkup({ rows: 2 })}</au-table>
       <au-table id="nested"><table><caption>Outer</caption><thead><tr><th scope="col">A</th></tr></thead>
         <tbody><tr><td><table id="inner"><tbody><tr><td id="inner-cell">Inner</td></tr></tbody></table></td></tr></tbody></table></au-table>`,
    );
    expect(await styleOf(page, '#rule tbody td', 'padding-top')).toBe('0px');
    expect(await styleOf(page, '#rule tbody td', 'padding-left')).toBe('0px');
    expect(await styleOf(page, '#token thead th:last-child', 'padding-left')).toBe('3px');
    expect(await styleOf(page, '#token thead th:last-child', 'padding-right')).toBe('3px');
    const nested = await page.evaluate(() => {
      const cell = getComputedStyle(document.querySelector('#inner-cell') as Element);
      const outer = getComputedStyle(document.querySelector('#nested thead th') as Element);
      return {
        innerBorder: cell.borderBottomWidth,
        innerPadding: cell.paddingLeft,
        outerPadding: outer.paddingLeft,
        innerDisplay: getComputedStyle(document.querySelector('#inner') as Element).display,
      };
    });
    expect(nested.innerBorder).toBe('0px');
    expect(nested.innerPadding).not.toBe(nested.outerPadding);
    expect(nested.innerDisplay).toBe('table');
  });

  test('AC-9.TB20 When printed, Then the scroller is not clipped and the header is not sticky', async ({
    page,
  }) => {
    await openPage(
      page,
      `<au-table sticky-header style="--aurora-table-max-block-size: 8rem">${tableMarkup({ rows: 30 })}</au-table>`,
    );
    expect(await scrollerStyle(page, 'max-block-size')).toBe('128px');
    await page.emulateMedia({ media: 'print' });
    await frames(page, 2);
    expect(await scrollerStyle(page, 'overflow')).toBe('visible');
    expect(await scrollerStyle(page, 'max-block-size')).toBe('none');
    expect(await styleOf(page, 'thead th', 'position')).toBe('static');
  });

  test('AC-9.TB21 When the element is not defined, Then the table is already styled and semantic; a module that imports only au-table sorts', async ({
    page,
  }) => {
    await page.route('**/no-script.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head><title>Table</title>${STYLES}</head><body>
          <au-table>${tableMarkup()}</au-table></body></html>`,
      }),
    );
    await page.goto('/no-script.html');
    await page.waitForFunction(
      () =>
        getComputedStyle(document.documentElement).getPropertyValue('--aurora-color-text') !== '',
    );
    expect(await page.evaluate(() => customElements.get('au-table'))).toBeUndefined();
    expect(await styleOf(page, 'au-table', 'display')).toBe('block');
    expect(await styleOf(page, 'table', 'display')).toBe('table');
    const expected = await page.evaluate(() => {
      const element = document.createElement('div');
      element.style.paddingTop = 'var(--aurora-spacing-small)';
      element.style.paddingLeft = 'var(--aurora-spacing-medium)';
      document.body.append(element);
      const style = getComputedStyle(element);
      const values = { block: style.paddingTop, inline: style.paddingLeft };
      element.remove();
      return values;
    });
    expect(await styleOf(page, 'thead th', 'padding-top')).toBe(expected.block);
    expect(await styleOf(page, 'thead th', 'padding-left')).toBe(expected.inline);
    const tree = await axSubtreeFlat(page, 'table', 'Benchmark results');
    expect(tree?.nodes.filter((node) => node.role === 'columnheader')).toHaveLength(3);

    await openModuleFixture(page, 'au-table', `${STYLES}<au-table>${tableMarkup()}</au-table>`);
    expect(await page.evaluate(() => customElements.get('au-icon'))).toBeUndefined();
    await page.click('th[data-table-sort="ms"] button');
    await expect(page.locator('au-table')).toHaveAttribute('sort-key', 'ms');
    await expect(page.locator('th[data-table-sort="ms"]')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });
});

test.describe('Given au-table in every theme', () => {
  for (const appearance of THEMES) {
    test(`AC-9.TB15 When the Variants story is shown in ${appearance.name}, Then axe is clean and the header, body and caption text reach 4.5:1 on opaque headers`, async ({
      page,
      request,
    }) => {
      await openTableStory(page, request, 'Variants');
      await applyTheme(page, appearance.theme, appearance.scheme);
      await paintThemedCanvas(page);
      await frames(page, 2);
      await expectNoSeriousViolations(page);

      const canvas = await probe(page, 'background', 'var(--aurora-color-canvas)');
      const colors = await page.evaluate(() => {
        const style = (selector: string) =>
          getComputedStyle(document.querySelector(selector) as Element);
        const striped = '[data-variant="striped"] au-table';
        return {
          headerBackground: style('[data-variant="plain"] thead th').backgroundColor,
          headerColor: style('[data-variant="plain"] thead th').color,
          bodyColor: style('[data-variant="plain"] tbody td').color,
          stripeBackground: style(`${striped} tbody tr:nth-child(2) td`).backgroundColor,
          stripeColor: style(`${striped} tbody tr:nth-child(2) td`).color,
          captionColor: style('[data-variant="plain"] caption').color,
        };
      });
      const alpha = (value: string): number => {
        const slash = value.match(/\/\s*([\d.]+)\s*\)/);
        if (slash) return Number(slash[1]);
        const parts = value.startsWith('rgba') ? value.match(/[\d.]+/g) : null;
        return parts && parts.length === 4 ? Number(parts[3]) : 1;
      };
      expect(alpha(colors.headerBackground)).toBe(1);
      expect(alpha(colors.stripeBackground)).toBe(1);
      expect(contrastRatio(colors.headerColor, colors.headerBackground)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrastRatio(colors.bodyColor, canvas)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(colors.stripeColor, colors.stripeBackground)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(contrastRatio(colors.captionColor, canvas)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test.describe('Given the au-table stories', () => {
  test('AC-9.TB22 When the stories are listed and the Usage story is read, Then there are exactly three stories, fifteen sections and a working sort and API reference', async ({
    page,
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="basic"]');
    for (const section of [
      'basic',
      'caption',
      'sortable',
      'sticky-header',
      'overflow',
      'numeric',
      'striped',
      'sizes',
      'row-headers',
      'api-reference',
      'static-html-sort',
      'shadow-root',
      'limits',
      'rtl',
      'theming',
    ]) {
      await expect(page.locator(`[data-section="${section}"]`)).toHaveCount(1);
    }

    const disabled = await page.evaluate(() => {
      const preview = (
        window as unknown as {
          __STORYBOOK_PREVIEW__?: {
            currentRender?: { story?: { parameters?: { controls?: { disable?: boolean } } } };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      return preview?.currentRender?.story?.parameters?.controls?.disable;
    });
    expect(disabled).toBe(true);

    const order = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-section="sortable"] tbody tr'), (row) =>
          (row as HTMLTableRowElement).cells[0]?.textContent?.trim(),
        ),
      );
    const before = await order();
    await page.click('[data-section="sortable"] th[data-table-sort="name"] button');
    await expect.poll(order, POLL).not.toEqual(before);
    expect(await order()).toEqual([...(await order())].sort());

    const api = page.locator('[data-section="api-reference"]');
    const rows = await api.locator('tbody tr').count();
    expect(rows).toBeGreaterThan(0);
    expect(await api.locator('tbody tr td code').count()).toBeGreaterThanOrEqual(rows);
    expect(await api.locator('tbody tr au-button').count()).toBe(rows);
    const results = await analyze(
      new AxeBuilder({ page })
        .include('[data-section="api-reference"]')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']),
    );
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});
