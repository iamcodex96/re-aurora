import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

// One document per file: the warn-once registry is per document, so the count below is exact
// only for the first render in this file.
const FIXTURE = `<div>
  <au-breadcrumb>
    <au-breadcrumb-item id="w1" href="#docs" aria-current="page">Docs</au-breadcrumb-item>
    <au-breadcrumb-item id="w2" aria-current="page">Core architecture</au-breadcrumb-item>
    <au-breadcrumb-item id="w3" href="#intro">Introduction</au-breadcrumb-item>
    <a href="#x">Stray link</a>
  </au-breadcrumb>
  <div><au-breadcrumb-item id="orphan" href="#orphan">Orphan</au-breadcrumb-item></div>
</div>`;

describe('Given au-breadcrumb with a foreign child, host aria-current and an orphan item', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-5.BC6 When rendered twice in one document, Then each key warns exactly once, naming its tag, and no host aria-current is rendered inside', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const first = await render(FIXTURE);
    await render(FIXTURE, { clearStage: false });
    await first.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 80));

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages).toHaveLength(3);
    const expected = [
      /^au-breadcrumb: .*<a>/, // foreign-child
      /^au-breadcrumb-item: aria-current/, // aria-current
      /^au-breadcrumb-item: .*not a child of au-breadcrumb/, // no-parent
    ];
    for (const pattern of expected) {
      expect(messages.filter((message) => pattern.test(message))).toHaveLength(1);
    }

    const root = first.root as HTMLElement;
    const item = (id: string): HTMLElement => root.querySelector(`#${id}`) as HTMLElement;
    // The consumer value is rendered on no inner element, and a non-current host has none.
    expect(item('w1').shadowRoot?.querySelector('[aria-current]')).toBeNull();
    expect(item('w1')).not.toHaveAttribute('aria-current');
    expect(item('w2')).not.toHaveAttribute('aria-current');
    expect(item('w3').shadowRoot?.querySelector('a')).toHaveAttribute('aria-current', 'page');
  });
});
