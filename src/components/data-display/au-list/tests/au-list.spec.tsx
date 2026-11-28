import { describe, expect, it, render } from '@stencil/vitest';

const shadowOf = (host: Element): ShadowRoot => host.shadowRoot as ShadowRoot;
const attributeNames = (element: Element): string[] =>
  Array.from(element.attributes)
    .map((attribute) => attribute.name)
    .sort();

async function renderList(markup: string) {
  const result = await render(markup);
  await result.waitForChanges();
  await new Promise<void>((resolve) => setTimeout(resolve, 40));
  await result.waitForChanges();
  return result;
}

describe('Given au-list', () => {
  it('AC-9.LS1 When rendered with a label, Then the host is a list that keeps its name and reflects size', async () => {
    const { root } = await renderList(`<au-list aria-label="Modules">
      <au-list-item>A</au-list-item>
      <au-list-item>B</au-list-item>
    </au-list>`);
    const host = root as HTMLElement;
    expect(host).toHaveAttribute('role', 'list');
    expect(host).toHaveAttribute('size', 'medium');
    expect(host).not.toHaveAttribute('dividers');
    expect(host).toHaveAttribute('aria-label', 'Modules');
  });

  it('AC-9.LS1 When rendered, Then the shadow root is one div[part=base] without a role around one default slot', async () => {
    const { root } = await renderList(`<au-list aria-label="Modules">
      <au-list-item>A</au-list-item>
    </au-list>`);
    const shadow = shadowOf(root as HTMLElement);
    const content = Array.from(shadow.children).filter((child) => child.localName !== 'style');
    expect(content).toHaveLength(1);
    expect(content[0]).toBe(shadow.querySelector('div[part="base"]'));
    const base = shadow.querySelector('div[part="base"]') as HTMLElement;
    expect(base).not.toBeNull();
    expect(base).not.toHaveAttribute('role');
    expect(base.children).toHaveLength(1);
    const slot = base.querySelector('slot') as HTMLSlotElement;
    expect(slot).not.toBeNull();
    expect(slot).not.toHaveAttribute('name');
    expect(shadow.querySelector('ul, ol, nav')).toBeNull();
  });

  it('AC-9.LS1 When a consumer sets role="log", Then the host role is list after render', async () => {
    const { root } = await renderList(
      `<au-list role="log"><au-list-item>A</au-list-item></au-list>`,
    );
    expect(root as HTMLElement).toHaveAttribute('role', 'list');
  });

  it('AC-9.LS1 When size="small" and dividers are set, Then both are reflected', async () => {
    const { root } = await renderList(
      `<au-list size="small" dividers><au-list-item>A</au-list-item></au-list>`,
    );
    expect(root as HTMLElement).toHaveAttribute('size', 'small');
    expect(root as HTMLElement).toHaveAttribute('dividers');
  });

  it('AC-9.LS1 When items sit in the list, Then the parent wrote no attribute on them', async () => {
    const { root } = await renderList(`<div>
      <au-list size="small" dividers>
        <au-list-item id="inside">A</au-list-item>
      </au-list>
      <au-list-item id="standalone">A</au-list-item>
    </div>`);
    const host = root as HTMLElement;
    const inside = host.querySelector('#inside') as HTMLElement;
    const standalone = host.querySelector('#standalone') as HTMLElement;
    const names = (element: HTMLElement): string[] =>
      attributeNames(element).filter((n) => n !== 'id');
    expect(names(inside)).toEqual(names(standalone));
  });
});
