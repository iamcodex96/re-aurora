import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Navigation/Sidebar Nav';

/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = ['docs-tree', 'static-sections', 'long-list', 'in-dialog', 'rtl'] as const;

/** The themes of AC-5.SNT1. The dark variants of glass and minimal set the color scheme. */
const THEMES = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
] as const;

/** FS from the spec: three sibling groups, all closed, no current link, then a link in the sidebar. */
const FS = `<button id="before">B</button>
<au-sidebar-nav id="sn">
  <au-nav-group id="g1"><span slot="label">Guide</span><au-nav-link id="l1" href="#a">A</au-nav-link></au-nav-group>
  <au-nav-group id="g2"><span slot="label">Advanced</span><au-nav-link id="l2" href="#b">B</au-nav-link><au-nav-link id="l3" href="#c">C</au-nav-link></au-nav-group>
  <au-nav-group id="g3"><span slot="label">API</span><au-nav-link id="l4" href="#d">D</au-nav-link></au-nav-group>
  <au-nav-link id="l5" href="#e">E</au-nav-link>
</au-sidebar-nav>
<button id="after">A</button>
<div style="block-size: 3000px;"></div>`;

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

/** The focused element as a chain through shadow roots, for example `#g1 > summary`. */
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

const scrollY = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);
const isOpen = (page: Page, selector: string): Promise<boolean> =>
  page.evaluate(
    (css) => (document.querySelector(css) as HTMLElement & { open: boolean }).open,
    selector,
  );

const rect = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });

/** The inner link of an au-nav-link host. */
const innerLink = (page: Page, selector: string): Locator => page.locator(`${selector} a`);

const linkStyle = (page: Page, selector: string, property: string): Promise<string> =>
  page.evaluate(
    ([hostSelector, prop]) => {
      const link = document.querySelector(hostSelector as string)?.shadowRoot?.querySelector('a');
      if (!link) throw new Error(`no link in ${hostSelector}`);
      return getComputedStyle(link).getPropertyValue(prop as string);
    },
    [selector, property] as const,
  );

/** A computed property of a part in a host's shadow root. */
const partStyle = (page: Page, selector: string, part: string, property: string): Promise<string> =>
  page.evaluate(
    ([hostSelector, partName, prop]) => {
      const found = document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(`[part="${partName}"]`);
      if (!found) throw new Error(`part not found: ${hostSelector} ${partName}`);
      return getComputedStyle(found).getPropertyValue(prop as string);
    },
    [selector, part, property] as const,
  );

/** Computed value of a probe styled with the same expression, under the current page state. */
async function probe(
  page: Page,
  property: 'border' | 'color' | 'background',
  value: string,
): Promise<string> {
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
  title = TITLE,
  readySelector = '#sidebar',
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, title, name));
  await waitForStoryContent(page, readySelector);
}

/** The Usage page, ready once `ready` is mounted. Ids inside a section are prefixed with it. */
const openUsage = (page: Page, request: APIRequestContext, ready: string): Promise<void> =>
  openStory(page, request, 'Usage', TITLE, ready);

const openFixture = async (page: Page): Promise<void> => {
  await openModuleFixture(page, ['au-sidebar-nav', 'au-nav-group', 'au-nav-link'], FS);
  await frames(page, 2);
};

const showDialog = (page: Page): Promise<void> =>
  page.evaluate(() =>
    (document.querySelector('#in-dialog-dialog') as HTMLElement & { show(): Promise<void> }).show(),
  );

test.describe('Given au-sidebar-nav in a module fixture (FS)', () => {
  test('AC-5.SN11 When the keyboard walks the closed sidebar, Then summaries and the top-level link are tab stops, Enter and Space toggle a group, and the summary is a disclosure', async ({
    page,
  }) => {
    await openFixture(page);
    await expect(page.getByRole('navigation', { name: 'Sidebar' })).toHaveCount(1);

    await page.locator('#before').focus();
    const walked: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      await page.keyboard.press('Tab');
      walked.push(await focusChain(page));
    }
    expect(walked).toEqual(['#g1 > summary', '#g2 > summary', '#g3 > summary', '#l5 > a']);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#g2 > summary');
    const summary = await page.locator('#g2 summary').elementHandle();
    if (!summary) throw new Error('no summary in #g2');
    expect(await axNode(page, summary)).toMatchObject({
      role: 'DisclosureTriangle',
      name: 'Advanced',
      expanded: false,
    });

    await page.keyboard.press('Enter');
    await expect.poll(() => isOpen(page, '#g2')).toBe(true);
    expect(await axNode(page, summary)).toMatchObject({ expanded: true });
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#l2 > a');

    await page.keyboard.press('Shift+Tab');
    expect(await focusChain(page)).toBe('#g2 > summary');
    await page.keyboard.press('Space');
    await expect.poll(() => isOpen(page, '#g2')).toBe(false);
    expect(await scrollY(page)).toBe(0);
    expect(await axNode(page, summary)).toMatchObject({ expanded: false });
  });
});

test.describe('Given the Long List and In Dialog usage sections', () => {
  test('AC-5.SN12 When Long List loads, Then both groups are open and only the aside scrolled the current link into view', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, '#long-list-sidebar');
    await frames(page, 2);

    expect(await isOpen(page, '#long-list-chapters-group')).toBe(true);
    expect(await isOpen(page, '#long-list-part-group')).toBe(true);
    const aside = await rect(page.locator('#long-list-scroller'));
    const current = await rect(innerLink(page, '#long-list-current-link'));
    expect(current.top).toBeGreaterThanOrEqual(aside.top);
    expect(current.bottom).toBeLessThanOrEqual(aside.bottom);
    expect(
      await page.locator('#long-list-scroller').evaluate((element) => element.scrollTop),
    ).toBeGreaterThan(0);
    expect(await scrollY(page)).toBe(0);
  });

  test('AC-5.SN13 When the dialog opens, Then the current link is revealed in the dialog body, the sidebar is reachable, and a link click closes the dialog', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, '#in-dialog-open');
    await frames(page, 2);
    expect(await scrollY(page)).toBe(0);

    await showDialog(page);
    await frames(page, 2);
    // The list overflows the dialog body, so the reveal has to scroll it.
    const scroller = page.locator('#in-dialog-dialog [part="body"]');
    expect(
      await scroller.evaluate((element) => element.scrollHeight - element.clientHeight),
    ).toBeGreaterThan(0);
    expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    const body = await rect(scroller);
    const current = await rect(innerLink(page, '#in-dialog-current-link'));
    expect(current.top).toBeGreaterThanOrEqual(body.top);
    expect(current.bottom).toBeLessThanOrEqual(body.bottom);
    expect(await scrollY(page)).toBe(0);

    const chains: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      await page.keyboard.press('Tab');
      chains.push(await focusChain(page));
    }
    expect(chains.some((chain) => /^#[a-z-]*(group|link)\b/.test(chain))).toBe(true);

    await innerLink(page, '#in-dialog-current-link').click();
    await expect.poll(() => isOpen(page, '#in-dialog-dialog')).toBe(false);
    expect(await page.evaluate(() => location.hash)).toBe('#in-dialog-topic-45');
  });

  test('AC-5.SN14 When aria-current moves to a link in another closed group, Then that group opens and the link scrolls into view without moving the page', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, '#long-list-sidebar');
    await frames(page, 2);
    expect(await isOpen(page, '#long-list-intro-group')).toBe(false);

    await page.evaluate(() => {
      document.querySelector('#long-list-current-link')?.removeAttribute('aria-current');
      document.querySelector('#long-list-intro-start-link')?.setAttribute('aria-current', 'page');
    });
    await frames(page, 2);

    expect(await isOpen(page, '#long-list-intro-group')).toBe(true);
    const aside = await rect(page.locator('#long-list-scroller'));
    const link = await rect(innerLink(page, '#long-list-intro-start-link'));
    expect(link.top).toBeGreaterThanOrEqual(aside.top);
    expect(link.bottom).toBeLessThanOrEqual(aside.bottom);
    expect(await scrollY(page)).toBe(0);
  });
});

test.describe('Given the Playground and the RTL and Static Sections usage sections', () => {
  test('AC-5.SN15 When Playground loads, Then the current link has an inline-start bar and a heavier weight, and deeper links are indented; the RTL section mirrors it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await frames(page, 2);
    await expect(innerLink(page, '#timeline-link')).toHaveAttribute('aria-current', 'page');

    const width = Number.parseFloat(
      await linkStyle(page, '#timeline-link', 'border-inline-start-width'),
    );
    expect(width).toBeGreaterThanOrEqual(2);
    expect(await linkStyle(page, '#timeline-link', 'border-inline-start-color')).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
    expect(await linkStyle(page, '#timeline-link', 'border-block-end-width')).toBe('0px');
    expect(Number(await linkStyle(page, '#timeline-link', 'font-weight'))).toBeGreaterThan(
      Number(await linkStyle(page, '#profiling-link', 'font-weight')),
    );
    const depth1 = await rect(innerLink(page, '#intro-link'));
    const depth2 = await rect(innerLink(page, '#frames-link'));
    expect(depth2.left).toBeGreaterThan(depth1.left);

    await openUsage(page, request, '#rtl-sidebar');
    await frames(page, 2);
    expect(
      Number.parseFloat(await linkStyle(page, '#rtl-timeline-link', 'border-right-width')),
    ).toBeGreaterThanOrEqual(2);
    const rtl1 = await rect(innerLink(page, '#rtl-intro-link'));
    const rtl2 = await rect(innerLink(page, '#rtl-frames-link'));
    expect(rtl2.right).toBeLessThan(rtl1.right);
  });

  test('AC-5.SN16 When Static Sections loads, Then each section is a named group without a disclosure and its links are tab stops', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, '#static-sections-sidebar');
    const section = page.locator('[data-section="static-sections"]');
    for (const name of ['Getting started', 'Reference']) {
      await expect(section.getByRole('group', { name })).toHaveCount(1);
    }
    const disclosures = await section
      .locator('au-nav-group')
      .evaluateAll((groups) =>
        groups.map((group) => group.shadowRoot?.querySelectorAll('details, summary').length),
      );
    expect(disclosures).toEqual([0, 0]);

    // A probe button right before the sidebar, so Tab starts from a known place.
    await page.evaluate(() => {
      const probeButton = document.createElement('button');
      probeButton.id = 'probe-before';
      document.querySelector('#static-sections-sidebar')?.before(probeButton);
      probeButton.focus();
    });
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#static-sections-install-link > a');
  });
});

test.describe('Given au-sidebar-nav theming, forced colors, reduced motion and accessibility', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-5.SNT1 When the ${name} theme is active, Then the guide line, the indicator and the link text use the semantic tokens`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await frames(page, 2);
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

      await expect
        .poll(async () => {
          const guide = await partStyle(
            page,
            '#scheduler-group',
            'items',
            'border-inline-start-color',
          );
          return guide === (await probe(page, 'border', 'var(--aurora-color-border)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const bar = await linkStyle(page, '#timeline-link', 'border-inline-start-color');
          return bar === (await probe(page, 'border', 'var(--aurora-color-primary)'));
        })
        .toBe(true);
      // The current link's text uses the text token; the others use the muted text token.
      await expect
        .poll(async () => {
          const text = await linkStyle(page, '#timeline-link', 'color');
          return text === (await probe(page, 'color', 'var(--aurora-color-text)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const text = await linkStyle(page, '#profiling-link', 'color');
          return text === (await probe(page, 'color', 'var(--aurora-color-text-muted)'));
        })
        .toBe(true);
    });
  }

  test('AC-5.SNT2 When public properties are set on the host, Then the guide line and the indicator compute them over the context', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await frames(page, 2);
    await page.locator('#sidebar').evaluate((element) => {
      element.style.setProperty('--aurora-nav-group-guide-color', 'rgb(1, 2, 3)');
      element.style.setProperty('--aurora-nav-link-indicator-color', 'rgb(4, 5, 6)');
    });

    await expect
      .poll(() => partStyle(page, '#scheduler-group', 'items', 'border-inline-start-color'))
      .toBe('rgb(1, 2, 3)');
    await expect
      .poll(() => linkStyle(page, '#timeline-link', 'border-inline-start-color'))
      .toBe('rgb(4, 5, 6)');
  });

  test('AC-5.SNT3 When forced colors are active, Then the indicator, the guide line, the chevron and the focus ring use system colors', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Playground');
    await frames(page, 2);

    expect(await linkStyle(page, '#timeline-link', 'border-inline-start-color')).toBe(
      await probe(page, 'border', 'Highlight'),
    );
    expect(
      Number.parseFloat(await linkStyle(page, '#timeline-link', 'border-inline-start-width')),
    ).toBeGreaterThan(0);
    expect(await partStyle(page, '#scheduler-group', 'items', 'border-inline-start-color')).toBe(
      await probe(page, 'border', 'CanvasText'),
    );
    expect(await partStyle(page, '#core-group', 'chevron', 'stroke')).toBe(
      await partStyle(page, '#core-group', 'summary', 'color'),
    );

    // Walk with the keyboard until a summary has focus.
    let chain = '';
    for (let index = 0; index < 10 && !chain.endsWith('summary'); index += 1) {
      await page.keyboard.press('Tab');
      chain = await focusChain(page);
    }
    expect(chain).toMatch(/summary$/);
    const focused = await page.evaluate(() => {
      const group = document.activeElement as HTMLElement;
      const summary = group.shadowRoot?.activeElement as HTMLElement;
      return getComputedStyle(summary).outlineStyle;
    });
    expect(focused).not.toBe('none');
  });

  test('AC-5.SNT4 When reduced motion is requested, Then the chevron and the summary transition durations are 0s', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await frames(page, 2);
    await page
      .locator('#sidebar')
      .evaluate((element) =>
        element.style.setProperty('--aurora-nav-group-transition-duration', '300ms'),
      );
    const allZero = (value: string): boolean =>
      value.split(',').every((duration) => duration.trim() === '0s');
    expect(allZero(await partStyle(page, '#core-group', 'chevron', 'transition-duration'))).toBe(
      false,
    );
    expect(allZero(await partStyle(page, '#core-group', 'summary', 'transition-duration'))).toBe(
      false,
    );

    await page.emulateMedia({ reducedMotion: 'reduce' });

    const chevron = await partStyle(page, '#core-group', 'chevron', 'transition-duration');
    const summary = await partStyle(page, '#core-group', 'summary', 'transition-duration');
    expect(allZero(chevron), `chevron: ${chevron}`).toBe(true);
    expect(allZero(summary), `summary: ${summary}`).toBe(true);
  });

  test('AC-5.SNT5 When axe runs on the Playground and Variants, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await expect(page.getByRole('navigation').first()).toBeVisible();
    await expectNoSeriousViolations(page);

    await openStory(page, request, 'Variants', TITLE, '#variant-closed-sidebar');
    await expect(page.getByRole('navigation').first()).toBeVisible();
    await expectNoSeriousViolations(page);
  });

  for (const section of USAGE_SECTIONS) {
    test(`AC-5.SNT5 When axe runs on the Usage ${section} section, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openUsage(
        page,
        request,
        section === 'in-dialog' ? '#in-dialog-open' : `[data-section="${section}"] au-sidebar-nav`,
      );
      if (section === 'in-dialog') await showDialog(page);
      await expectNoSeriousViolations(page, `[data-section="${section}"]`);
    });
  }
});

test.describe('Given the Navigation/Sidebar Nav stories', () => {
  test('When the Storybook catalogue is read, Then au-sidebar-nav has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Navigation/Sidebar Nav')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-sidebar-nav in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Sidebar Nav', 'Usage'));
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
