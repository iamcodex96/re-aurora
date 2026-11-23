import { afterEach, describe, expect, it, render } from '@stencil/vitest';

type GroupHost = HTMLElement & { open: boolean };
type LinkHost = HTMLElement & { disabled: boolean };
type SidebarHost = HTMLElement & { revealCurrent(): Promise<void> };

const link = (id: string, href: string, current: string | null): string =>
  `<au-nav-link id="${id}" href="#${href}"${current === id ? ' aria-current="page"' : ''}>${id}</au-nav-link>`;

/**
 * FS from the spec: three sibling groups, all closed, then a link directly in the sidebar.
 * `current` names the link that has aria-current; `nested` puts #l3 in a group #g2b inside #g2.
 */
const fixture = (current: string | null = null, sidebarAttributes = '', nested = false): string => {
  const l3 = link('l3', 'c', current);
  const g2Content = nested
    ? `${link('l2', 'b', current)}<au-nav-group id="g2b"><span slot="label">Deeper</span>${l3}</au-nav-group>`
    : `${link('l2', 'b', current)}${l3}`;
  return `<div id="stage">
    <au-sidebar-nav id="sn" ${sidebarAttributes}>
      <au-nav-group id="g1"><span slot="label">Guide</span>${link('l1', 'a', current)}</au-nav-group>
      <au-nav-group id="g2"><span slot="label">Advanced</span>${g2Content}</au-nav-group>
      <au-nav-group id="g3"><span slot="label">API</span>${link('l4', 'd', current)}</au-nav-group>
      ${link('l5', 'e', current)}
    </au-sidebar-nav>
  </div>`;
};

async function renderSidebar(markup: string) {
  const result = await render(markup);
  await result.waitForChanges();
  const stage = result.root as HTMLElement;
  const q = <T extends HTMLElement>(id: string): T => stage.querySelector(`#${id}`) as T;
  /** Changes, then a few frames (happy-dom has no layout: this is a timer), then changes again. */
  const settle = async (): Promise<void> => {
    await result.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    await result.waitForChanges();
  };
  await settle();
  return { ...result, stage, q, settle, sn: q<SidebarHost>('sn') };
}

const openOf = (stage: HTMLElement, ...ids: string[]): boolean[] =>
  ids.map((id) => (stage.querySelector(`#${id}`) as GroupHost).open);

/**
 * Records every write to `open` on any au-nav-group, from before the first render, through the
 * accessor on the element prototype. `byTest` marks the writes the test makes itself.
 */
function spyOnOpenWrites() {
  // The test environment wraps registered classes: walk up to the prototype that owns `open`.
  let prototype: object | null = (customElements.get('au-nav-group') as CustomElementConstructor)
    .prototype;
  while (prototype && !Object.getOwnPropertyDescriptor(prototype, 'open')) {
    prototype = Object.getPrototypeOf(prototype);
  }
  const descriptor = prototype ? Object.getOwnPropertyDescriptor(prototype, 'open') : undefined;
  if (!prototype || !descriptor?.get || !descriptor.set) throw new Error('open is not an accessor');
  const { get, set } = descriptor;
  const writes: Array<{ id: string; value: unknown; byTest: boolean }> = [];
  const state = { byTest: false };
  Object.defineProperty(prototype, 'open', {
    configurable: true,
    get(this: HTMLElement) {
      return get.call(this) as boolean;
    },
    set(this: HTMLElement, value: unknown) {
      writes.push({ id: this.id, value, byTest: state.byTest });
      set.call(this, value);
    },
  });
  const owner = prototype;
  restoreSpy = () => Object.defineProperty(owner, 'open', descriptor);
  return {
    writes,
    byTest: (write: () => void) => {
      state.byTest = true;
      try {
        write();
      } finally {
        state.byTest = false;
      }
    },
  };
}

let restoreSpy: (() => void) | undefined;

const globals = globalThis as unknown as Record<string, unknown>;
const savedObservers = {
  ResizeObserver: globals.ResizeObserver,
  MutationObserver: globals.MutationObserver,
};
afterEach(() => {
  restoreSpy?.();
  restoreSpy = undefined;
  for (const [name, value] of Object.entries(savedObservers)) globals[name] = value;
});

describe('Given au-sidebar-nav', () => {
  it('AC-5.SN1 When rendered, Then a nav named by label holds the items part with a default slot; blank falls back and a host aria-label is not copied', async () => {
    const { sn } = await renderSidebar(fixture());
    const shadow = sn.shadowRoot as ShadowRoot;
    const nav = shadow.querySelector('nav[part="nav"]') as HTMLElement;
    expect(nav).not.toBeNull();
    expect(nav).toHaveAttribute('aria-label', 'Sidebar');
    expect(nav.querySelector('[part="items"] slot:not([name])')).not.toBeNull();

    const named = await renderSidebar(fixture(null, 'label="Docs"'));
    expect(named.sn.shadowRoot?.querySelector('nav')).toHaveAttribute('aria-label', 'Docs');

    const blank = await renderSidebar(fixture(null, 'label="  "'));
    expect(blank.sn.shadowRoot?.querySelector('nav')).toHaveAttribute('aria-label', 'Sidebar');

    const hostLabel = await renderSidebar(fixture(null, 'aria-label="From host"'));
    expect(hostLabel.sn.shadowRoot?.querySelector('nav')).toHaveAttribute('aria-label', 'Sidebar');
    expect(hostLabel.sn.getAttribute('aria-label')).toBe('From host');
  });

  it('AC-5.SN6 When a link is current, Then only the groups on its path open; nested groups open; no-auto-reveal keeps them closed until revealCurrent()', async () => {
    const flat = await renderSidebar(fixture('l3'));
    expect(openOf(flat.stage, 'g1', 'g2', 'g3')).toEqual([false, true, false]);

    const nested = await renderSidebar(fixture('l3', '', true));
    expect(openOf(nested.stage, 'g1', 'g2', 'g2b', 'g3')).toEqual([false, true, true, false]);

    const manual = await renderSidebar(fixture('l3', 'no-auto-reveal'));
    expect(openOf(manual.stage, 'g1', 'g2', 'g3')).toEqual([false, false, false]);
    await manual.sn.revealCurrent();
    await manual.settle();
    expect(openOf(manual.stage, 'g1', 'g2', 'g3')).toEqual([false, true, false]);
  });

  it('AC-5.SN7 When the user closes the revealed group, Then unrelated updates keep it closed, a new current link reveals its group, and the parent never writes false', async () => {
    const spy = spyOnOpenWrites();
    const { stage, q, settle } = await renderSidebar(fixture('l3'));
    expect(openOf(stage, 'g1', 'g2', 'g3')).toEqual([false, true, false]);

    spy.byTest(() => (q<GroupHost>('g2').open = false));
    await settle();
    q<LinkHost>('l1').disabled = true;
    await settle();
    expect(openOf(stage, 'g2')).toEqual([false]);

    q('l3').removeAttribute('aria-current');
    q('l4').setAttribute('aria-current', 'page');
    await settle();
    expect(openOf(stage, 'g1', 'g2', 'g3')).toEqual([false, false, true]);

    // The parent wrote true (the two reveals) and never false. Stencil's own attribute sync writes
    // the empty string for a boolean attribute, which is true.
    const parentWrites = spy.writes.filter((write) => !write.byTest);
    expect(parentWrites.filter((write) => write.value === true).map((write) => write.id)).toEqual([
      'g2',
      'g3',
    ]);
    expect(parentWrites.some((write) => write.value === false || write.value === 'false')).toBe(
      false,
    );
  });

  it('AC-5.SN8 When it reveals and the current link moves, Then it writes no attribute on any au-nav-link', async () => {
    const result = await render(fixture(null));
    await result.waitForChanges();
    const stage = result.root as HTMLElement;
    const links = Array.from(stage.querySelectorAll('au-nav-link'));
    const mutations: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records)
        mutations.push(
          `${record.target instanceof Element ? record.target.id : ''}:${record.attributeName}`,
        );
    });
    for (const element of links) observer.observe(element, { attributes: true });

    stage.querySelector('#l3')?.setAttribute('aria-current', 'page');
    await result.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    // The reveal ran: there was something to write.
    expect((stage.querySelector('#g2') as GroupHost).open).toBe(true);

    stage.querySelector('#l3')?.removeAttribute('aria-current');
    stage.querySelector('#l4')?.setAttribute('aria-current', 'page');
    await result.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    expect((stage.querySelector('#g3') as GroupHost).open).toBe(true);
    observer.disconnect();

    expect(mutations.sort()).toEqual(['l3:aria-current', 'l3:aria-current', 'l4:aria-current']);
  });

  it('AC-5.SN9 When a nested sidebar holds the current link, Then the outer one opens nothing and the inner one opens its group', async () => {
    const { stage, q } = await renderSidebar(`<div id="stage">
      <au-sidebar-nav id="sn">
        <au-nav-group id="g3"><span slot="label">API</span>
          <au-sidebar-nav id="inner">
            <au-nav-group id="gx"><span slot="label">Inner</span>
              <au-nav-link id="x" href="#x" aria-current="page">x</au-nav-link>
            </au-nav-group>
          </au-sidebar-nav>
        </au-nav-group>
        <au-nav-link id="l5" href="#e">e</au-nav-link>
      </au-sidebar-nav>
    </div>`);
    expect(openOf(stage, 'gx')).toEqual([true]);
    expect(q<GroupHost>('g3').open).toBe(false);
  });

  it('AC-5.SN10 When a group with a current link is appended later, Then it opens; and without ResizeObserver and MutationObserver rendering does not throw', async () => {
    const { stage, q, settle } = await renderSidebar(fixture(null));
    const group = stage.ownerDocument.createElement('au-nav-group');
    group.id = 'g4';
    group.innerHTML =
      '<span slot="label">New</span><au-nav-link id="l6" href="#f" aria-current="page">f</au-nav-link>';
    q('sn').append(group);
    await settle();
    expect(q<GroupHost>('g4').open).toBe(true);

    delete globals.ResizeObserver;
    delete globals.MutationObserver;
    const bare = await renderSidebar(fixture('l3'));
    expect(bare.sn.shadowRoot?.querySelector('nav[part="nav"]')).not.toBeNull();
    expect(openOf(bare.stage, 'g2')).toEqual([true]);
  });
});
