import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  THEMES,
  applyTheme,
  axSubtreeFlat,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  focusChain,
  frames,
  openStoryAt,
  probe,
  shadowStyle,
} from './helpers/navigation';
import { openModuleFixture } from './helpers/module-fixture';

const TITLE = 'Navigation/Breadcrumb';
const READY = '#breadcrumb';

const STORIES = [
  'Playground',
  'Custom Separator',
  'Long Trail',
  'Truncated',
  'New Tab',
  'RTL',
] as const;

const open = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: (typeof STORIES)[number],
) => openStoryAt(page, request, TITLE, name, READY);

/** The inner link of an `au-breadcrumb-item` host. */
const linkStyle = (page: Page, host: string, property: string): Promise<string> =>
  shadowStyle(page, host, 'a', property);
const separatorStyle = (page: Page, host: string, property: string, pseudo?: string) =>
  shadowStyle(page, host, '[part="separator"]', property, pseudo ?? null);

const TEXT_CRUMB_LAST = `<au-breadcrumb id="breadcrumb">
  <au-breadcrumb-item id="docs" href="#docs">Docs</au-breadcrumb-item>
  <au-breadcrumb-item id="core">Core architecture</au-breadcrumb-item>
</au-breadcrumb>`;

test.describe('Given the Playground story', () => {
  test('AC-5.BC7 When read through the accessibility tree, Then a named navigation holds a list of three listitems, link names carry no separator, and the current link is an exposed link', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);

    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(1);
    const tree = await axSubtreeFlat(page, 'navigation', 'Breadcrumb');
    expect(tree).not.toBeNull();
    const nodes = tree?.nodes ?? [];
    const live = nodes.filter((node) => !node.ignored);
    expect(live.filter((node) => node.role === 'list')).toHaveLength(1);
    expect(live.filter((node) => node.role === 'listitem')).toHaveLength(3);
    expect(live.filter((node) => node.role === 'link').map((node) => node.name)).toEqual([
      'Docs',
      'Introduction',
    ]);
    // The walker sees text (the text crumb), and none of it is the separator.
    expect(
      live.some((node) => node.role === 'StaticText' && node.name === 'Core architecture'),
    ).toBe(true);
    expect(live.filter((node) => node.role === 'StaticText' && /^[/\\›]$/.test(node.name))).toEqual(
      [],
    );

    const last = page.locator('#intro a');
    await expect(last).toHaveAttribute('aria-current', 'page');
    const handle = await last.elementHandle();
    if (!handle) throw new Error('no inner link in #intro');
    expect(await axNode(page, handle)).toMatchObject({ role: 'link', ignored: false });
    await expect(page.locator('#docs a')).not.toHaveAttribute('aria-current', /.*/);
  });

  test('AC-5.BC7 When the last item has no href, Then the listitem host carries aria-current and is an exposed listitem', async ({
    page,
  }) => {
    await openModuleFixture(page, ['au-breadcrumb', 'au-breadcrumb-item'], TEXT_CRUMB_LAST);
    await frames(page, 2);
    // The bare module fixture has no title or language, which axe reports for any page.
    await page.evaluate(() => {
      document.title = 'Breadcrumb fixture';
      document.documentElement.lang = 'en';
    });

    const host = page.locator('#core');
    await expect(host).toHaveAttribute('aria-current', 'page');
    const handle = await host.elementHandle();
    if (!handle) throw new Error('no #core host');
    expect(await axNode(page, handle)).toMatchObject({ role: 'listitem', ignored: false });
    await expectNoSeriousViolations(page);
  });

  test('AC-5.BC8 When Tab is pressed from before the trail, Then the links are tab stops and the text crumb is skipped; Enter follows the link', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);

    await page.locator('#before').focus();
    const walked: string[] = [];
    for (let index = 0; index < 3; index += 1) {
      await page.keyboard.press('Tab');
      walked.push(await focusChain(page));
    }
    expect(walked).toEqual(['#docs > a', '#intro > a', '#after']);

    await page.keyboard.press('Shift+Tab');
    expect(await focusChain(page)).toBe('#intro > a');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#intro');
  });

  test('AC-5.BC8 When a host click listener cancels the click, Then the hash does not change', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);
    await page.evaluate(() => {
      document.querySelector('#docs')?.addEventListener('click', (event) => event.preventDefault());
    });
    const before = await page.evaluate(() => location.hash);
    await page.locator('#docs a').click();
    await frames(page, 2);
    expect(await page.evaluate(() => location.hash)).toBe(before);
  });

  test('AC-5.BC9 When the first item renders its separator, Then it is hidden and the others draw a slash', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);

    expect(await separatorStyle(page, '#docs', 'display')).toBe('none');
    for (const host of ['#core', '#intro']) {
      expect(await separatorStyle(page, host, 'display')).not.toBe('none');
      expect(await separatorStyle(page, host, 'content', '::before')).toContain('/');
    }
  });

  test('AC-5.BC11 When the trail renders, Then a non-current link is underlined and the current one is not and is heavier', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);

    expect(await linkStyle(page, '#docs', 'text-decoration-line')).toBe('underline');
    expect(await linkStyle(page, '#intro', 'text-decoration-line')).toBe('none');
    expect(Number.parseInt(await linkStyle(page, '#intro', 'font-weight'), 10)).toBeGreaterThan(
      Number.parseInt(await linkStyle(page, '#docs', 'font-weight'), 10),
    );
  });
});

test.describe('Given the Custom Separator, RTL, Long Trail and Truncated stories', () => {
  test('AC-5.BC9 When the separator property is set, Then the separator draws it', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Custom Separator');
    await frames(page, 2);
    expect(await separatorStyle(page, '#core', 'content', '::before')).toContain('›');
  });

  test('AC-5.BC9 When the layout is right-to-left, Then the separator is mirrored and the first item is the rightmost', async ({
    page,
    request,
  }) => {
    await open(page, request, 'RTL');
    await frames(page, 2);
    expect(await separatorStyle(page, '#core', 'scale')).toBe('-1 1');

    const rights = await page.evaluate(() =>
      ['#docs', '#core', '#intro'].map(
        (selector) => document.querySelector(selector)?.getBoundingClientRect().right ?? 0,
      ),
    );
    expect(rights[0]).toBeGreaterThan(rights[1] as number);
    expect(rights[1]).toBeGreaterThan(rights[2] as number);
  });

  test('AC-5.BC10 When the trail is long in a 320px wrapper, Then the list wraps and does not scroll sideways', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Long Trail');
    await frames(page, 2);

    const sizes = await page.evaluate(() => {
      const list = document
        .querySelector('#breadcrumb')
        ?.shadowRoot?.querySelector('[part="list"]');
      if (!list) throw new Error('no list');
      return { scrollWidth: list.scrollWidth, clientWidth: list.clientWidth };
    });
    expect(sizes.scrollWidth).toBeLessThanOrEqual(sizes.clientWidth);
    const tops = await page.evaluate(() => [
      document.querySelector('#first')?.getBoundingClientRect().top ?? 0,
      document.querySelector('#last')?.getBoundingClientRect().top ?? 0,
    ]);
    expect(tops[1]).toBeGreaterThan(tops[0] as number);
  });

  test('AC-5.BC10 When a label is longer than the maximum inline size, Then it is cut with an ellipsis and its name is complete', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Truncated');
    await frames(page, 2);

    const width = Number.parseFloat(await linkStyle(page, '#long', 'inline-size'));
    const max = await page.evaluate(
      () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 8,
    );
    expect(width).toBeLessThanOrEqual(max + 0.5);
    expect(await linkStyle(page, '#long', 'text-overflow')).toBe('ellipsis');
    const handle = await page.locator('#long a').elementHandle();
    if (!handle) throw new Error('no inner link in #long');
    expect((await axNode(page, handle)).name).toBe('A very long section title that cannot fit');
  });
});

test.describe('Given au-breadcrumb theming, forced colors, reduced motion and accessibility', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-5.BCT1 When the ${name} theme is active, Then link, current and separator colors use the semantic tokens and contrast passes`, async ({
      page,
      request,
    }) => {
      await open(page, request, 'Playground');
      await frames(page, 2);
      await applyTheme(page, theme, scheme);

      await expect
        .poll(async () => {
          const color = await linkStyle(page, '#docs', 'color');
          return color === (await probe(page, 'color', 'var(--aurora-color-primary)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const color = await linkStyle(page, '#intro', 'color');
          return color === (await probe(page, 'color', 'var(--aurora-color-text)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const color = await separatorStyle(page, '#core', 'color');
          return color === (await probe(page, 'color', 'var(--aurora-color-text-muted)'));
        })
        .toBe(true);
      await expectNoContrastViolations(page);
    });
  }

  test('AC-5.BCT2 When public properties are set on the breadcrumb, Then the separator and a non-current link compute them', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);
    await page.locator('#breadcrumb').evaluate((element) => {
      element.style.setProperty('--aurora-breadcrumb-separator-color', 'rgb(1, 2, 3)');
      element.style.setProperty('--aurora-breadcrumb-item-color', 'rgb(4, 5, 6)');
    });

    await expect.poll(() => separatorStyle(page, '#core', 'color')).toBe('rgb(1, 2, 3)');
    await expect.poll(() => linkStyle(page, '#docs', 'color')).toBe('rgb(4, 5, 6)');
  });

  test('AC-5.BCT3 When forced colors are active, Then links use LinkText, the current item and separators CanvasText, the underline stays and focus has an outline', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page, request, 'Playground');
    await frames(page, 2);

    expect(await linkStyle(page, '#docs', 'color')).toBe(await probe(page, 'color', 'LinkText'));
    expect(await linkStyle(page, '#intro', 'color')).toBe(await probe(page, 'color', 'CanvasText'));
    expect(await separatorStyle(page, '#core', 'color')).toBe(
      await probe(page, 'color', 'CanvasText'),
    );
    expect(await linkStyle(page, '#docs', 'text-decoration-line')).toBe('underline');

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#docs > a');
    expect(await linkStyle(page, '#docs', 'outline-style')).not.toBe('none');
  });

  test('AC-5.BCT4 When reduced motion is requested, Then the link transition durations are 0s', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await frames(page, 2);
    await page
      .locator('#breadcrumb')
      .evaluate((element) =>
        element.style.setProperty('--aurora-breadcrumb-item-transition-duration', '300ms'),
      );
    const allZero = (value: string): boolean =>
      value.split(',').every((duration) => duration.trim() === '0s');
    expect(allZero(await linkStyle(page, '#docs', 'transition-duration'))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await linkStyle(page, '#docs', 'transition-duration');
    expect(allZero(reduced), reduced).toBe(true);
  });

  for (const story of STORIES) {
    test(`AC-5.BCT5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await open(page, request, story);
      await expect(page.getByRole('navigation').first()).toBeVisible();
      await expectNoSeriousViolations(page);
    });
  }
});
