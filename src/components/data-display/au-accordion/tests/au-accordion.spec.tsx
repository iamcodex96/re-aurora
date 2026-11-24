import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document and the document is shared by the whole file. This file has no
 * warning-count criterion (those are in `au-accordion.warnings.spec.tsx`), so `console.warn` is
 * silenced.
 */

type ItemHost = HTMLElement & { open: boolean; disabled: boolean };
type AccordionHost = HTMLElement & { mode: string };

async function renderAccordion(markup: string) {
  expect(
    customElements.get('au-accordion-item'),
    'au-accordion-item must be a registered custom element',
  ).toBeDefined();
  // The markup sits in a wrapper: `render` waits for its root to hydrate, which never happens for a
  // tag that is not (yet) a registered component.
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  const root = (result.root as HTMLElement).querySelector('au-accordion') as AccordionHost;
  /** Lets happy-dom deliver `slotchange` for a DOM edit, then lets Stencil settle. */
  const settle = async (accordion: HTMLElement = root): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    const slot = accordion.shadowRoot?.querySelector('slot:not([name])');
    if (slot) slot.dispatchEvent(eventOn(slot, 'slotchange', { bubbles: true }));
    await result.waitForChanges();
  };
  return { ...result, root, settle };
}

const item = (id: string, attributes = '', inner = ''): string =>
  `<au-accordion-item id="${id}" ${attributes}><span slot="heading">Header ${id}</span><p>Panel ${id}</p>${inner}</au-accordion-item>`;

const itemById = (id: string): ItemHost => document.getElementById(id) as ItemHost;

/** The ids of the open items among `ids`, in the order given. */
const openIds = (...ids: string[]): string[] => ids.filter((id) => itemById(id).open);

const detailsOf = (host: HTMLElement): HTMLElement =>
  host.shadowRoot?.querySelector('details') as HTMLElement;

/** An event built from the target's own document, as the browser would deliver it. */
function eventOn(target: Element, type: string, init: EventInit = {}): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  return new EventConstructor(type, init);
}

/** What the platform does when a user or a link opens the inner details: attribute, then `toggle`. */
function nativeOpen(host: HTMLElement): void {
  const details = detailsOf(host);
  details.setAttribute('open', '');
  details.dispatchEvent(eventOn(details, 'toggle'));
}

interface Recorded {
  detail: unknown;
  target: string;
}

const cleanups: Array<() => void> = [];

/**
 * Records the events of one type on the document, by identity: happy-dom re-enters `dispatchEvent`
 * while it propagates across a shadow root, so a listener can run twice for one event.
 */
function listen(type: string): Recorded[] {
  const seen = new Set<Event>();
  const recorded: Recorded[] = [];
  const listener = (event: Event): void => {
    if (seen.has(event)) return;
    seen.add(event);
    recorded.push({
      detail: (event as CustomEvent).detail,
      target: (event.target as HTMLElement | null)?.id ?? '',
    });
  };
  document.addEventListener(type, listener);
  cleanups.push(() => document.removeEventListener(type, listener));
  return recorded;
}

/** A new open item, created the way a script appends one. */
function createItem(id: string, open: boolean): ItemHost {
  const element = document.createElement('au-accordion-item') as ItemHost;
  element.id = id;
  if (open) element.setAttribute('open', '');
  element.innerHTML = `<span slot="heading">Header ${id}</span><p>Panel ${id}</p>`;
  return element;
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.restoreAllMocks();
  for (const accordion of Array.from(document.querySelectorAll('au-accordion'))) accordion.remove();
  for (const element of Array.from(document.querySelectorAll('au-accordion-item')))
    element.remove();
});

const THREE = `${item('i1')}${item('i2')}${item('i3')}`;

describe('Given au-accordion in multiple mode', () => {
  it('AC-6.AD7 When rendered, Then the host reflects mode multiple and the shadow root is a role-less base around one default slot', async () => {
    const { root } = await renderAccordion(`<au-accordion>${THREE}</au-accordion>`);
    expect(root).toHaveAttribute('mode', 'multiple');
    const children = Array.from(root.shadowRoot?.children ?? []);
    expect(children).toHaveLength(1);
    const base = children[0] as HTMLElement;
    expect(base.matches('div[part="base"]')).toBe(true);
    expect(base).not.toHaveAttribute('role');
    expect(root).not.toHaveAttribute('role');
    expect(base.children).toHaveLength(1);
    expect(base.querySelector('slot:not([name])')).not.toBeNull();
  });

  it('AC-6.AD7 When items 1 and 2 are opened by code, Then both stay open', async () => {
    const { waitForChanges } = await renderAccordion(`<au-accordion>${THREE}</au-accordion>`);
    itemById('i1').open = true;
    await waitForChanges();
    itemById('i2').open = true;
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i1', 'i2']);
  });
});

describe('Given au-accordion in single mode', () => {
  it('AC-6.AD8 When i1 and then i2 are opened by code, Then only i2 is open and au-toggle reports i2 opening, then i1 closing', async () => {
    const toggles = listen('au-toggle');
    const { waitForChanges } = await renderAccordion(
      `<au-accordion mode="single">${THREE}</au-accordion>`,
    );
    itemById('i1').open = true;
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i1']);

    const before = toggles.length;
    itemById('i2').open = true;
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i2']);
    expect(toggles.slice(before)).toEqual([
      { target: 'i2', detail: { open: true } },
      { target: 'i1', detail: { open: false } },
    ]);
  });

  it('AC-6.AD8 When the inner details of i3 opens with a toggle, Then only i3 is open', async () => {
    const { waitForChanges } = await renderAccordion(
      `<au-accordion mode="single">${item('i1', 'open')}${item('i2')}${item('i3')}</au-accordion>`,
    );
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i1']);
    nativeOpen(itemById('i3'));
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i3']);
  });

  it('AC-6.AD8 When the open item is closed, Then no item is open', async () => {
    const { waitForChanges } = await renderAccordion(
      `<au-accordion mode="single">${THREE}</au-accordion>`,
    );
    itemById('i3').open = true;
    await waitForChanges();
    itemById('i3').open = false;
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual([]);
  });
});

describe('Given au-accordion enforcing single mode on a set of open items', () => {
  it('AC-6.AD9 When i2 and i3 are open at load in single mode, Then only i2 stays open and one au-toggle reports i3 closing', async () => {
    const toggles = listen('au-toggle');
    await renderAccordion(
      `<au-accordion mode="single">${item('i1')}${item('i2', 'open')}${item('i3', 'open')}</au-accordion>`,
    );
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i2']);
    expect(toggles).toEqual([{ target: 'i3', detail: { open: false } }]);
  });

  it('AC-6.AD9 When an open item is appended to a single accordion with i1 open, Then the new item is closed and i1 stays open', async () => {
    const { root, settle } = await renderAccordion(
      `<au-accordion mode="single">${item('i1', 'open')}${item('i2')}</au-accordion>`,
    );
    root.appendChild(createItem('i3', true));
    await settle();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i1']);
  });

  it('AC-6.AD9 When i2 then i3 are opened by code in multiple mode and mode becomes single, Then only i3 (the current item) stays open', async () => {
    const { root, waitForChanges } = await renderAccordion(`<au-accordion>${THREE}</au-accordion>`);
    itemById('i2').open = true;
    await waitForChanges();
    itemById('i3').open = true;
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i2', 'i3']);
    root.mode = 'single';
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i3']);
  });

  it('AC-6.AD9 When i2 and i3 are open from markup in multiple mode and mode becomes single, Then only i2 (first in DOM order) stays open', async () => {
    const { root, waitForChanges } = await renderAccordion(
      `<au-accordion>${item('i1')}${item('i2', 'open')}${item('i3', 'open')}</au-accordion>`,
    );
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i2', 'i3']);
    root.mode = 'single';
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i2']);
  });

  it('AC-6.AD9 When the current open item is removed and an open item is appended, Then the appended item stays open', async () => {
    const { root, waitForChanges, settle } = await renderAccordion(
      `<au-accordion mode="single">${THREE}</au-accordion>`,
    );
    itemById('i1').open = true;
    await waitForChanges();
    expect(openIds('i1', 'i2', 'i3')).toEqual(['i1']);

    itemById('i1').remove();
    root.appendChild(createItem('i4', true));
    await settle();
    expect(openIds('i2', 'i3', 'i4')).toEqual(['i4']);
  });
});

describe('Given nested au-accordion', () => {
  const nested = (inner: string): string =>
    `<au-accordion mode="single">${item('o1', 'open', inner)}${item('o2')}</au-accordion>`;
  const inner = (mode: string): string =>
    `<au-accordion id="inner" ${mode}>${item('n1')}${item('n2')}</au-accordion>`;

  it('AC-6.AD10 When the inner accordion is in multiple mode and n1 and n2 open, Then both stay open and o1 stays open', async () => {
    const { waitForChanges } = await renderAccordion(nested(inner('')));
    itemById('n1').open = true;
    await waitForChanges();
    itemById('n2').open = true;
    await waitForChanges();
    expect(openIds('n1', 'n2')).toEqual(['n1', 'n2']);
    expect(openIds('o1', 'o2')).toEqual(['o1']);
  });

  it('AC-6.AD10 When the inner accordion is in single mode and n2 opens after n1, Then n1 closes and the outer items are unchanged', async () => {
    const { waitForChanges } = await renderAccordion(nested(inner('mode="single"')));
    itemById('n1').open = true;
    await waitForChanges();
    itemById('n2').open = true;
    await waitForChanges();
    expect(openIds('n1', 'n2')).toEqual(['n2']);
    expect(openIds('o1', 'o2')).toEqual(['o1']);
  });
});

describe('Given au-accordion with a disabled item and a standalone item', () => {
  it('AC-6.AD11 When i2 opens while a disabled i1 is open in single mode, Then i1 closes', async () => {
    const { waitForChanges } = await renderAccordion(
      `<au-accordion mode="single">${item('i1', 'open disabled')}${item('i2')}</au-accordion>`,
    );
    expect(openIds('i1', 'i2')).toEqual(['i1']);
    itemById('i2').open = true;
    await waitForChanges();
    expect(openIds('i1', 'i2')).toEqual(['i2']);
    expect(itemById('i1').disabled).toBe(true);
  });

  it('AC-6.AD11 When a standalone item opens and closes, Then au-toggle is recorded each time and nothing throws', async () => {
    const toggles = listen('au-toggle');
    const { waitForChanges } = await renderAccordion(item('solo'));
    expect(() => {
      itemById('solo').open = true;
    }).not.toThrow();
    await waitForChanges();
    expect(() => {
      itemById('solo').open = false;
    }).not.toThrow();
    await waitForChanges();
    expect(toggles).toEqual([
      { target: 'solo', detail: { open: true } },
      { target: 'solo', detail: { open: false } },
    ]);
  });
});
