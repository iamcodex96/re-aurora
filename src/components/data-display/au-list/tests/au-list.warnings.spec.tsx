import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

// One document per file: the warn-once registry is per document, so each scenario below owns one
// warning key and is exact only for the first render of that key in this file. This file also
// holds the au-list-item keys, so one file owns the per-document cache for both tags.
async function renderWarned(markup: string) {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const first = await render(markup);
  await render(markup, { clearStage: false });
  await first.waitForChanges();
  await new Promise<void>((resolve) => setTimeout(resolve, 80));
  await first.waitForChanges();
  return { first, messages: warn.mock.calls.map((call) => String(call[0])) };
}

describe('Given au-list and au-list-item with values that are not rendered', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-9.LS9 (a) When a list holds a div next to an item, Then au-list:foreign-child is logged once; a template logs nothing', async () => {
    const { messages } = await renderWarned(`<div>
      <au-list><au-list-item>C</au-list-item><template></template></au-list>
      <au-list><au-list-item>A</au-list-item><div>Stray</div></au-list>
      <au-list><au-list-item>B</au-list-item><div>Stray</div></au-list>
    </div>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^au-list: .*<div>/);
    expect(messages[0]).toContain('au-list-item');
  });

  it('AC-9.LS9 (b) When two lists have size="large", Then au-list:size is logged once and both render medium', async () => {
    const { first, messages } = await renderWarned(`<div>
      <au-list size="large"><au-list-item>A</au-list-item></au-list>
      <au-list size="large"><au-list-item>B</au-list-item></au-list>
    </div>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^au-list: .*size/);
    for (const list of Array.from((first.root as HTMLElement).querySelectorAll('au-list'))) {
      expect(list).toHaveAttribute('size', 'medium');
    }
  });

  it('AC-9.LS9 (c) When two items sit in a plain div, Then au-list-item:no-parent is logged once; an item in a list logs nothing', async () => {
    const { messages } = await renderWarned(`<div>
      <au-list><au-list-item>In list</au-list-item></au-list>
      <div>
        <au-list-item>Orphan one</au-list-item>
        <au-list-item>Orphan two</au-list-item>
      </div>
    </div>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^au-list-item: .*not a child of au-list/);
  });

  it('AC-9.LS9 (d) When two items have a host aria-current at creation, Then au-list-item:aria-current is logged once and the attribute is removed', async () => {
    const { first, messages } = await renderWarned(`<au-list>
      <au-list-item id="d1" href="/a" aria-current="page">A</au-list-item>
      <au-list-item id="d2" aria-current="page">B</au-list-item>
    </au-list>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^au-list-item: aria-current/);
    for (const id of ['d1', 'd2']) {
      expect((first.root as HTMLElement).querySelector(`#${id}`)).not.toHaveAttribute(
        'aria-current',
      );
    }
  });

  it('AC-9.LS9 (e) When two items have current="bogus", Then au-list-item:current is logged once and no aria-current is rendered', async () => {
    const { first, messages } = await renderWarned(`<au-list>
      <au-list-item id="e1" href="/a" current="bogus">A</au-list-item>
      <au-list-item id="e2" current="bogus">B</au-list-item>
    </au-list>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/^au-list-item: current/);
    const root = first.root as HTMLElement;
    for (const id of ['e1', 'e2']) {
      const host = root.querySelector(`#${id}`) as HTMLElement;
      expect(host).not.toHaveAttribute('aria-current');
      expect(host.shadowRoot?.querySelector('[aria-current]')).toBeNull();
    }
  });

  it('AC-9.LS9 (f) When a static item holds a button and a link item an au-icon, Then nothing is logged; two link items with a button log au-list-item:interactive-content once', async () => {
    const quiet = await renderWarned(`<au-list>
      <au-list-item>Static<button slot="trailing">Action</button></au-list-item>
      <au-list-item href="/a">Link<au-icon slot="trailing" icon="chevron-right" decorative></au-icon></au-list-item>
    </au-list>`);
    // au-icon may log its own registration notice; only the list tags are under test.
    expect(quiet.messages.filter((message) => /^au-list/.test(message))).toEqual([]);
    vi.restoreAllMocks();

    const { messages } = await renderWarned(`<au-list>
      <au-list-item href="/a">A<button slot="trailing">Action</button></au-list-item>
      <au-list-item href="/b">B<button slot="trailing">Action</button></au-list-item>
    </au-list>`);
    const own = messages.filter((message) => /^au-list/.test(message));
    expect(own).toHaveLength(1);
    expect(own[0]).toMatch(/^au-list-item: .*interactive/);
  });
});
