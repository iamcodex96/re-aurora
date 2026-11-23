import { describe, expect, it, render } from '@stencil/vitest';

type TabsHost = HTMLElement & {
  selected: string | undefined;
  orientation: string;
  activation: string;
};
type TabHost = HTMLElement & { value: string; disabled: boolean; selected: boolean };
type PanelHost = HTMLElement & { value: string; active: boolean; noTabStop: boolean };

const NAMES = ['npm', 'pnpm', 'yarn'];

interface Fixture {
  /** Attributes on the `au-tabs` host, written as markup. */
  attrs?: string;
  /** Tab markup (`<au-tab>` elements), in order. Defaults to F3. */
  tabs?: string;
  /** Panel markup (`<au-tab-panel>` elements), in order. Defaults to F3. */
  panels?: string;
  /** Extra markup appended inside `au-tabs`. */
  extra?: string;
}

const tab = (value: string, attrs = ''): string =>
  `<au-tab slot="tab" value="${value}" ${attrs}>${value}</au-tab>`;
const panel = (value: string, content = '', attrs = ''): string =>
  `<au-tab-panel value="${value}" ${attrs}>${content || `${value} content`}</au-tab-panel>`;

/** F3 from the spec: tabs and panels npm, pnpm, yarn, labelled "Package manager". */
function f3({ attrs = '', tabs, panels, extra = '' }: Fixture = {}): string {
  return `<au-tabs aria-label="Package manager" ${attrs}>
    ${tabs ?? NAMES.map((name) => tab(name)).join('')}
    ${panels ?? NAMES.map((name) => panel(name)).join('')}
    ${extra}
  </au-tabs>`;
}

async function renderTabs(fixture: Fixture | string = {}) {
  const result = await render(typeof fixture === 'string' ? fixture : f3(fixture));
  await result.waitForChanges();
  const root = result.root as TabsHost;
  const tabByValue = (value: string) =>
    root.querySelector(`:scope > au-tab[value="${value}"]`) as TabHost;
  const panelByValue = (value: string) =>
    root.querySelector(`:scope > au-tab-panel[value="${value}"]`) as PanelHost;
  const tabs = Array.from(root.querySelectorAll(':scope > au-tab')) as TabHost[];
  const panels = Array.from(root.querySelectorAll(':scope > au-tab-panel')) as PanelHost[];
  /** Waits for the slotchange events of a DOM edit, then lets Stencil settle. */
  const settle = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    await result.waitForChanges();
  };
  return { ...result, root, tabs, panels, tabByValue, panelByValue, settle };
}

/** Records `au-tab-change` events reaching the host. */
function recordEvents(root: HTMLElement): CustomEvent[] {
  const events: CustomEvent[] = [];
  root.addEventListener('au-tab-change', (event) => events.push(event as CustomEvent));
  return events;
}

const part = (root: HTMLElement, name: string): Element | null | undefined =>
  root.shadowRoot?.querySelector(`[part="${name}"]`);

const tabstops = (items: HTMLElement[]): Array<string | null> =>
  items.map((item) => item.getAttribute('tabindex'));
const ariaSelected = (items: HTMLElement[]): Array<string | null> =>
  items.map((item) => item.getAttribute('aria-selected'));
const hiddenFlags = (items: HTMLElement[]): boolean[] =>
  items.map((item) => item.hasAttribute('hidden'));

describe('Given au-tabs with the F3 fixture', () => {
  it('AC-5.TB1 When rendered, Then the tablist is named and holds the tab slot, the panels sit outside it, and the indicator is a decorative sibling', async () => {
    const { root, tabs, panels } = await renderTabs();
    const tablist = part(root, 'tablist');
    const nav = part(root, 'nav');
    const panelsPart = part(root, 'panels');

    expect(tablist).toHaveAttribute('role', 'tablist');
    expect(tablist).toHaveAttribute('aria-label', 'Package manager');
    expect(tablist?.querySelector('slot[name="tab"]')).not.toBeNull();
    expect(tablist?.querySelector('slot:not([name])')).toBeNull();
    // The default slot sits in [part=panels], outside the tablist.
    expect(panelsPart?.querySelector('slot:not([name])')).not.toBeNull();
    expect(tablist?.contains(panelsPart ?? null)).toBe(false);
    // The indicator slot is a sibling of the tablist, inside the scroll container.
    const indicatorSlot = root.shadowRoot?.querySelector('slot[name="indicator"]');
    expect(indicatorSlot).not.toBeNull();
    expect(indicatorSlot?.parentElement).toBe(nav);
    expect(tablist?.parentElement).toBe(nav);
    expect(indicatorSlot?.querySelector('[part="indicator"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(tabs).toHaveLength(3);
    expect(panels).toHaveLength(3);
    for (const item of tabs) expect(item).toHaveAttribute('role', 'tab');
    for (const item of panels) expect(item).toHaveAttribute('role', 'tabpanel');
  });

  it('AC-5.TB2 When there is no selected, Then npm is selected, reflected, the tab stop, and only its panel is shown', async () => {
    const { root, tabs, panels } = await renderTabs();
    const [npm, pnpm, yarn] = tabs as [TabHost, TabHost, TabHost];

    expect(root.selected).toBe('npm');
    expect(root).toHaveAttribute('selected', 'npm');
    expect(npm.selected).toBe(true);
    expect(npm).toHaveAttribute('selected');
    expect(ariaSelected(tabs)).toEqual(['true', 'false', 'false']);
    expect(tabstops(tabs)).toEqual(['0', '-1', '-1']);
    expect(pnpm).not.toHaveAttribute('selected');
    expect(yarn).not.toHaveAttribute('selected');
    const [panelNpm, panelPnpm, panelYarn] = panels as [PanelHost, PanelHost, PanelHost];
    expect(panelNpm).toHaveAttribute('active');
    expect(panelNpm).not.toHaveAttribute('hidden');
    for (const hidden of [panelPnpm, panelYarn]) {
      expect(hidden).toHaveAttribute('hidden');
      expect(hidden).not.toHaveAttribute('active');
    }
  });

  it('AC-5.TB3 When no item has an id, Then every item gets a distinct id and the aria-controls and aria-labelledby relations pair up', async () => {
    const { tabs, panels } = await renderTabs();
    const ids = [...tabs, ...panels].map((item) => item.id);

    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    tabs.forEach((item, index) => {
      expect(item).toHaveAttribute('aria-controls', panels[index]?.id ?? 'missing');
      expect(panels[index]).toHaveAttribute('aria-labelledby', item.id);
    });
  });

  it('AC-5.TB3 When tab npm has a consumer id, Then it is kept and panel npm is labelled by it', async () => {
    const { tabByValue, panelByValue } = await renderTabs({
      tabs: [tab('npm', 'id="install-npm"'), tab('pnpm'), tab('yarn')].join(''),
    });

    expect(tabByValue('npm').id).toBe('install-npm');
    expect(panelByValue('npm')).toHaveAttribute('aria-labelledby', 'install-npm');
    expect(tabByValue('npm')).toHaveAttribute('aria-controls', panelByValue('npm').id);
  });

  it('AC-5.TB4 When selected is pnpm, Then pnpm is the only selected tab and tab stop, only its panel is shown and selected stays pnpm', async () => {
    const { root, tabs, panels } = await renderTabs({ attrs: 'selected="pnpm"' });

    expect(ariaSelected(tabs)).toEqual(['false', 'true', 'false']);
    expect(tabstops(tabs)).toEqual(['-1', '0', '-1']);
    expect(hiddenFlags(panels)).toEqual([true, false, true]);
    expect(root.selected).toBe('pnpm');
  });

  it('AC-5.TB5 When selected is set programmatically, Then the selection and panel follow, selected reflects and no au-tab-change fires', async () => {
    const { root, tabs, panels, waitForChanges } = await renderTabs({ attrs: 'selected="npm"' });
    const events = recordEvents(root);

    root.selected = 'yarn';
    await waitForChanges();

    expect(ariaSelected(tabs)).toEqual(['false', 'false', 'true']);
    expect(hiddenFlags(panels)).toEqual([true, true, false]);
    expect(root).toHaveAttribute('selected', 'yarn');
    expect(events).toEqual([]);
  });

  it('AC-5.TB6 When selected names a tab that is not there yet, Then the fallback is shown without rewriting selected, and the tab takes over when it arrives', async () => {
    const { root, tabs, tabByValue, panelByValue, settle } = await renderTabs({
      attrs: 'selected="bun"',
    });
    const events = recordEvents(root);

    expect(ariaSelected(tabs)).toEqual(['true', 'false', 'false']);
    expect(panelByValue('npm')).not.toHaveAttribute('hidden');
    expect(root.selected).toBe('bun');

    root.insertAdjacentHTML('beforeend', tab('bun') + panel('bun'));
    await settle();

    expect(tabByValue('bun')).toHaveAttribute('aria-selected', 'true');
    expect(tabByValue('npm')).toHaveAttribute('aria-selected', 'false');
    expect(panelByValue('bun')).not.toHaveAttribute('hidden');
    expect(panelByValue('npm')).toHaveAttribute('hidden');
    expect(root.selected).toBe('bun');
    expect(events).toEqual([]);
  });

  it('AC-5.TB7 When npm is disabled and nothing is selected, Then it is skipped and pnpm is selected, the tab stop and the value of selected', async () => {
    const { root, tabs, tabByValue } = await renderTabs({
      tabs: [tab('npm', 'disabled'), tab('pnpm'), tab('yarn')].join(''),
    });
    const npm = tabByValue('npm');

    expect(npm).toHaveAttribute('aria-disabled', 'true');
    expect(npm).not.toHaveAttribute('tabindex');
    expect(npm).toHaveAttribute('aria-selected', 'false');
    expect(npm.disabled).toBe(true);
    expect(tabByValue('pnpm')).toHaveAttribute('aria-selected', 'true');
    expect(tabstops(tabs)).toEqual([null, '0', '-1']);
    expect(root.selected).toBe('pnpm');
  });

  it('AC-5.TB8 When the requested selected tab is disabled, Then it stays selected with its panel shown and the first enabled tab is the tab stop', async () => {
    const { tabs, tabByValue, panelByValue } = await renderTabs({
      attrs: 'selected="pnpm"',
      tabs: [tab('npm'), tab('pnpm', 'disabled'), tab('yarn')].join(''),
    });
    const pnpm = tabByValue('pnpm');

    expect(pnpm).toHaveAttribute('aria-selected', 'true');
    expect(pnpm).toHaveAttribute('aria-disabled', 'true');
    expect(pnpm).not.toHaveAttribute('tabindex');
    expect(panelByValue('pnpm')).not.toHaveAttribute('hidden');
    expect(tabstops(tabs)).toEqual(['0', null, '-1']);
  });

  it('AC-5.TB9 When a consumer sets tab.selected, Then true selects through the parent without an event and false is reverted', async () => {
    const { root, tabByValue, waitForChanges } = await renderTabs({ attrs: 'selected="npm"' });
    const events = recordEvents(root);
    const yarn = tabByValue('yarn');

    yarn.selected = true;
    await waitForChanges();

    expect(root.selected).toBe('yarn');
    expect(tabByValue('npm').selected).toBe(false);
    expect(events).toEqual([]);

    yarn.selected = false;
    await waitForChanges();

    expect(yarn.selected).toBe(true);
    expect(root.selected).toBe('yarn');
  });

  it('AC-5.TB10 When orientation is vertical, Then the tablist has aria-orientation and the base has the vertical class', async () => {
    const { root } = await renderTabs({ attrs: 'orientation="vertical"' });

    expect(part(root, 'tablist')).toHaveAttribute('aria-orientation', 'vertical');
    expect(part(root, 'base')).toHaveClass('tabs--vertical');
    expect(part(root, 'base')).not.toHaveClass('tabs--horizontal');
  });

  it('AC-5.TB10 When orientation is missing or invalid, Then aria-orientation is absent and the horizontal class applies', async () => {
    for (const attrs of ['', 'orientation="diagonal"']) {
      const { root } = await renderTabs({ attrs });

      expect(part(root, 'tablist')).not.toHaveAttribute('aria-orientation');
      expect(part(root, 'base')).toHaveClass('tabs--horizontal');
      expect(part(root, 'base')).not.toHaveClass('tabs--vertical');
    }
  });

  it('AC-5.TB10 When activation is invalid, Then the component behaves as manual and automatic is honored', async () => {
    const invalid = await renderTabs({ attrs: 'activation="sideways"' });
    expect(part(invalid.root, 'base')).toHaveClass('tabs--manual');
    expect(part(invalid.root, 'base')).not.toHaveClass('tabs--automatic');

    const automatic = await renderTabs({ attrs: 'activation="automatic"' });
    expect(part(automatic.root, 'base')).toHaveClass('tabs--automatic');
    expect(automatic.root).toHaveAttribute('activation', 'automatic');
  });

  it('AC-5.TB11 When rendered, Then only the active panel has tabindex 0, it follows the selection, and no-tab-stop removes it', async () => {
    const { root, panels, panelByValue, waitForChanges } = await renderTabs();

    expect(tabstops(panels)).toEqual(['0', null, null]);

    root.selected = 'pnpm';
    await waitForChanges();

    expect(tabstops(panels)).toEqual([null, '0', null]);

    const opt = await renderTabs({
      panels: [panel('npm', '', 'no-tab-stop'), panel('pnpm'), panel('yarn')].join(''),
    });
    expect(opt.panelByValue('npm')).not.toHaveAttribute('tabindex');
    expect(opt.panelByValue('npm')).toHaveAttribute('no-tab-stop');
    expect(panelByValue('pnpm')).toHaveAttribute('tabindex', '0');
  });

  it('AC-5.TB12 When there are unpaired, blank and duplicate items, Then each is handled without breaking the valid ones', async () => {
    const { tabs, panels, tabByValue, panelByValue } = await renderTabs({
      tabs: [
        ...NAMES.map((name) => tab(name)),
        tab('bun'),
        '<au-tab slot="tab" value="">blank</au-tab>',
        '<au-tab slot="tab" value="npm" id="dup-npm">npm again</au-tab>',
      ].join(''),
      panels: [...NAMES.map((name) => panel(name)), panel('deno')].join(''),
    });
    const bun = tabByValue('bun');
    const blank = tabs[4] as TabHost;
    const duplicate = tabs[5] as TabHost;
    const deno = panelByValue('deno');

    expect(bun).not.toHaveAttribute('aria-controls');
    expect(bun).toHaveAttribute('tabindex', '-1');
    expect(deno).toHaveAttribute('hidden');
    expect(deno).not.toHaveAttribute('aria-labelledby');
    for (const skipped of [blank, duplicate]) {
      expect(skipped).toHaveAttribute('aria-disabled', 'true');
      expect(skipped).not.toHaveAttribute('tabindex');
      expect(skipped).toHaveAttribute('aria-selected', 'false');
    }
    const first = tabs[0] as TabHost;
    expect(first).toHaveAttribute('aria-controls', panelByValue('npm').id);
    expect(panelByValue('npm')).toHaveAttribute('aria-labelledby', first.id);
    expect(panels).toHaveLength(4);
  });

  it('AC-5.TB14 When a tab and its panel are removed and re-appended, Then they are paired again, and removing the selected tab falls back without an event', async () => {
    const { root, tabs, tabByValue, panelByValue, settle } = await renderTabs({
      attrs: 'selected="npm"',
    });
    const events = recordEvents(root);
    const pnpmTab = tabByValue('pnpm');
    const pnpmPanel = panelByValue('pnpm');

    pnpmTab.remove();
    pnpmPanel.remove();
    await settle();
    // Re-inserted at their original place (before yarn), so the DOM order is npm, pnpm, yarn.
    tabByValue('yarn').before(pnpmTab);
    panelByValue('yarn').before(pnpmPanel);
    await settle();

    expect(pnpmTab).toHaveAttribute('tabindex', '-1');
    expect(pnpmTab).toHaveAttribute('aria-selected', 'false');
    expect(pnpmTab).toHaveAttribute('aria-controls', pnpmPanel.id);
    expect(pnpmPanel).toHaveAttribute('hidden');

    const npmTab = tabs[0] as TabHost;
    npmTab.remove();
    await settle();

    expect(pnpmTab).toHaveAttribute('aria-selected', 'true');
    expect(root.selected).toBe('npm');
    expect(events).toEqual([]);

    root.insertBefore(npmTab, root.firstElementChild);
    await settle();

    expect(npmTab).toHaveAttribute('aria-selected', 'true');
    expect(pnpmTab).toHaveAttribute('aria-selected', 'false');
    expect(events).toEqual([]);
  });

  it('AC-5.TB15 When values change, Then pairing follows, and disabling the selected tab keeps it selected and moves the tab stop', async () => {
    const { tabs, panels, tabByValue, panelByValue, waitForChanges } = await renderTabs({
      attrs: 'selected="pnpm"',
    });
    const yarnTab = tabByValue('yarn');
    const yarnPanel = panelByValue('yarn');

    yarnTab.value = 'pnpm2';
    yarnPanel.value = 'pnpm2';
    await waitForChanges();

    expect(yarnTab).toHaveAttribute('aria-controls', yarnPanel.id);
    expect(yarnPanel).toHaveAttribute('aria-labelledby', yarnTab.id);

    tabByValue('pnpm').disabled = true;
    await waitForChanges();

    expect(tabByValue('pnpm')).toHaveAttribute('aria-selected', 'true');
    expect(tabstops(tabs)).toEqual(['0', null, '-1']);
    expect(hiddenFlags(panels)).toEqual([true, false, true]);
  });

  it('AC-5.TB18 When a consumer writes active=false on the active panel, Then it is true again and shown', async () => {
    const { panelByValue, waitForChanges } = await renderTabs();
    const active = panelByValue('npm');

    active.active = false;
    await waitForChanges();

    expect(active.active).toBe(true);
    expect(active).not.toHaveAttribute('hidden');
  });
});

describe('Given nested au-tabs', () => {
  const nested = (): string => {
    const inner = `<au-tabs aria-label="Inner" selected="a" id="inner">
      <au-tab slot="tab" value="a">a</au-tab>
      <au-tab slot="tab" value="b">b</au-tab>
      <au-tab-panel value="a">a content</au-tab-panel>
      <au-tab-panel value="b">b content</au-tab-panel>
    </au-tabs>`;
    return f3({
      attrs: 'selected="pnpm"',
      panels: [panel('npm'), panel('pnpm', inner), panel('yarn')].join(''),
    });
  };

  it('AC-5.TB16 When rendered, Then each set owns only its own items and an inner change leaves the outer set unchanged', async () => {
    const { root, tabs, panels, waitForChanges } = await renderTabs(nested());
    const inner = root.querySelector('#inner') as TabsHost;
    const innerTabs = Array.from(inner.querySelectorAll(':scope > au-tab')) as TabHost[];
    const innerPanels = Array.from(inner.querySelectorAll(':scope > au-tab-panel')) as PanelHost[];

    expect(tabs).toHaveLength(3);
    expect(tabstops(innerTabs)).toEqual(['0', '-1']);
    innerTabs.forEach((item, index) => {
      expect(item).toHaveAttribute('aria-controls', innerPanels[index]?.id ?? 'missing');
      expect(item.id).not.toBe('');
      expect(tabs.map((outer) => outer.id)).not.toContain(item.id);
    });
    const outerIds = tabs.map((item) => item.id);

    const before = {
      stops: tabstops(tabs),
      selected: ariaSelected(tabs),
      hidden: hiddenFlags(panels),
    };
    (innerTabs[1] as TabHost).disabled = true;
    await waitForChanges();

    expect(tabstops(tabs)).toEqual(before.stops);
    expect(ariaSelected(tabs)).toEqual(before.selected);
    expect(hiddenFlags(panels)).toEqual(before.hidden);
    expect(tabs.map((item) => item.id)).toEqual(outerIds);
    expect(root.selected).toBe('pnpm');
    expect(inner.selected).toBe('a');
    expect(innerTabs[1]).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Given lazy au-tab-panel content', () => {
  it('AC-5.TB17 When a panel has never been active, Then its shadow root has no slot, and after activation it keeps the slot while hidden', async () => {
    const { root, panelByValue, waitForChanges } = await renderTabs({
      panels: [panel('npm'), panel('pnpm'), panel('yarn', '<p class="probe">Y</p>')].join(''),
    });
    const yarn = panelByValue('yarn');
    const probe = yarn.querySelector('.probe') as HTMLElement;

    // The effective selection is activated as soon as the first render settles.
    expect(panelByValue('npm').shadowRoot?.querySelector('slot')).not.toBeNull();
    expect(yarn.shadowRoot?.querySelector('slot')).toBeNull();
    // happy-dom does not implement `assignedSlot`; the browser check is in AC-5.TB40.
    expect(probe.assignedSlot ?? null).toBeNull();

    root.selected = 'yarn';
    await waitForChanges();

    const slots = yarn.shadowRoot?.querySelectorAll('slot') ?? [];
    expect(slots).toHaveLength(1);
    expect(slots[0]?.hasAttribute('name')).toBe(false);
    expect(Array.from(slots[0]?.assignedElements() ?? [])).toContain(probe);

    root.selected = 'npm';
    await waitForChanges();

    expect(yarn.shadowRoot?.querySelectorAll('slot')).toHaveLength(1);
    expect(yarn.contains(probe)).toBe(true);
    expect(yarn).toHaveAttribute('hidden');
  });

  it('AC-5.TB41 When a panel starts with a template, Then it is stamped once on first activation and stays mounted, and a later template is never stamped', async () => {
    const { root, panelByValue, waitForChanges } = await renderTabs({
      panels: [
        panel('npm'),
        panel('pnpm', '<p>text</p><template><span class="late-probe">late</span></template>'),
        `<au-tab-panel value="yarn">
          <template><span class="probe">Y</span></template>
        </au-tab-panel>`,
      ].join(''),
    });
    const yarn = panelByValue('yarn');
    const stamped = (): Element[] => Array.from(yarn.children).filter((c) => c.matches('.probe'));

    expect(yarn.querySelector('.probe')).toBeNull();

    root.selected = 'yarn';
    await waitForChanges();

    expect(stamped()).toHaveLength(1);
    expect(yarn.querySelector('template')?.nextElementSibling).toBe(stamped()[0]);

    root.selected = 'npm';
    await waitForChanges();
    root.selected = 'yarn';
    await waitForChanges();

    expect(stamped()).toHaveLength(1);

    root.selected = 'pnpm';
    await waitForChanges();

    expect(panelByValue('pnpm').querySelector('.late-probe')).toBeNull();
  });
});
