import { describe, expect, it, render, vi } from '@stencil/vitest';

type ItemHost = HTMLElement & {
  href?: string;
  target?: string;
  rel?: string;
  newTabLabel?: string;
  current?: string;
  disabled: boolean;
};

const shadowOf = (host: Element): ShadowRoot => host.shadowRoot as ShadowRoot;

async function renderItems(markup: string) {
  const result = await render(markup);
  const root = result.root as HTMLElement;
  /** Waits for slotchange and Stencil to settle after a DOM or prop edit. */
  const settle = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 40));
    await result.waitForChanges();
  };
  await settle();
  const item = (id: string): ItemHost => root.querySelector(`#${id}`) as ItemHost;
  return { ...result, root, item, settle };
}

/** happy-dom does not always fire slotchange: dispatch it by hand, document-derived constructor. */
function fireSlotChange(host: Element, name: string): void {
  const slot = shadowOf(host).querySelector(`slot[name="${name}"]`) as HTMLSlotElement;
  const event = host.ownerDocument.createEvent('Event');
  event.initEvent('slotchange', true, false);
  slot.dispatchEvent(event);
}

describe('Given a static au-list-item', () => {
  it('AC-9.LS2 When rendered in a list, Then the host is a listitem without aria-current or has-* attributes', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">Tween</au-list-item>
    </au-list>`);
    expect(item('tween')).toHaveAttribute('role', 'listitem');
    for (const name of ['aria-current', 'has-leading', 'has-description', 'has-trailing']) {
      expect(item('tween')).not.toHaveAttribute(name);
    }
  });

  it('AC-9.LS2 When rendered, Then the shadow structure is base, leading, content (label then description) and trailing', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">Tween</au-list-item>
    </au-list>`);
    const shadow = shadowOf(item('tween'));
    const base = shadow.querySelector('div[part="base"]') as HTMLElement;
    expect(base).not.toBeNull();
    expect(Array.from(base.children).map((child) => child.getAttribute('part'))).toEqual([
      'leading',
      'content',
      'trailing',
    ]);
    const [leading, content, trailing] = Array.from(base.children) as HTMLElement[];
    expect(leading?.localName).toBe('span');
    expect(leading?.querySelector('slot')).toHaveAttribute('name', 'leading');
    expect(trailing?.localName).toBe('span');
    expect(trailing?.querySelector('slot')).toHaveAttribute('name', 'trailing');

    expect(content?.localName).toBe('span');
    expect(
      Array.from((content as HTMLElement).children).map((c) => c.getAttribute('part')),
    ).toEqual(['label', 'description']);
    const label = content?.querySelector('span[part="label"]') as HTMLElement;
    expect(label.querySelectorAll('slot')).toHaveLength(1);
    expect(label.querySelector('slot')).not.toHaveAttribute('name');
    const description = content?.querySelector('span[part="description"]') as HTMLElement;
    expect(description).toHaveAttribute('id', 'description');
    expect(description.querySelector('slot')).toHaveAttribute('name', 'description');
  });

  it('AC-9.LS2 When rendered static, Then the shadow root has no link, no button and no tabindex', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">Tween</au-list-item>
    </au-list>`);
    const shadow = shadowOf(item('tween'));
    expect(shadow.querySelector('a')).toBeNull();
    expect(shadow.querySelector('button')).toBeNull();
    expect(shadow.querySelector('[tabindex]')).toBeNull();
  });

  it('AC-9.LS3 When leading, description and trailing content is slotted, Then the host has the three has-* attributes', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">
        <span slot="leading">I</span>
        Tween
        <span slot="description">Interpolates</span>
        <span slot="trailing">3 min</span>
      </au-list-item>
    </au-list>`);
    for (const name of ['has-leading', 'has-description', 'has-trailing']) {
      expect(item('tween')).toHaveAttribute(name);
    }
  });

  it('AC-9.LS3 When the description is removed and slotchange fires, Then has-description is gone', async () => {
    const { item, settle } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">
        Tween
        <span id="desc" slot="description">Interpolates</span>
      </au-list-item>
    </au-list>`);
    expect(item('tween')).toHaveAttribute('has-description');
    item('tween').querySelector('#desc')?.remove();
    fireSlotChange(item('tween'), 'description');
    await settle();
    expect(item('tween')).not.toHaveAttribute('has-description');
  });

  it('AC-9.LS3 When a description is added later and slotchange fires, Then has-description appears', async () => {
    const { item, settle } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">Tween</au-list-item>
    </au-list>`);
    const added = item('tween').ownerDocument.createElement('span');
    added.slot = 'description';
    added.textContent = 'Late';
    item('tween').append(added);
    fireSlotChange(item('tween'), 'description');
    await settle();
    expect(item('tween')).toHaveAttribute('has-description');
  });

  it('AC-9.LS3 When the only trailing content is whitespace text, Then has-trailing is absent', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween">Tween   </au-list-item>
    </au-list>`);
    expect(item('tween')).not.toHaveAttribute('has-trailing');
  });
});

const aOf = (host: Element): HTMLAnchorElement =>
  shadowOf(host).querySelector('a[part="link"]') as HTMLAnchorElement;

/** A click built from the owning document's constructor (TESTING.md), as the native click is. */
function clickEvent(target: Element, cancelable = true): Event {
  const Ctor = target.ownerDocument.createEvent('Event').constructor as typeof Event;
  return new Ctor('click', { bubbles: true, cancelable, composed: true });
}

describe('Given an au-list-item with an href', () => {
  it('AC-9.LS4 When href is set, Then the content holds one link with only the default slot, instead of the label', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="tween" href="/tween">Tween</au-list-item>
    </au-list>`);
    const content = shadowOf(item('tween')).querySelector('span[part="content"]') as HTMLElement;
    const link = content.querySelector('a[part="link"]') as HTMLAnchorElement;
    expect(link).toHaveAttribute('href', '/tween');
    expect(content.querySelector('span[part="label"]')).toBeNull();
    const slots = Array.from(link.querySelectorAll('slot'));
    expect(slots).toHaveLength(1);
    expect(slots[0]).not.toHaveAttribute('name');
    for (const name of ['target', 'rel', 'aria-current']) expect(link).not.toHaveAttribute(name);
  });

  it('AC-9.LS4 When there is no description, Then the link has no aria-describedby; with one, it points at the description part', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="plain" href="/a">A</au-list-item>
      <au-list-item id="described" href="/b">B<span slot="description">About B</span></au-list-item>
    </au-list>`);
    expect(aOf(item('plain'))).not.toHaveAttribute('aria-describedby');
    expect(aOf(item('described'))).toHaveAttribute('aria-describedby', 'description');
    expect(shadowOf(item('described')).querySelector('span[part="description"]')).toHaveAttribute(
      'id',
      'description',
    );
  });

  it('AC-9.LS4 When href is blank, Then the item is static; when href is set from code, Then the link appears', async () => {
    const { item, settle } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="blank" href="  ">Blank</au-list-item>
    </au-list>`);
    expect(shadowOf(item('blank')).querySelector('span[part="label"]')).not.toBeNull();
    expect(shadowOf(item('blank')).querySelector('a')).toBeNull();

    item('blank').href = '/now';
    await settle();
    expect(aOf(item('blank'))).toHaveAttribute('href', '/now');
    expect(shadowOf(item('blank')).querySelector('span[part="label"]')).toBeNull();
  });

  it('AC-9.LS5 When target is _blank, Then the link has target and rel, a hidden new-tab text and an aria-hidden icon', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="blank" href="/x" target="_blank">X</au-list-item>
    </au-list>`);
    const link = aOf(item('blank'));
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link.getAttribute('rel')).toContain('noreferrer');
    expect(link.querySelector('span')).toHaveTextContent('(opens in a new tab)');
    const icon = link.querySelector('svg[part="new-tab-icon"]') as SVGElement;
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('focusable', 'false');
  });

  it('AC-9.LS5 When new-tab-label, rel="external" and target="_self" are set, Then the label, the rel union and no indicator follow', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="fr" href="/x" target="_blank" new-tab-label="(nouvel onglet)">X</au-list-item>
      <au-list-item id="ext" href="/x" target="_blank" rel="external">X</au-list-item>
      <au-list-item id="self" href="/x" target="_self">X</au-list-item>
    </au-list>`);
    expect(aOf(item('fr')).querySelector('span')).toHaveTextContent('(nouvel onglet)');
    const rel = aOf(item('ext')).getAttribute('rel') ?? '';
    for (const token of ['external', 'noopener', 'noreferrer']) expect(rel).toContain(token);
    expect(aOf(item('self')).querySelector('span')).toBeNull();
    expect(aOf(item('self')).querySelector('svg')).toBeNull();
  });

  it('AC-9.LS6 When current is page on a link item, Then the link has aria-current and the host has none', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="a" href="/x" current="page">A</au-list-item>
      <au-list-item id="b" href="/x" current="STEP ">B</au-list-item>
      <au-list-item id="c" href="/x" current="false">C</au-list-item>
      <au-list-item id="d" href="/x" current="">D</au-list-item>
    </au-list>`);
    expect(aOf(item('a'))).toHaveAttribute('aria-current', 'page');
    expect(aOf(item('b'))).toHaveAttribute('aria-current', 'step');
    for (const id of ['a', 'b', 'c', 'd']) expect(item(id)).not.toHaveAttribute('aria-current');
    for (const id of ['c', 'd']) expect(aOf(item(id))).not.toHaveAttribute('aria-current');
  });

  it('AC-9.LS6 When a static item has current="step", Then only the host has aria-current, and removing current removes it', async () => {
    const { item, settle } = await renderItems(`<au-list aria-label="Steps">
      <au-list-item id="s" current="step">Step one</au-list-item>
    </au-list>`);
    expect(item('s')).toHaveAttribute('aria-current', 'step');
    expect(shadowOf(item('s')).querySelector('[aria-current]')).toBeNull();

    item('s').removeAttribute('current');
    await settle();
    expect(item('s')).not.toHaveAttribute('aria-current');
  });

  it('AC-9.LS7 When a link item is disabled and current, Then the link is unavailable, keeps aria-current and the host reflects disabled', async () => {
    const { item, settle } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="off" href="/x" disabled current="page">Off</au-list-item>
    </au-list>`);
    const link = aOf(item('off'));
    expect(link).not.toHaveAttribute('href');
    expect(link).toHaveAttribute('role', 'link');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('tabindex');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(item('off')).toHaveAttribute('disabled');

    item('off').removeAttribute('disabled');
    await settle();
    const enabled = aOf(item('off'));
    expect(enabled).toHaveAttribute('href', '/x');
    expect(enabled).not.toHaveAttribute('role');
    expect(enabled).not.toHaveAttribute('aria-disabled');
  });

  it('AC-9.LS7 When a click reaches a disabled link, Then it is canceled and stopped before the host; an available link lets it through', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="off" href="/x" disabled>Off</au-list-item>
      <au-list-item id="on" href="/y">On</au-list-item>
    </au-list>`);
    const seen: Event[] = [];
    const record = (event: Event): void => {
      seen.push(event);
    };
    item('off').addEventListener('click', record);
    item('on').addEventListener('click', record);

    const blocked = clickEvent(aOf(item('off')));
    aOf(item('off')).dispatchEvent(blocked);
    expect(blocked.defaultPrevented).toBe(true);
    expect(seen).toHaveLength(0);

    const through = clickEvent(aOf(item('on')));
    aOf(item('on')).dispatchEvent(through);
    expect(through.defaultPrevented).toBe(false);
    expect(seen).toHaveLength(1);
  });

  it('AC-9.LS7 When a static item is disabled, Then nothing has aria-disabled', async () => {
    const { item } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="s" disabled>Static</au-list-item>
    </au-list>`);
    expect(item('s')).not.toHaveAttribute('aria-disabled');
    expect(shadowOf(item('s')).querySelector('[aria-disabled]')).toBeNull();
  });

  it('AC-9.LS8 When props change and a link is clicked, Then the item dispatches no event of its own', async () => {
    const { item, settle } = await renderItems(`<au-list aria-label="Modules">
      <au-list-item id="a" href="/x">A</au-list-item>
    </au-list>`);
    const host = item('a');
    const spy = vi.spyOn(host, 'dispatchEvent');
    host.href = '/y';
    host.current = 'page';
    host.disabled = true;
    await settle();
    host.disabled = false;
    host.target = '_blank';
    host.setAttribute('new-tab-label', '(new tab)');
    await settle();
    const native = clickEvent(aOf(host));
    aOf(host).dispatchEvent(native);
    // happy-dom re-targets the composed native click through the host, so the host may record the
    // very same event object; any other event, or a copy of the click, is the component emitting.
    for (const call of spy.mock.calls) expect(call[0]).toBe(native);
    // delegatesFocus is not observable in happy-dom (au-button reads false too): AC-9.LS22 (e2e).
  });
});
