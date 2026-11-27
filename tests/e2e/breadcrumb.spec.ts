import { expect, test, type Page } from '@playwright/test';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';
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

/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'basic',
  'custom-separator',
  'long-trail',
  'truncated',
  'new-tab',
  'rtl',
] as const;

type Request = Parameters<typeof openStoryAt>[1];

/** The Playground, whose ids are unprefixed: `#breadcrumb`, `#docs`, `#core`, `#intro`. */
const open = (page: Page, request: Request, name: 'Playground' | 'Variants' = 'Playground') =>
  openStoryAt(
    page,
    request,
    TITLE,
    name,
    name === 'Variants' ? '#variant-current-link-breadcrumb' : READY,
  );

/** The Usage page, ready once the section's breadcrumb is mounted. Ids carry the section name. */
const usage = (page: Page, request: Request, section: (typeof USAGE_SECTIONS)[number]) =>
  openStoryAt(page, request, TITLE, 'Usage', `#${section}-breadcrumb`);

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

test.describe('Given the Custom Separator, RTL, Long Trail and Truncated usage sections', () => {
  test('AC-5.BC9 When the separator property is set, Then the separator draws it', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'custom-separator');
    await frames(page, 2);
    expect(await separatorStyle(page, '#custom-separator-core', 'content', '::before')).toContain(
      '›',
    );
  });

  test('AC-5.BC9 When the layout is right-to-left, Then the separator is mirrored and the first item is the rightmost', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'rtl');
    await frames(page, 2);
    expect(await separatorStyle(page, '#rtl-core', 'scale')).toBe('-1 1');

    const rights = await page.evaluate(() =>
      ['#rtl-docs', '#rtl-core', '#rtl-intro'].map(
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
    await usage(page, request, 'long-trail');
    await frames(page, 2);

    const sizes = await page.evaluate(() => {
      const list = document
        .querySelector('#long-trail-breadcrumb')
        ?.shadowRoot?.querySelector('[part="list"]');
      if (!list) throw new Error('no list');
      return { scrollWidth: list.scrollWidth, clientWidth: list.clientWidth };
    });
    expect(sizes.scrollWidth).toBeLessThanOrEqual(sizes.clientWidth);
    const tops = await page.evaluate(() => [
      document.querySelector('#long-trail-first')?.getBoundingClientRect().top ?? 0,
      document.querySelector('#long-trail-last')?.getBoundingClientRect().top ?? 0,
    ]);
    expect(tops[1]).toBeGreaterThan(tops[0] as number);
  });

  test('AC-5.BC10 When a label is longer than the maximum inline size, Then it is cut with an ellipsis and its name is complete', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'truncated');
    await frames(page, 2);

    const width = Number.parseFloat(await linkStyle(page, '#truncated-long', 'inline-size'));
    const max = await page.evaluate(
      () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * 8,
    );
    expect(width).toBeLessThanOrEqual(max + 0.5);
    expect(await linkStyle(page, '#truncated-long', 'text-overflow')).toBe('ellipsis');
    const handle = await page.locator('#truncated-long a').elementHandle();
    if (!handle) throw new Error('no inner link in #truncated-long');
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

  test('AC-5.BCT5 When axe runs on the Playground and Variants, Then it reports no serious or critical violations and contrast passes on the canvas', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Playground');
    await expect(page.getByRole('navigation').first()).toBeVisible();
    await expectNoSeriousViolations(page);

    await open(page, request, 'Variants');
    await expect(page.getByRole('navigation').first()).toBeVisible();
    await expectNoSeriousViolations(page);
    await expectNoContrastViolations(page);
  });

  for (const section of USAGE_SECTIONS) {
    test(`AC-5.BCT5 When axe runs on the Usage ${section} section, Then it reports no serious or critical violations and contrast passes on the canvas`, async ({
      page,
      request,
    }) => {
      await usage(page, request, section);
      await expect(page.locator(`[data-section="${section}"] nav`).first()).toBeVisible();
      await expectNoSeriousViolations(page);
      await expectNoContrastViolations(page);
    });
  }
});

test.describe('Given the Navigation/Breadcrumb stories', () => {
  test('When the Storybook catalogue is read, Then au-breadcrumb has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Navigation/Breadcrumb')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-breadcrumb in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Breadcrumb', 'Usage'));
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

test.describe('Given the Navigation/Breadcrumb Usage new-tab section', () => {
  test('When a crumb has target _blank, Then its link opens a new tab safely and names it for screen readers', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'new-tab');

    const link = page.locator('#new-tab-external a');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toHaveAttribute('rel', /noreferrer/);
  });
});
