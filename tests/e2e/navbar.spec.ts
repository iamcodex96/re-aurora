import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Navigation/Navbar';

/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'basic',
  'collapsed',
  'sticky',
  'with-actions',
  'new-tab',
  'disabled-link',
  'rtl',
] as const;

/** The themes of AC-5.NBT1. The dark variants of glass and minimal set the color scheme. */
const THEMES = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
] as const;

interface RecordedEvent {
  targetTag: string;
  open: boolean;
  reason: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
}

declare global {
  interface Window {
    __navbarEvents?: RecordedEvent[];
  }
}

/** FN from the spec. Brand and actions are outside the nav, links inside it. */
const FN = (attributes = '', width = 1000): string =>
  `<button id="before">B</button><au-navbar id="nb" style="width: ${width}px" ${attributes}><a slot="brand" id="brand" href="#home">Brand</a><au-nav-link slot="links" id="l1" href="#docs" aria-current="page">Docs</au-nav-link><au-nav-link slot="links" id="l2" href="#play">Playground</au-nav-link><button slot="actions" id="act">Theme</button></au-navbar><button id="after">A</button><div id="docs">D</div><div id="play">P</div>`;

async function openFn(page: Page, attributes = '', width = 1000): Promise<void> {
  await openModuleFixture(page, ['au-navbar', 'au-nav-link'], FN(attributes, width));
  await page.evaluate(() => {
    window.__navbarEvents = [];
    document.addEventListener('au-navbar-toggle', (event) => {
      const detail = (event as CustomEvent<{ open: boolean; reason: string }>).detail;
      window.__navbarEvents?.push({
        targetTag: (event.target as HTMLElement).tagName.toLowerCase(),
        open: detail.open,
        reason: detail.reason,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
      });
    });
  });
  // The first measurement has run and the bar has its layout.
  await frames(page, 2);
}

const frames = (page: Page, count: number): Promise<void> =>
  page.evaluate(
    (total) =>
      new Promise<void>((resolve) => {
        const step = (left: number): void => {
          if (left === 0) resolve();
          else requestAnimationFrame(() => step(left - 1));
        };
        step(total);
      }),
    count,
  );

const setWidth = (page: Page, width: number): Promise<void> =>
  page.evaluate((value) => {
    (document.querySelector('#nb') as HTMLElement).style.width = `${value}px`;
  }, width);

const events = (page: Page): Promise<RecordedEvent[]> =>
  page.evaluate(() => window.__navbarEvents ?? []);
const clearEvents = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.__navbarEvents = [];
  });
const reasons = async (page: Page): Promise<Array<[boolean, string]>> =>
  (await events(page)).map((event) => [event.open, event.reason]);

/** The focused element as a chain through shadow roots, for example `#l1 > a` or `#nb > button`. */
const focusChain = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const chain: string[] = [];
    let element: Element | null = document.activeElement;
    while (element) {
      chain.push(element.id ? `#${element.id}` : element.tagName.toLowerCase());
      element = element.shadowRoot?.activeElement ?? null;
    }
    return chain.join(' > ');
  });

const host = (page: Page): Locator => page.locator('#nb');
const menuButton = (page: Page): Locator => page.locator('#nb [part="menu-button"]');
const panel = (page: Page): Locator => page.locator('#nb [part="links"]');
const hasCollapsed = (page: Page): Promise<boolean> =>
  host(page).evaluate((element) => element.hasAttribute('collapsed'));
const isOpen = (page: Page): Promise<boolean> =>
  host(page).evaluate((element) => (element as HTMLElement & { open: boolean }).open);
const hash = (page: Page): Promise<string> => page.evaluate(() => location.hash);

async function expectNoSeriousViolations(page: Page, scope?: string): Promise<void> {
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  const results = await (scope ? builder.include(scope) : builder).analyze();
  expect(
    results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    ),
  ).toEqual([]);
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = '#navbar',
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
  await expect(page.getByRole('navigation').first()).toBeVisible();
}

/** The Usage page, ready once the section's navbar is mounted. Ids inside a section are prefixed. */
async function openUsage(
  page: Page,
  request: APIRequestContext,
  section: (typeof USAGE_SECTIONS)[number],
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
  await waitForStoryContent(page, `[data-section="${section}"] au-navbar >> nth=0`);
  await expect(page.locator(`[data-section="${section}"] nav`).first()).toBeVisible();
}

/** Computed color of a probe styled with the same expression, under the current page state. */
async function probe(page: Page, property: 'border' | 'background' | 'color', value: string) {
  return page.evaluate(
    ([prop, expression]) => {
      const element = document.createElement('div');
      element.style.cssText =
        prop === 'border'
          ? `border: 1px solid ${expression}`
          : prop === 'color'
            ? `color: ${expression}`
            : `background: ${expression}`;
      document.body.append(element);
      const style = getComputedStyle(element);
      const computed =
        prop === 'border'
          ? style.borderTopColor
          : prop === 'color'
            ? style.color
            : style.backgroundColor;
      element.remove();
      return computed;
    },
    [property, value] as const,
  );
}

/** A computed property of a part in the navbar's shadow root. */
const partStyle = (navbar: Locator, part: string, property: string): Promise<string> =>
  navbar.evaluate(
    (element, [selector, prop]) => {
      const found = element.shadowRoot?.querySelector(`[part="${selector}"]`);
      if (!found) throw new Error(`part not found: ${selector}`);
      return getComputedStyle(found).getPropertyValue(prop as string);
    },
    [part, property] as const,
  );

/** A computed property of the inner link of an au-nav-link host. */
const linkStyle = (page: Page, selector: string, property: string): Promise<string> =>
  page.evaluate(
    ([hostSelector, prop]) => {
      const link = document.querySelector(hostSelector as string)?.shadowRoot?.querySelector('a');
      if (!link) throw new Error(`no link in ${hostSelector}`);
      return getComputedStyle(link).getPropertyValue(prop as string);
    },
    [selector, property] as const,
  );

const rect = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });

test.describe('Given au-navbar breakpoints and the collapse rule (module fixture FN)', () => {
  test('AC-5.NB8 When the width crosses the md breakpoint, Then collapsed follows within two frames; lg and never behave', async ({
    page,
  }) => {
    await openFn(page, '', 1000);
    expect(await hasCollapsed(page)).toBe(false);

    await setWidth(page, 767);
    await frames(page, 2);
    expect(await hasCollapsed(page)).toBe(true);
    await expect(menuButton(page)).toBeVisible();
    await expect(panel(page)).toBeHidden();

    await setWidth(page, 768);
    await frames(page, 2);
    expect(await hasCollapsed(page)).toBe(false);
    await expect(menuButton(page)).toBeHidden();
    await expect(panel(page)).toBeVisible();

    await openFn(page, 'collapse="lg"', 900);
    expect(await hasCollapsed(page)).toBe(true);

    await openFn(page, 'collapse="never"', 320);
    expect(await hasCollapsed(page)).toBe(false);
    const base = await host(page).evaluate((element) => {
      const part = element.shadowRoot?.querySelector('[part="base"]') as HTMLElement;
      return { scrollWidth: part.scrollWidth, clientWidth: part.clientWidth };
    });
    expect(base.scrollWidth).toBeLessThanOrEqual(base.clientWidth);
  });

  // Chromium drops an `aria-controls` AX relation whose target is `hidden` (a plain native button
  // behaves the same) and NB4 requires `hidden` while closed, so the relation is asserted as an
  // attribute when closed and as an AX relation once open (spec amended, see AC-5.NB9).
  test('AC-5.NB9 When the keyboard walks the collapsed bar, Then the closed button names the links by aria-controls and the AX relation is exposed once they are shown', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#brand');
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#nb > button');

    await expect(menuButton(page)).toHaveAttribute('aria-controls', 'links');
    await expect(panel(page)).toHaveAttribute('id', 'links');
    const closed = await axNode(page, (await menuButton(page).elementHandle())!);
    expect(closed.role).toBe('button');
    expect(closed.name).toBe('Menu');
    expect(closed.expanded).toBe(false);

    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeVisible();
    const opened = await axNode(page, (await menuButton(page).elementHandle())!);
    expect(opened.expanded).toBe(true);
    expect(opened.controls).toEqual(['links']);
    expect(await reasons(page)).toEqual([[true, 'menu-button']]);

    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#l1 > a');
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#l2 > a');
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#act');
  });

  test('AC-5.NB5 When the pointer presses the menu button of an open menu, Then it closes once with menu-button and is not reopened by the outside rule', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);

    await menuButton(page).click();
    await expect(panel(page)).toBeHidden();
    await frames(page, 2);
    expect(await reasons(page)).toEqual([[false, 'menu-button']]);
    expect(await isOpen(page)).toBe(false);
  });

  test('AC-5.NB10 When Escape is pressed with the menu open, Then it closes, focus lands on the menu button, and a closed menu ignores Escape', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);
    await page.evaluate(() =>
      (document.querySelector('#l2')?.shadowRoot?.querySelector('a') as HTMLElement).focus(),
    );
    expect(await focusChain(page)).toBe('#l2 > a');

    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    expect(await focusChain(page)).toBe('#nb > button');
    expect(await reasons(page)).toEqual([[false, 'escape']]);

    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);
    expect(await focusChain(page)).toBe('#nb > button');
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    expect(await focusChain(page)).toBe('#nb > button');
    expect(await reasons(page)).toEqual([[false, 'escape']]);

    await clearEvents(page);
    await page.keyboard.press('Escape');
    expect(await events(page)).toEqual([]);
  });

  test('AC-5.NB11 When a link in the panel is clicked, Then it navigates and the menu closes, even when a router cancels the click', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    await menuButton(page).click();
    await clearEvents(page);

    await page.locator('#l2').click();
    expect(await hash(page)).toBe('#play');
    await expect(panel(page)).toBeHidden();
    expect(await reasons(page)).toEqual([[false, 'link']]);

    await page.evaluate(() =>
      document.addEventListener('click', (event) => event.preventDefault()),
    );
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);
    await page.locator('#l1').click();
    expect(await hash(page)).toBe('#play');
    await expect(panel(page)).toBeHidden();
    expect(await reasons(page)).toEqual([[false, 'link']]);
  });

  test('AC-5.NB12 When the pointer goes down outside or focus leaves, Then the menu closes with outside or focus-out and focus is not pulled in', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);

    // The panel is as wide as the navbar (600px); the page content to its right is not covered.
    const target = await page.locator('#docs').boundingBox();
    expect(target).not.toBeNull();
    const point = { x: 900, y: target!.y + target!.height / 2 };
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.id, point);
    expect(hit, 'the click point must reach #docs, not the open panel').toBe('docs');

    await page.mouse.click(point.x, point.y);
    await expect(panel(page)).toBeHidden();
    expect(await reasons(page)).toEqual([[false, 'outside']]);
    const chain = await focusChain(page);
    expect(chain.startsWith('#nb') || chain === '#brand' || chain.startsWith('#l')).toBe(false);

    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);
    await page.evaluate(() =>
      (document.querySelector('#l2')?.shadowRoot?.querySelector('a') as HTMLElement).focus(),
    );
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#act');
    expect(await isOpen(page)).toBe(true);
    expect(await events(page)).toEqual([]);

    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#after');
    await expect(panel(page)).toBeHidden();
    expect(await reasons(page)).toEqual([[false, 'focus-out']]);
  });

  test('AC-5.NB13 When the layout changes under focus, Then focus is never lost and resize closes the menu', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();
    await clearEvents(page);
    expect(await focusChain(page)).toBe('#nb > button');

    await setWidth(page, 1000);
    await frames(page, 2);
    expect(await isOpen(page)).toBe(false);
    expect(await reasons(page)).toEqual([[false, 'resize']]);
    expect(await focusChain(page)).toBe('#nb > nav');

    await openFn(page, '', 1000);
    await page.evaluate(() =>
      (document.querySelector('#l1')?.shadowRoot?.querySelector('a') as HTMLElement).focus(),
    );
    expect(await focusChain(page)).toBe('#l1 > a');
    await setWidth(page, 600);
    await frames(page, 2);
    expect(await focusChain(page)).toBe('#nb > button');
    expect(await events(page)).toEqual([]);
  });

  test('AC-5.NB14 When the collapsed menu opens, Then the panel overlays below the bar at the navbar width and the page does not move', async ({
    page,
  }) => {
    await openFn(page, '', 600);
    const before = await rect(page.locator('#docs'));
    await menuButton(page).click();
    await expect(panel(page)).toBeVisible();

    const bar = await rect(host(page));
    const open = await rect(panel(page));
    expect(open.top).toBeGreaterThanOrEqual(bar.bottom - 1);
    expect(Math.abs(open.width - bar.width)).toBeLessThanOrEqual(1);
    const after = await rect(page.locator('#docs'));
    expect(after.top).toBe(before.top);

    const first = await rect(page.locator('#l1'));
    const second = await rect(page.locator('#l2'));
    expect(second.top).toBeGreaterThan(first.top);
  });

  test('AC-5.NB15 When rendered, Then one Main navigation contains the links and not the brand or actions, and it survives the collapse', async ({
    page,
  }) => {
    await openFn(page, '', 1000);
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1);

    const descendantsOfNav = async (): Promise<string[]> => {
      const session = await page.context().newCDPSession(page);
      try {
        const { nodes } = (await session.send('Accessibility.getFullAXTree')) as {
          nodes: Array<{
            nodeId: string;
            childIds?: string[];
            ignored?: boolean;
            role?: { value?: unknown };
            name?: { value?: unknown };
          }>;
        };
        const byId = new Map(nodes.map((node) => [node.nodeId, node]));
        const nav = nodes.find(
          (node) => node.role?.value === 'navigation' && node.name?.value === 'Main',
        );
        if (!nav) throw new Error('no navigation named Main in the AX tree');
        const names: string[] = [];
        const visit = (id: string): void => {
          const node = byId.get(id);
          if (!node) return;
          if (!node.ignored && typeof node.name?.value === 'string' && node.name.value !== '') {
            names.push(`${String(node.role?.value)}:${node.name.value}`);
          }
          for (const child of node.childIds ?? []) visit(child);
        };
        for (const child of nav.childIds ?? []) visit(child);
        return names;
      } finally {
        await session.detach();
      }
    };

    const expanded = await descendantsOfNav();
    expect(expanded).toContain('link:Docs');
    expect(expanded).toContain('link:Playground');
    expect(expanded.join('|')).not.toMatch(/Brand|Theme/);
    expect(
      await host(page).evaluate((element) => {
        const nav = element.shadowRoot?.querySelector('nav') as HTMLElement;
        const slot = (name: string) =>
          element.shadowRoot?.querySelector(`slot[name="${name}"]`) as HTMLSlotElement;
        return {
          links: slot('links')
            .assignedElements()
            .map((assigned) => assigned.id),
          brandInNav: nav.contains(slot('brand')),
          actionsInNav: nav.contains(slot('actions')),
        };
      }),
    ).toEqual({ links: ['l1', 'l2'], brandInNav: false, actionsInNav: false });

    const hostNode = await axNode(page, (await host(page).elementHandle())!);
    expect(
      hostNode.ignored ||
        ((hostNode.role === undefined || ['generic', 'none'].includes(hostNode.role)) &&
          !hostNode.name),
      JSON.stringify(hostNode),
    ).toBe(true);

    await setWidth(page, 600);
    await frames(page, 2);
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(1);
    const collapsed = await descendantsOfNav();
    expect(collapsed).toContain('button:Menu');
  });
});

test.describe('Given au-navbar usage sections', () => {
  test('AC-5.NB16 When the Sticky box is scrolled, Then the bar sticks at the offset with the sticky z-index', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'sticky');
    const scroller = page.locator('#sticky-scroller');
    const navbar = page.locator('#sticky-navbar');
    await scroller.evaluate((element) => {
      element.scrollTop = 1000;
    });
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(900);
    // The box edge the bar sticks to: the top of the box, inside its border.
    const edge = async () =>
      scroller.evaluate((element) => element.getBoundingClientRect().top + element.clientTop);
    await expect.poll(async () => (await rect(navbar)).top - (await edge())).toBe(0);

    const zIndex = await navbar.evaluate((element) => getComputedStyle(element).zIndex);
    const sticky = await page.evaluate(() => {
      const probeElement = document.createElement('div');
      probeElement.style.cssText = 'position: relative; z-index: var(--aurora-z-index-sticky)';
      document.body.append(probeElement);
      const value = getComputedStyle(probeElement).zIndex;
      probeElement.remove();
      return value;
    });
    expect(sticky).not.toBe('auto');
    expect(zIndex).toBe(sticky);

    await navbar.evaluate((element) =>
      element.style.setProperty('--aurora-navbar-sticky-offset', '48px'),
    );
    await expect.poll(async () => (await rect(navbar)).top - (await edge())).toBe(48);
  });

  test('AC-5.NB17 When the RTL section is rendered, Then the bar mirrors and indicators sit on the block end, or the inline start in the open panel', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'rtl');
    const brand = await rect(page.locator('#rtl-navbar #rtl-brand'));
    const actions = await rect(page.locator('#rtl-navbar #rtl-actions-button'));
    expect(brand.left).toBeGreaterThan(actions.left);

    const edges = (selector: string) =>
      page.evaluate((hostSelector) => {
        const link = document.querySelector(hostSelector)?.shadowRoot?.querySelector('a');
        if (!link) throw new Error(`no link in ${hostSelector}`);
        const style = getComputedStyle(link);
        return {
          bottom: Number.parseFloat(style.borderBottomWidth),
          right: Number.parseFloat(style.borderRightWidth),
          left: Number.parseFloat(style.borderLeftWidth),
          rightColor: style.borderRightColor,
          bottomColor: style.borderBottomColor,
        };
      }, selector);

    const current = await edges('#rtl-navbar #rtl-docs-link');
    expect(current.bottom).toBeGreaterThanOrEqual(2);
    expect(current.right).toBe(0);
    expect(current.left).toBe(0);
    expect(current.bottomColor).not.toBe('rgba(0, 0, 0, 0)');

    await page
      .locator('#rtl-navbar-collapsed')
      .evaluate((element) => ((element as HTMLElement & { open: boolean }).open = true));
    await expect(page.locator('#rtl-navbar-collapsed [part="links"]')).toBeVisible();
    for (const id of ['docs-link', 'guides-link', 'playground-link']) {
      const stacked = await edges(`#rtl-navbar-collapsed #rtl-collapsed-${id}`);
      expect(stacked.right, id).toBeGreaterThanOrEqual(2);
      expect(stacked.left, id).toBe(0);
      expect(stacked.bottom, id).toBe(0);
    }
    expect((await edges('#rtl-navbar-collapsed #rtl-collapsed-docs-link')).rightColor).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
  });
});

test.describe('Given au-navbar theming, forced colors, reduced motion and accessibility', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-5.NBT1 When the ${name} theme is active, Then the bar keeps the surface channels at the overlay alpha, with the border and indicator tokens`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await page.evaluate(
        ([themeName, colorScheme]) => {
          const root = document.documentElement;
          if (themeName) root.setAttribute('data-aurora-theme', themeName);
          else root.removeAttribute('data-aurora-theme');
          if (colorScheme) root.setAttribute('data-aurora-color-scheme', colorScheme);
          else root.removeAttribute('data-aurora-color-scheme');
        },
        [theme, scheme] as const,
      );
      const navbar = page.locator('#navbar');

      // The glass surface token is translucent: the bar keeps its channels with the overlay alpha
      // (1 everywhere except glass, where the blur shows through; themes-identity TH-D2).
      await expect
        .poll(async () => {
          const background = await partStyle(navbar, 'base', 'background-color');
          const opaque = await probe(
            page,
            'background',
            'rgb(from var(--aurora-color-surface) r g b / var(--aurora-effect-overlay-alpha, 1))',
          );
          return background === opaque;
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const border = await partStyle(navbar, 'base', 'border-bottom-color');
          return border === (await probe(page, 'border', 'var(--aurora-color-border)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const color = await linkStyle(page, '#docs-link', 'border-bottom-color');
          return color === (await probe(page, 'border', 'var(--aurora-color-primary)'));
        })
        .toBe(true);
    });
  }

  test('AC-5.NBT2 When component tokens are set on the host, Then the bar and the current indicator use them over the context', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const navbar = page.locator('#navbar');
    await navbar.evaluate((element) => {
      element.style.setProperty('--aurora-navbar-background', 'rgb(1, 2, 3)');
      element.style.setProperty('--aurora-nav-link-indicator-color', 'rgb(4, 5, 6)');
    });

    await expect.poll(() => partStyle(navbar, 'base', 'background-color')).toBe('rgb(1, 2, 3)');
    await expect
      .poll(() => linkStyle(page, '#docs-link', 'border-bottom-color'))
      .toBe('rgb(4, 5, 6)');
  });

  test('AC-5.NBT3 When forced colors are active, Then the panel, the indicator, a disabled link and the focus ring use system colors', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openUsage(page, request, 'collapsed');
    const navbar = page.locator('#collapsed-navbar');
    await navbar.evaluate((element) => ((element as HTMLElement & { open: boolean }).open = true));
    await expect(page.locator('#collapsed-navbar [part="links"]')).toBeVisible();

    expect(await partStyle(navbar, 'links', 'border-top-color')).toBe(
      await probe(page, 'border', 'CanvasText'),
    );
    // The open panel stacks its links, so the indicator is on the inline start.
    await expect
      .poll(() => linkStyle(page, '#collapsed-docs-link', 'border-inline-start-color'))
      .toBe(await probe(page, 'border', 'Highlight'));
    expect(
      Number.parseFloat(await linkStyle(page, '#collapsed-docs-link', 'border-inline-start-width')),
    ).toBeGreaterThan(0);
    expect(await linkStyle(page, '#collapsed-soon-link', 'color')).toBe(
      await probe(page, 'color', 'GrayText'),
    );

    await page.evaluate(() => (document.querySelector('#collapsed-brand') as HTMLElement).focus());
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#collapsed-navbar > button');
    expect(await partStyle(navbar, 'menu-button', 'outline-style')).not.toBe('none');
  });

  test('AC-5.NBT4 When reduced motion is requested, Then every transition duration of the links and the menu button is 0s', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'collapsed');
    const navbar = page.locator('#collapsed-navbar');
    await navbar.evaluate((element) =>
      element.style.setProperty('--aurora-nav-link-transition-duration', '300ms'),
    );
    const allZero = (value: string): boolean =>
      value.split(',').every((duration) => duration.trim() === '0s');
    expect(allZero(await linkStyle(page, '#collapsed-docs-link', 'transition-duration'))).toBe(
      false,
    );
    expect(allZero(await partStyle(navbar, 'menu-button', 'transition-duration'))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });

    const link = await linkStyle(page, '#collapsed-docs-link', 'transition-duration');
    expect(allZero(link), `link: ${link}`).toBe(true);
    const button = await partStyle(navbar, 'menu-button', 'transition-duration');
    expect(allZero(button), `button: ${button}`).toBe(true);
  });

  test('AC-5.NBT5 When axe runs on the Playground and Variants, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await expectNoSeriousViolations(page);

    await openStory(page, request, 'Variants', '#variant-default-navbar');
    await expectNoSeriousViolations(page);
    await page.locator('#variant-collapsed-navbar').evaluate((element) => {
      (element as HTMLElement & { open: boolean }).open = true;
    });
    await expect(page.locator('#variant-collapsed-navbar [part="links"]')).toBeVisible();
    await expectNoSeriousViolations(page);
  });

  for (const section of USAGE_SECTIONS) {
    test(`AC-5.NBT5 When axe runs on the Usage ${section} section, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openUsage(page, request, section);
      const scope = `[data-section="${section}"]`;
      await expectNoSeriousViolations(page, scope);

      const collapsedId =
        section === 'collapsed'
          ? '#collapsed-navbar'
          : section === 'rtl'
            ? '#rtl-navbar-collapsed'
            : null;
      if (collapsedId) {
        await page
          .locator(collapsedId)
          .evaluate((element) => ((element as HTMLElement & { open: boolean }).open = true));
        await expect(page.locator(`${collapsedId} [part="links"]`)).toBeVisible();
        await expectNoSeriousViolations(page, scope);
      }
    });
  }
});

test.describe('Given the Navigation/Navbar stories', () => {
  test('When the Storybook catalogue is read, Then au-navbar has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Navigation/Navbar')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-navbar in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Navbar', 'Usage'));
    await waitForStoryContent(page, `[data-section="${USAGE_SECTIONS[0]}"]`);

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    for (const section of USAGE_SECTIONS) {
      await expect(page.locator(`[data-section="${section}"] code`).first()).toBeVisible();
    }
  });
});
