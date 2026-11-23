import { describe, expect, it, render } from '@stencil/vitest';

type ItemHost = HTMLElement & { current: boolean; href?: string };

/** FB from the spec: a link, a text crumb and the current link. */
const FB = `<au-breadcrumb id="bc">
  <au-breadcrumb-item id="i1" href="#docs">Docs</au-breadcrumb-item>
  <au-breadcrumb-item id="i2">Core architecture</au-breadcrumb-item>
  <au-breadcrumb-item id="i3" href="#intro">Introduction</au-breadcrumb-item>
</au-breadcrumb>`;

async function renderBreadcrumb(markup = FB) {
  const result = await render(markup);
  await result.waitForChanges();
  const root = result.root as HTMLElement;
  const item = (id: string): ItemHost => root.querySelector(`#${id}`) as ItemHost;
  /** Waits for the slotchange events of a DOM edit, then lets Stencil settle. */
  const settle = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    await result.waitForChanges();
  };
  await settle();
  return { ...result, root, item, settle };
}

const shadowOf = (host: Element): ShadowRoot => host.shadowRoot as ShadowRoot;

describe('Given au-breadcrumb with the FB fixture', () => {
  it('AC-5.BC1 When rendered, Then a named nav holds an ol with a default slot, and each item host is a listitem', async () => {
    const { root, item } = await renderBreadcrumb();
    const nav = shadowOf(root).querySelector('nav[part="nav"]') as HTMLElement;
    expect(nav).not.toBeNull();
    expect(nav).toHaveAttribute('aria-label', 'Breadcrumb');
    const list = nav.querySelector('ol[part="list"]') as HTMLElement;
    expect(list).not.toBeNull();
    expect(list.querySelector('slot:not([name])')).not.toBeNull();
    for (const id of ['i1', 'i2', 'i3']) {
      expect(item(id)).toHaveAttribute('role', 'listitem');
    }
  });

  it('AC-5.BC1 When label is set, Then the nav takes it; when it is blank, Then it falls back to Breadcrumb', async () => {
    const named = await renderBreadcrumb(`<au-breadcrumb label="Fil d'Ariane"></au-breadcrumb>`);
    expect(shadowOf(named.root).querySelector('nav')).toHaveAttribute('aria-label', "Fil d'Ariane");

    const blank = await renderBreadcrumb(`<au-breadcrumb label=" "></au-breadcrumb>`);
    expect(shadowOf(blank.root).querySelector('nav')).toHaveAttribute('aria-label', 'Breadcrumb');
  });

  it('AC-5.BC2 When rendered, Then only the last item is current, with aria-current="page" on its link and on no host', async () => {
    const { item } = await renderBreadcrumb();
    expect(item('i3').current).toBe(true);
    expect(item('i3')).toHaveAttribute('current');
    const link = shadowOf(item('i3')).querySelector('a[part="link"]') as HTMLElement;
    expect(link).toHaveAttribute('href', '#intro');
    expect(link).toHaveAttribute('aria-current', 'page');

    for (const id of ['i1', 'i2']) {
      expect(item(id).current).toBe(false);
      expect(item(id)).not.toHaveAttribute('current');
      expect(shadowOf(item(id)).querySelector('[aria-current]')).toBeNull();
    }
    for (const id of ['i1', 'i2', 'i3']) {
      expect(item(id)).not.toHaveAttribute('aria-current');
    }
  });
});

describe('Given au-breadcrumb with a text crumb', () => {
  it('AC-5.BC3 When an item has no href, Then it renders a text span and no link', async () => {
    const { item } = await renderBreadcrumb();
    expect(shadowOf(item('i2')).querySelector('span[part="text"]')).not.toBeNull();
    expect(shadowOf(item('i2')).querySelector('a')).toBeNull();
  });

  it('AC-5.BC3 When the last item is a text crumb, Then its host is aria-current, until a linked item is appended', async () => {
    const { root, item, settle } = await renderBreadcrumb(`<au-breadcrumb id="bc">
      <au-breadcrumb-item id="i1" href="#docs">Docs</au-breadcrumb-item>
      <au-breadcrumb-item id="i2">Core architecture</au-breadcrumb-item>
    </au-breadcrumb>`);
    expect(item('i2')).toHaveAttribute('aria-current', 'page');
    expect(shadowOf(item('i2')).querySelector('span[part="text"]')).not.toHaveAttribute(
      'aria-current',
    );

    const added = root.ownerDocument.createElement('au-breadcrumb-item') as ItemHost;
    added.id = 'i3';
    added.setAttribute('href', '#intro');
    added.textContent = 'Introduction';
    root.append(added);
    await settle();

    expect(item('i2')).not.toHaveAttribute('aria-current');
    expect(shadowOf(added).querySelector('a[part="link"]')).toHaveAttribute('aria-current', 'page');
  });

  it('AC-5.BC3 When items render, Then each has an aria-hidden separator before its link or text', async () => {
    const { item } = await renderBreadcrumb();
    for (const id of ['i1', 'i2', 'i3']) {
      const shadow = shadowOf(item(id));
      const separator = shadow.querySelector('span[part="separator"]') as HTMLElement;
      expect(separator).toHaveAttribute('aria-hidden', 'true');
      const content = shadow.querySelector('a[part="link"], span[part="text"]') as HTMLElement;
      const order = separator.compareDocumentPosition(content);
      expect(order & 4).toBe(4); // DOCUMENT_POSITION_FOLLOWING: the content follows the separator
    }
  });
});

describe('Given au-breadcrumb whose items change', () => {
  it('AC-5.BC4 When an item is appended and removed, Then current moves to the new last item and back', async () => {
    const { root, item, settle } = await renderBreadcrumb();
    const added = root.ownerDocument.createElement('au-breadcrumb-item') as ItemHost;
    added.id = 'i4';
    added.setAttribute('href', '#more');
    added.textContent = 'More';
    root.append(added);
    await settle();
    expect(added.current).toBe(true);
    expect(item('i3').current).toBe(false);

    added.remove();
    await settle();
    expect(item('i3').current).toBe(true);
  });

  it('AC-5.BC4 When the consumer writes current on an item, Then the parent reverts it', async () => {
    const { item, waitForChanges } = await renderBreadcrumb();
    item('i1').current = true;
    await waitForChanges();
    expect(item('i1').current).toBe(false);
    expect(item('i3').current).toBe(true);

    item('i3').current = false;
    await waitForChanges();
    expect(item('i3').current).toBe(true);
  });
});

describe('Given au-breadcrumb-item link attributes', () => {
  it('AC-5.BC5 When href opens a new tab, Then the link has the target, merged rel, hidden text and an icon', async () => {
    const { item } = await renderBreadcrumb(`<au-breadcrumb>
      <au-breadcrumb-item id="ext" href="https://x.test" target="_blank" rel="author">X</au-breadcrumb-item>
      <au-breadcrumb-item id="last" href="#last">Last</au-breadcrumb-item>
    </au-breadcrumb>`);
    const link = shadowOf(item('ext')).querySelector('a[part="link"]') as HTMLElement;
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'author noopener noreferrer');
    expect(link.textContent).toContain('(opens in a new tab)');
    expect(link.querySelector('svg[part="new-tab-icon"]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('AC-5.BC5 When href is blank, Then a text span is rendered', async () => {
    const { item } = await renderBreadcrumb(`<au-breadcrumb>
      <au-breadcrumb-item id="blank" href=" ">Blank</au-breadcrumb-item>
      <au-breadcrumb-item id="last" href="#last">Last</au-breadcrumb-item>
    </au-breadcrumb>`);
    expect(shadowOf(item('blank')).querySelector('span[part="text"]')).not.toBeNull();
    expect(shadowOf(item('blank')).querySelector('a')).toBeNull();
  });
});
