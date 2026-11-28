import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const FIXTURE =
  '<button id="before">B</button><au-nav-link id="t" href="#dest">Docs</au-nav-link><button id="after">A</button><div id="dest">D</div>';
const DISABLED_FIXTURE =
  '<button id="before">B</button><au-nav-link id="t" href="#dest" disabled>Docs</au-nav-link><button id="after">A</button><div id="dest">D</div>';

declare global {
  interface Window {
    __navLinkClicks?: Array<{ target: string; composed: boolean; cancelable: boolean }>;
  }
}

/** Playwright pierces open shadow roots in CSS selectors; `a` is the link inside the host. */
const innerLink = (page: import('@playwright/test').Page) => page.locator('#t a');

const recordClicks = (page: import('@playwright/test').Page): Promise<void> =>
  page.evaluate(() => {
    window.__navLinkClicks = [];
    document.addEventListener('click', (event) =>
      window.__navLinkClicks?.push({
        target: (event.target as HTMLElement).tagName.toLowerCase(),
        composed: event.composed,
        cancelable: event.cancelable,
      }),
    );
  });

const isPlainHost = (node: {
  ignored: boolean;
  role: string | undefined;
  name: string | undefined;
}) =>
  node.ignored ||
  ((node.role === undefined || ['generic', 'none', 'GenericContainer'].includes(node.role)) &&
    !node.name);

test.describe('Given au-nav-link in a module fixture', () => {
  test('AC-5.NBL8 When Tab is pressed, Then the inner link takes one tab stop and one focus ring, with link role and no host artifact', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-nav-link', FIXTURE);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    const focus = await page.evaluate(() => ({
      host: document.activeElement?.id,
      inner: document.activeElement?.shadowRoot?.activeElement?.tagName,
    }));
    expect(focus).toEqual({ host: 't', inner: 'A' });
    const outlines = await page.evaluate(() => {
      const host = document.querySelector('#t') as HTMLElement;
      const link = host.shadowRoot?.querySelector('a') as HTMLElement;
      return {
        link: getComputedStyle(link).outlineStyle,
        host: getComputedStyle(host).outlineStyle,
      };
    });
    expect(outlines.link).not.toBe('none');
    expect(outlines.host).toBe('none');

    const linkHandle = await page.locator('#t a').elementHandle();
    const link = await axNode(page, linkHandle!);
    expect(link.role).toBe('link');
    expect(link.name).toBe('Docs');
    const hostNode = await axNode(page, (await page.locator('#t').elementHandle())!);
    expect(isPlainHost(hostNode), JSON.stringify(hostNode)).toBe(true);

    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('AC-5.NBL9 When Space and Enter are pressed on the link, Then only Enter activates it, with one native click', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-nav-link', FIXTURE);
    await recordClicks(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    await page.keyboard.press('Space');
    expect(await page.evaluate(() => window.__navLinkClicks)).toEqual([]);
    expect(await page.evaluate(() => location.hash)).toBe('');

    await page.keyboard.press('Enter');
    const clicks = await page.evaluate(() => window.__navLinkClicks);
    expect(clicks).toHaveLength(1);
    expect(clicks?.[0]?.target).toBe('au-nav-link');
    expect(await page.evaluate(() => location.hash)).toBe('#dest');
  });

  test('AC-5.NBL9 When a host listener cancels the click, Then the hash does not change and the event was composed and cancelable', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-nav-link', FIXTURE);
    await page.evaluate(() => {
      window.__navLinkClicks = [];
      document.querySelector('#t')?.addEventListener('click', (event) => {
        window.__navLinkClicks?.push({
          target: (event.target as HTMLElement).tagName.toLowerCase(),
          composed: event.composed,
          cancelable: event.cancelable,
        });
        event.preventDefault();
      });
    });

    await page.locator('#t').click();
    expect(await page.evaluate(() => location.hash)).toBe('');
    expect(await page.evaluate(() => window.__navLinkClicks)).toEqual([
      { target: 'au-nav-link', composed: true, cancelable: true },
    ]);
  });

  test('AC-5.NBL10 When the link is disabled, Then Tab skips it, a click does nothing and the inner link is a disabled link node', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-nav-link', DISABLED_FIXTURE);
    await recordClicks(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();

    const box = await page.locator('#t').boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    expect(await page.evaluate(() => window.__navLinkClicks)).toEqual([]);
    expect(await page.evaluate(() => location.hash)).toBe('');

    const link = await axNode(page, (await innerLink(page).elementHandle())!);
    expect(link.role).toBe('link');
    expect(link.name).toBe('Docs');
    expect(link.disabled).toBe(true);
  });
});

test.describe('Given Navigation/Nav Link › Variants', () => {
  test('AC-5.NBL11 Then the current link has a block-end indicator and a heavier weight without layout shift, and axe is clean', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'Variants'));
    await waitForStoryContent(page, '#current');
    await expect(page.getByRole('link', { name: 'Current' })).toBeVisible();

    const read = (id: string) =>
      page.evaluate((hostId) => {
        const link = document.querySelector(`#${hostId}`)?.shadowRoot?.querySelector('a');
        if (!link) throw new Error(`no link in #${hostId}`);
        const style = getComputedStyle(link);
        const rect = link.getBoundingClientRect();
        return {
          ariaCurrent: link.getAttribute('aria-current'),
          width: Number.parseFloat(style.borderBlockEndWidth),
          color: style.borderBlockEndColor,
          weight: Number(style.fontWeight),
          height: rect.height,
        };
      }, id);

    const current = await read('current');
    const plain = await read('default');
    expect(current.ariaCurrent).toBe('page');
    expect(current.width).toBeGreaterThanOrEqual(2);
    expect(current.color).not.toBe('rgba(0, 0, 0, 0)');
    expect(current.weight).toBeGreaterThan(plain.weight);
    expect(plain.ariaCurrent).toBeNull();
    expect(plain.color).toBe('rgba(0, 0, 0, 0)');
    // The bar is always present in transparent, so becoming current shifts nothing vertically.
    expect(plain.width).toBe(current.width);
    expect(plain.height).toBe(current.height);

    await page.evaluate(() =>
      document.querySelector('#default')?.setAttribute('aria-current', 'page'),
    );
    await expect.poll(async () => (await read('default')).color).not.toBe('rgba(0, 0, 0, 0)');
    expect((await read('default')).height).toBe(plain.height);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-nav-link inside a parent that sets the private start padding', () => {
  const paddingStart = (page: import('@playwright/test').Page): Promise<string> =>
    page.evaluate(
      () =>
        getComputedStyle(
          document.querySelector('#t')?.shadowRoot?.querySelector('a') as HTMLElement,
        ).paddingInlineStart,
    );

  test('AC-5.NBL12 When a parent sets --_aurora-nav-link-padding-inline-start, Then it applies, and a consumer --aurora-nav-link-padding-inline wins over it (N6)', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-nav-link',
      '<div id="parent" style="--_aurora-nav-link-padding-inline-start: 40px;"><au-nav-link id="t" href="#dest">Docs</au-nav-link></div>',
    );
    expect(await paddingStart(page)).toBe('40px');

    await page.evaluate(() =>
      document.querySelector('#t')?.setAttribute('style', '--aurora-nav-link-padding-inline: 3px'),
    );
    expect(await paddingStart(page)).toBe('3px');
  });
});

test.describe('Given au-nav-link inside a sidebar and a navbar (edge switches)', () => {
  const borders = (page: import('@playwright/test').Page, id: string) =>
    page.evaluate((hostId) => {
      const link = document.querySelector(`#${hostId}`)?.shadowRoot?.querySelector('a');
      if (!link) throw new Error(`no link in #${hostId}`);
      const style = getComputedStyle(link);
      return { blockEnd: style.borderBlockEndWidth, inlineStart: style.borderInlineStartWidth };
    }, id);

  test('AC-5.NBL13 When a thickness is set on one link host, Then it wins over the parent context and the edge switches pick the side', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-sidebar-nav', 'au-navbar', 'au-nav-link'],
      `<au-sidebar-nav id="sn" label="Docs"><au-nav-link id="s" href="#a" aria-current="page">A</au-nav-link><au-nav-link id="s2" href="#b">B</au-nav-link></au-sidebar-nav>
<au-navbar id="nb" style="width: 1000px"><a slot="brand" href="#home">Brand</a><au-nav-link slot="links" id="n" href="#a" aria-current="page">A</au-nav-link></au-navbar>
<au-nav-link id="alone" href="#a" aria-current="page">Alone</au-nav-link>`,
    );

    // A standalone link has no parent: the default bar is 2px at the block end.
    expect(await borders(page, 'alone')).toEqual({ blockEnd: '2px', inlineStart: '0px' });

    // The thickness on one host wins in the sidebar (inline start) and in the navbar (block end).
    await page.evaluate(() => {
      document
        .querySelector('#s')
        ?.setAttribute('style', '--aurora-nav-link-indicator-thickness: 5px');
    });
    await expect.poll(() => borders(page, 's')).toEqual({ blockEnd: '0px', inlineStart: '5px' });
    expect(await borders(page, 's2')).toEqual({ blockEnd: '0px', inlineStart: '2px' });

    await page.evaluate(() => {
      document
        .querySelector('#n')
        ?.setAttribute('style', '--aurora-nav-link-indicator-thickness: 5px');
    });
    await expect.poll(() => borders(page, 'n')).toEqual({ blockEnd: '5px', inlineStart: '0px' });

    // A thickness on the sidebar host still reaches every link (AC-5.SNT2).
    await page.evaluate(() => {
      document
        .querySelector('#sn')
        ?.setAttribute('style', '--aurora-nav-link-indicator-thickness: 4px');
    });
    await expect.poll(() => borders(page, 's2')).toEqual({ blockEnd: '0px', inlineStart: '4px' });
  });
});

test.describe('Given Navigation/Nav Link accessibility', () => {
  test('AC-5.NBT5 When axe runs on Variants, Then a link role is present and there are no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'Variants'));
    await waitForStoryContent(page, '#current');
    await expect(page.getByRole('link', { name: 'Default' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = ['basic', 'current', 'disabled', 'new-tab', 'slots'] as const;

test.describe('Given the Navigation/Nav Link stories', () => {
  test('When the Storybook catalogue is read, Then au-nav-link has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Navigation/Nav Link')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-nav-link in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'Usage'));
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

test.describe('Given the Navigation/Nav Link Playground and Usage', () => {
  test('When the Playground is rendered, Then one link sits in a named navigation and its controls drive the host', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'Playground'));
    await waitForStoryContent(page, '#playground-link');

    await expect(page.getByRole('navigation', { name: 'Nav link playground' })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Docs' })).toBeVisible();
    expect(await page.locator('#playground-link a').getAttribute('aria-current')).toBeNull();
  });

  test('When the usage story is rendered, Then every section has unique ids and the current and disabled samples behave', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'Usage'));
    await waitForStoryContent(page, '[data-section="basic"] au-nav-link');

    const ids = await page.locator('[id]').evaluateAll((elements) => elements.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    await expect(page.locator('[data-section="current"] au-nav-link a')).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.locator('[data-section="disabled"] au-nav-link a')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(page.locator('[data-section="new-tab"] au-nav-link a')).toHaveAttribute(
      'target',
      '_blank',
    );

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});
