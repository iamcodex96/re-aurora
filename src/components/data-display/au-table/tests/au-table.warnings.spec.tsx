import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

// One document per file: the warn-once registry is per document, so each scenario below owns one
// warning key and is exact only for the first render of that key in this file. The "valid fixture
// logs nothing" case is first, so it cannot pass only because a later key was already cached.
async function renderWarned(markup: string) {
  expect(
    customElements.get('au-table'),
    'au-table must be a registered custom element',
  ).toBeDefined();
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const first = await render(markup);
  await render(markup, { clearStage: false });
  await first.waitForChanges();
  await new Promise<void>((resolve) => setTimeout(resolve, 80));
  await first.waitForChanges();
  return { first, messages: warn.mock.calls.map((call) => String(call[0])) };
}

const SORTABLE = `<thead><tr>
    <th scope="col" data-table-sort="name"><button type="button">Name</button></th>
    <th scope="col" data-table-sort="ms"><button type="button">Time</button></th>
    <th scope="col">Notes</th>
  </tr></thead>`;
const BODY = `<tbody><tr><th scope="row">Flux</th><td>4.2</td><td>Fast</td></tr></tbody>`;
const validTable = `<table><caption>Runs</caption>${SORTABLE}${BODY}</table>`;

describe('Given au-table with values that are not rendered', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-9.TB7 When the fixture is valid, Then nothing is logged', async () => {
    const { messages } = await renderWarned(
      `<au-table sort-key="ms" sort-direction="descending">${validTable}</au-table>`,
    );
    expect(messages.filter((message) => /au-table/.test(message))).toEqual([]);
  });

  it('AC-9.TB7 (a) When two hosts hold only a paragraph, Then au-table:no-table is logged once', async () => {
    const { messages } = await renderWarned(`<div>
      <au-table><p>No table here</p></au-table>
      <au-table><p>Nor here</p></au-table>
    </div>`);
    const own = messages.filter((message) => /au-table/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('au-table:no-table');
  });

  it('AC-9.TB7 (b) When two hosts each hold two tables, Then au-table:multiple-tables is logged once and the first table is used', async () => {
    const markup = `<au-table id="host-ID" sort-key="ms">
      <table id="first-ID">${SORTABLE}${BODY}</table>
      <table id="second-ID">${SORTABLE}${BODY}</table>
    </au-table>`;
    const { first, messages } = await renderWarned(`<div>
      ${markup.replace(/ID/g, '1')}
      ${markup.replace(/ID/g, '2')}
    </div>`);
    const own = messages.filter((message) => /au-table/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('au-table:multiple-tables');
    const root = first.root as HTMLElement;
    expect(root.querySelector('#first-1 th[data-table-sort="ms"]')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    expect(root.querySelector('#second-1 th[data-table-sort="ms"]')).not.toHaveAttribute(
      'aria-sort',
    );
  });

  it('AC-9.TB7 (d) When two hosts have size="large", Then au-table:size is logged once and both render medium', async () => {
    const { first, messages } = await renderWarned(`<div>
      <au-table size="large">${validTable}</au-table>
      <au-table size="large">${validTable}</au-table>
    </div>`);
    const own = messages.filter((message) => /au-table/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('au-table:size');
    for (const host of Array.from((first.root as HTMLElement).querySelectorAll('au-table'))) {
      expect(host).toHaveAttribute('size', 'medium');
    }
  });

  it('AC-9.TB7 (c) When two hosts have sort-direction="up", Then au-table:sort-direction is logged once and the sorted header is ascending', async () => {
    const { first, messages } = await renderWarned(`<div>
      <au-table id="c1" sort-key="ms" sort-direction="up">${validTable}</au-table>
      <au-table id="c2" sort-key="ms" sort-direction="up">${validTable}</au-table>
    </div>`);
    const own = messages.filter((message) => /au-table/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('au-table:sort-direction');
    const root = first.root as HTMLElement;
    for (const id of ['c1', 'c2']) {
      expect(root.querySelector(`#${id} th[data-table-sort="ms"]`)).toHaveAttribute(
        'aria-sort',
        'ascending',
      );
    }
  });

  it('AC-9.TB7 (e) When two tables have a blank data-table-sort, Then au-table:sort-key is logged once and that header never gets aria-sort', async () => {
    const blank = `<table><caption>Runs</caption><thead><tr>
        <th id="blank-ID" scope="col" data-table-sort="  "><button type="button">Blank</button></th>
      </tr></thead>${BODY}</table>`;
    const { first, messages } = await renderWarned(`<div>
      <au-table sort-key="  ">${blank.replace('ID', '1')}</au-table>
      <au-table sort-key="">${blank.replace('ID', '2')}</au-table>
    </div>`);
    const own = messages.filter((message) => /au-table/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('au-table:sort-key');
    const root = first.root as HTMLElement;
    expect(root.querySelector('#blank-1')).not.toHaveAttribute('aria-sort');
    expect(root.querySelector('#blank-2')).not.toHaveAttribute('aria-sort');
  });

  it('AC-9.TB7 (f) When two sortable headers have no button, Then au-table:sort-button is logged once and the sorted one still has aria-sort', async () => {
    const bare = `<table><caption>Runs</caption><thead><tr>
        <th id="bare-ID" scope="col" data-table-sort="ms">Time</th>
      </tr></thead>${BODY}</table>`;
    const { first, messages } = await renderWarned(`<div>
      <au-table sort-key="ms">${bare.replace('ID', '1')}</au-table>
      <au-table sort-key="ms">${bare.replace('ID', '2')}</au-table>
    </div>`);
    const own = messages.filter((message) => /au-table/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('au-table:sort-button');
    const root = first.root as HTMLElement;
    expect(root.querySelector('#bare-1')).toHaveAttribute('aria-sort', 'ascending');
    expect(root.querySelector('#bare-2')).toHaveAttribute('aria-sort', 'ascending');
  });
});
