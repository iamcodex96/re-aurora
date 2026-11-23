import { describe, expect, it, render } from '@stencil/vitest';

type GroupHost = HTMLElement & { open: boolean; nonCollapsible: boolean };

async function renderGroup(attributes = '') {
  const result = await render(
    `<div><au-nav-group id="g1" ${attributes}><span slot="label">Guide</span><au-nav-link href="#a">A</au-nav-link></au-nav-group></div>`,
  );
  await result.waitForChanges();
  const host = (result.root as HTMLElement).querySelector('au-nav-group') as GroupHost;
  const shadow = (): ShadowRoot => host.shadowRoot as ShadowRoot;
  return { ...result, host, shadow };
}

/** Constructed through the owning document, as docs/TESTING.md requires for happy-dom. */
const dispatchToggle = (target: Element): void => {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (type: string, init?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor('toggle'));
};

describe('Given au-nav-group (collapsible)', () => {
  it('AC-5.SN2 When rendered, Then details holds a summary with the label slot and the chevron, then the items part; open follows the host', async () => {
    const { host, shadow, waitForChanges } = await renderGroup();
    const details = shadow().querySelector('details[part="group"]') as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.hasAttribute('open')).toBe(false);

    const [summary, items] = Array.from(details.children);
    expect(summary?.matches('summary[part="summary"]')).toBe(true);
    const label = summary?.querySelector('[part="label"]');
    expect(label?.querySelector('slot[name="label"]')).not.toBeNull();
    const chevron = summary?.querySelector('svg[part="chevron"]');
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(items?.matches('[part="items"]')).toBe(true);
    expect(items?.querySelector('slot:not([name])')).not.toBeNull();

    host.open = true;
    await waitForChanges();
    expect(details.hasAttribute('open')).toBe(true);
    expect(host.hasAttribute('open')).toBe(true);
  });

  it('AC-5.SN3 When the details opens and closes natively, Then open follows the toggle event and the host reflects it', async () => {
    const { host, shadow, waitForChanges } = await renderGroup();
    const details = shadow().querySelector('details') as HTMLDetailsElement;

    details.setAttribute('open', '');
    dispatchToggle(details);
    await waitForChanges();
    expect(host.open).toBe(true);
    expect(host.hasAttribute('open')).toBe(true);

    details.removeAttribute('open');
    dispatchToggle(details);
    await waitForChanges();
    expect(host.open).toBe(false);
    expect(host.hasAttribute('open')).toBe(false);
  });
});

describe('Given au-nav-group with non-collapsible', () => {
  it('AC-5.SN4 When rendered, Then there is no details and a named group wraps the label slot', async () => {
    const { shadow } = await renderGroup('non-collapsible open');
    expect(shadow().querySelector('details')).toBeNull();
    expect(shadow().querySelector('summary')).toBeNull();
    const group = shadow().querySelector('[part="group"][role="group"]') as HTMLElement;
    expect(group).not.toBeNull();
    const label = group.querySelector('[part="label"]') as HTMLElement;
    expect(label.id).not.toBe('');
    expect(group).toHaveAttribute('aria-labelledby', label.id);
    expect(label.querySelector('slot[name="label"]')).not.toBeNull();
    expect(group.querySelector('[part="items"] slot:not([name])')).not.toBeNull();
  });
});
