import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

type NavbarHost = HTMLElement & { open: boolean; collapse: string; sticky: boolean };

interface Recorded {
  targetTag: string;
  open: boolean;
  reason: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
}

/** FN from the spec, wrapped in one stage element. */
const fixture = (attributes = ''): string => `<div id="stage">
  <button id="before">B</button>
  <au-navbar id="nb" style="width: 1000px" ${attributes}>
    <a slot="brand" id="brand" href="#home">Brand</a>
    <au-nav-link slot="links" id="l1" href="#docs" aria-current="page">Docs</au-nav-link>
    <au-nav-link slot="links" id="l2" href="#play">Playground</au-nav-link>
    <button slot="actions" id="act">Theme</button>
  </au-navbar>
  <button id="after">A</button>
  <div id="docs">D</div><div id="play">P</div>
</div>`;

const stopRecording: Array<() => void> = [];
afterEach(() => {
  for (const stop of stopRecording.splice(0)) stop();
  vi.restoreAllMocks();
});

/** The recorder of the spec: a `document` listener for `au-navbar-toggle`. */
function record(): Recorded[] {
  const events: Recorded[] = [];
  const listener = (event: Event): void => {
    const detail = (event as CustomEvent<{ open: boolean; reason: string }>).detail;
    events.push({
      targetTag: (event.target as HTMLElement).tagName.toLowerCase(),
      open: detail.open,
      reason: detail.reason,
      bubbles: event.bubbles,
      composed: event.composed,
      cancelable: event.cancelable,
    });
  };
  document.addEventListener('au-navbar-toggle', listener);
  stopRecording.push(() => document.removeEventListener('au-navbar-toggle', listener));
  return events;
}

async function renderNavbar(attributes = '') {
  const events = record();
  const result = await render(fixture(attributes));
  await result.waitForChanges();
  const stage = result.root as HTMLElement;
  const navbar = stage.querySelector('au-navbar') as NavbarHost;
  const shadow = (): ShadowRoot => navbar.shadowRoot as ShadowRoot;
  const part = (name: string): HTMLElement | null =>
    shadow().querySelector(`[part="${name}"]`) as HTMLElement | null;
  const link = (id: string): HTMLAnchorElement | null =>
    (stage.querySelector(`#${id}`) as HTMLElement).shadowRoot?.querySelector('a') ?? null;
  /** Lets the deferred link close (a timer) and Stencil settle. */
  const settle = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    await result.waitForChanges();
  };
  return { ...result, stage, navbar, shadow, part, link, events, settle };
}

const dispatchClick = (target: Element): Event => {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (type: string, init?: EventInit): Event;
  };
  const event = new EventConstructor('click', { bubbles: true, composed: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

describe('Given au-navbar', () => {
  it('AC-5.NB1 When rendered, Then the shadow root has base with brand, the named nav (menu button, links) and actions in order', async () => {
    const { shadow, part } = await renderNavbar();
    const base = part('base') as HTMLElement;
    expect(base).not.toBeNull();
    expect(Array.from(base.children).map((child) => child.getAttribute('part'))).toEqual([
      'brand',
      'nav',
      'actions',
    ]);
    expect(part('brand')?.querySelector('slot[name="brand"]')).not.toBeNull();
    expect(part('actions')?.querySelector('slot[name="actions"]')).not.toBeNull();

    const nav = part('nav') as HTMLElement;
    expect(nav.tagName).toBe('NAV');
    expect(nav).toHaveAttribute('aria-label', 'Main');
    expect(nav).toHaveAttribute('tabindex', '-1');
    expect(Array.from(nav.children).map((child) => child.getAttribute('part'))).toEqual([
      'menu-button',
      'links',
    ]);
    const button = part('menu-button') as HTMLElement;
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-controls', 'links');
    const icon = button.querySelector('svg[part="menu-icon"]') as Element;
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(button.textContent).toContain('Menu');
    const links = part('links') as HTMLElement;
    expect(links.id).toBe('links');
    expect(links.querySelector('slot[name="links"]')).not.toBeNull();
    // Neither brand nor actions is inside the nav.
    expect(nav.querySelector('slot[name="brand"], slot[name="actions"]')).toBeNull();
    expect(shadow().querySelectorAll('nav')).toHaveLength(1);
  });

  it('AC-5.NB2 When label and menu-label are set, blank, or a host aria-label exists, Then the nav and the button follow label and menu-label only', async () => {
    const custom = await renderNavbar('label="Primary" menu-label="Menü"');
    expect(custom.part('nav')).toHaveAttribute('aria-label', 'Primary');
    expect(custom.part('menu-button')?.textContent).toContain('Menü');

    const blank = await renderNavbar('label="  " menu-label=""');
    expect(blank.part('nav')).toHaveAttribute('aria-label', 'Main');
    expect(blank.part('menu-button')?.textContent).toContain('Menu');

    const hosted = await renderNavbar('aria-label="Host label"');
    expect(hosted.part('nav')).toHaveAttribute('aria-label', 'Main');
    expect(hosted.navbar.getAttribute('aria-label')).toBe('Host label');
  });

  it('AC-5.NB3 When there is no measurement, Then the bar is expanded, an open write is reverted with no event, and a bogus collapse behaves as md without a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { navbar, part, events, settle, waitForChanges } = await renderNavbar();
    expect(navbar.hasAttribute('collapsed')).toBe(false);
    expect(part('menu-button')?.hasAttribute('hidden')).toBe(true);
    expect(part('links')?.hasAttribute('hidden')).toBe(false);

    navbar.open = true;
    await waitForChanges();
    await settle();
    expect(navbar.open).toBe(false);
    expect(events).toEqual([]);

    const bogus = await renderNavbar('collapse="bogus"');
    expect(bogus.navbar.hasAttribute('collapsed')).toBe(false);
    expect(bogus.part('menu-button')?.hasAttribute('hidden')).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-5.NB3 When ResizeObserver does not exist, Then rendering does not throw', async () => {
    const original = Reflect.get(globalThis, 'ResizeObserver');
    Reflect.deleteProperty(globalThis, 'ResizeObserver');
    try {
      const { navbar, part } = await renderNavbar();
      expect(navbar.hasAttribute('collapsed')).toBe(false);
      expect(part('nav')).not.toBeNull();
      const always = await renderNavbar('collapse="always"');
      expect(always.navbar.hasAttribute('collapsed')).toBe(true);
    } finally {
      Reflect.set(globalThis, 'ResizeObserver', original);
    }
  });

  it('AC-5.NB4 When collapse is always, Then the host is collapsed with the closed disclosure; open writes toggle the state and emit api events', async () => {
    const { navbar, part, events, waitForChanges } = await renderNavbar('collapse="always"');
    expect(navbar.hasAttribute('collapsed')).toBe(true);
    const button = (): HTMLElement => part('menu-button') as HTMLElement;
    expect(button().hasAttribute('hidden')).toBe(false);
    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(part('links')?.hasAttribute('hidden')).toBe(true);
    expect(events).toEqual([]);

    navbar.open = true;
    await waitForChanges();
    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(part('links')?.hasAttribute('hidden')).toBe(false);
    expect(navbar.hasAttribute('open')).toBe(true);
    expect(events).toEqual([
      {
        targetTag: 'au-navbar',
        open: true,
        reason: 'api',
        bubbles: true,
        composed: true,
        cancelable: false,
      },
    ]);

    navbar.open = false;
    await waitForChanges();
    expect(events).toHaveLength(2);
    expect(events[1]).toMatchObject({ open: false, reason: 'api' });
    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(navbar.hasAttribute('open')).toBe(false);
  });

  it('AC-5.NB4 When collapse is written after rendering, Then the layout follows it, and an open menu in the expanded layout is reverted with no event', async () => {
    const { navbar, part, events, settle, waitForChanges } = await renderNavbar();
    const props = navbar;
    expect(navbar.hasAttribute('collapsed')).toBe(false);

    props.collapse = 'always';
    await waitForChanges();
    expect(navbar.hasAttribute('collapsed')).toBe(true);
    expect(part('menu-button')?.hasAttribute('hidden')).toBe(false);
    expect(part('links')?.hasAttribute('hidden')).toBe(true);

    props.collapse = 'never';
    await waitForChanges();
    expect(navbar.hasAttribute('collapsed')).toBe(false);
    expect(part('menu-button')?.hasAttribute('hidden')).toBe(true);

    props.open = true;
    await waitForChanges();
    await settle();
    expect(props.open).toBe(false);
    expect(events).toEqual([]);
  });

  it('AC-5.NB6 When an open navbar is disconnected and reconnected, Then the outside listener is removed and added again, and closing still works', async () => {
    const added: string[] = [];
    const removed: string[] = [];
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    add.mockImplementation(((...args: Parameters<Document['addEventListener']>) => {
      added.push(args[0]);
      return Document.prototype.addEventListener.apply(document, args);
    }) as Document['addEventListener']);
    remove.mockImplementation(((...args: Parameters<Document['removeEventListener']>) => {
      removed.push(args[0]);
      return Document.prototype.removeEventListener.apply(document, args);
    }) as Document['removeEventListener']);

    const { stage, navbar, events, settle } = await renderNavbar('collapse="always" open');
    expect(added.filter((type) => type === 'pointerdown')).toHaveLength(1);

    navbar.remove();
    await settle();
    expect(removed.filter((type) => type === 'pointerdown')).toHaveLength(1);

    stage.append(navbar);
    await settle();
    expect(added.filter((type) => type === 'pointerdown')).toHaveLength(2);

    navbar.open = false;
    await settle();
    expect(removed.filter((type) => type === 'pointerdown')).toHaveLength(2);
    expect(events.map((event) => [event.open, event.reason])).toEqual([[false, 'api']]);
  });

  it('AC-5.NB5 When the menu button is clicked twice, Then open toggles with menu-button events whose open already matches the host', async () => {
    const { navbar, part, events, waitForChanges } = await renderNavbar('collapse="always"');
    const seen: Array<{ hostOpen: boolean; detailOpen: boolean }> = [];
    navbar.addEventListener('au-navbar-toggle', (event) =>
      seen.push({
        hostOpen: navbar.open,
        detailOpen: (event as CustomEvent<{ open: boolean }>).detail.open,
      }),
    );
    const button = part('menu-button') as HTMLElement;

    button.click();
    await waitForChanges();
    expect(navbar.open).toBe(true);
    button.click();
    await waitForChanges();
    expect(navbar.open).toBe(false);

    expect(events.map((event) => [event.open, event.reason])).toEqual([
      [true, 'menu-button'],
      [false, 'menu-button'],
    ]);
    expect(seen).toEqual([
      { hostOpen: true, detailOpen: true },
      { hostOpen: false, detailOpen: false },
    ]);
  });

  it('AC-5.NB6 When a link inside the open panel is clicked, Then the menu closes with the link reason; a disabled link and the actions slot do not close it', async () => {
    const { stage, navbar, link, events, settle } = await renderNavbar('collapse="always" open');
    expect(navbar.open).toBe(true);
    expect(events).toEqual([]);

    dispatchClick(stage.querySelector('#act') as Element);
    await settle();
    expect(navbar.open).toBe(true);
    expect(events).toEqual([]);

    (stage.querySelector('#l2') as HTMLElement).setAttribute('disabled', '');
    await settle();
    const stopped = dispatchClick(link('l2') as Element);
    await settle();
    expect(stopped.defaultPrevented).toBe(true);
    expect(navbar.open).toBe(true);
    expect(events).toEqual([]);

    (stage.querySelector('#l2') as HTMLElement).removeAttribute('disabled');
    await settle();
    dispatchClick(link('l2') as Element);
    await settle();
    expect(navbar.open).toBe(false);
    expect(events.map((event) => [event.open, event.reason])).toEqual([[false, 'link']]);
  });

  it('AC-5.NB7 When sticky and collapse are set as attributes or properties, Then the props read them and the host reflects them', async () => {
    const sticky = await renderNavbar('sticky');
    expect(sticky.navbar.sticky).toBe(true);
    expect(sticky.navbar.hasAttribute('sticky')).toBe(true);

    const lg = await renderNavbar('collapse="lg"');
    expect(lg.navbar.collapse).toBe('lg');
    expect(lg.navbar.getAttribute('collapse')).toBe('lg');

    const plain = await renderNavbar();
    const props = plain.navbar;
    expect(plain.navbar.hasAttribute('sticky')).toBe(false);
    expect(props.collapse).toBe('md');
    expect(plain.navbar.getAttribute('collapse')).toBe('md');

    props.sticky = true;
    props.collapse = 'xl';
    await plain.waitForChanges();
    expect(plain.navbar.hasAttribute('sticky')).toBe(true);
    expect(plain.navbar.getAttribute('collapse')).toBe('xl');
  });
});
