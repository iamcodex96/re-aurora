import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import { resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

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

test.describe('Given Navigation/Nav Link › States', () => {
  test('AC-5.NBL11 Then the current link has a block-end indicator and a heavier weight without layout shift, and axe is clean', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'States'));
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

test.describe('Given Navigation/Nav Link accessibility', () => {
  test('AC-5.NBT5 When axe runs on States, Then a link role is present and there are no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Link', 'States'));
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
