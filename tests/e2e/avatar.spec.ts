import { expect, test, type ElementHandle, type Page } from '@playwright/test';
import { axNode, axSubtreeOf, flattenAxTree } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  applyTheme,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
  shadowStyle,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/Avatar';
const POLL = { timeout: 5000 };

/** A 1x1 PNG. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** Serves the pixel for a path, and counts the requests. */
async function routePixel(page: Page, path: string): Promise<{ count: () => number }> {
  let requests = 0;
  await page.route(`**${path}`, (route) => {
    requests += 1;
    return route.fulfill({ contentType: 'image/png', body: PIXEL });
  });
  return { count: () => requests };
}

/** A part element in an avatar's shadow root, by the avatar's selector. */
async function inner(page: Page, host: string, part: string): Promise<ElementHandle<HTMLElement>> {
  const handle = await page.evaluateHandle(
    ([hostSelector, partName]) =>
      document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(`[part~="${partName as string}"]`),
    [host, part] as const,
  );
  const element = handle.asElement() as ElementHandle<HTMLElement> | null;
  if (!element) throw new Error(`${host} has no [part~="${part}"]`);
  return element;
}

interface Box {
  left: number;
  right: number;
  width: number;
  height: number;
}

/** Bounding box of an element of the page, or of a part in an avatar's shadow root. */
const box = (page: Page, host: string, part?: string): Promise<Box> =>
  page.evaluate(
    ([hostSelector, partName]) => {
      const element = document.querySelector(hostSelector as string);
      const target = partName
        ? element?.shadowRoot?.querySelector(`[part~="${partName as string}"]`)
        : element;
      if (!target) throw new Error(`not found: ${hostSelector} ${partName ?? ''}`);
      const { left, right, width, height } = target.getBoundingClientRect();
      return { left, right, width, height };
    },
    [host, part ?? null] as const,
  );

const imageState = (page: Page, host: string): Promise<string | null> =>
  page.evaluate(
    (selector) => document.querySelector(selector)?.getAttribute('image-state') ?? null,
    host,
  );

function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (value.startsWith('color(srgb')) {
    const [r = 0, g = 0, b = 0, a = 1] = numbers;
    return [r * 255, g * 255, b * 255, a];
  }
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return [r, g, b, a];
}

function luminance([r, g, b]: [number, number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(channels(foreground));
  const b = luminance(channels(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The `animation-name` of every shadow element that has one other than `none`. */
const animationNames = (page: Page, host: string): Promise<string[]> =>
  page.evaluate(
    (selector) =>
      Array.from(
        document.querySelector(selector)?.shadowRoot?.querySelectorAll('*') ?? [],
        (el) => getComputedStyle(el).animationName,
      ).filter((name) => name !== 'none'),
    host,
  );

const openAvatarStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, 'au-avatar >> nth=0');

test.describe('Given au-avatar in the accessibility tree', () => {
  test('AC-6.AV9 When the image 404s, Then the state is error, the initials show and the base is one image named by the label', async ({
    page,
  }) => {
    await page.route('**/missing.png', (route) => route.fulfill({ status: 404, body: '' }));
    await openModuleFixture(
      page,
      'au-avatar',
      '<au-avatar id="a" label="Ada Lovelace" src="/missing.png"></au-avatar>',
    );
    await expect.poll(() => imageState(page, '#a'), POLL).toBe('error');
    const initials = await inner(page, '#a', 'initials');
    expect(await initials.isVisible()).toBe(true);
    expect(await initials.textContent()).toBe('AL');

    const base = await inner(page, '#a', 'base');
    const node = await axNode(page, base);
    expect([node.ignored, node.role, node.name]).toEqual([false, 'image', 'Ada Lovelace']);
    const tree = await axSubtreeOf(page, base);
    expect(tree).not.toBeNull();
    expect(flattenAxTree(tree as NonNullable<typeof tree>).filter((n) => !n.ignored)).toHaveLength(
      1,
    );
  });

  test('AC-6.AV10 When the image loads, Then it covers the avatar, the initials are hidden and the name is unchanged', async ({
    page,
  }) => {
    await routePixel(page, '/pixel.png');
    await openModuleFixture(
      page,
      'au-avatar',
      `<au-avatar id="a" label="Ada Lovelace" src="/pixel.png"></au-avatar>
       <au-avatar id="d" decorative label="Ada Lovelace" src="/pixel.png"></au-avatar>`,
    );
    await expect.poll(() => imageState(page, '#a'), POLL).toBe('loaded');

    const image = await inner(page, '#a', 'image');
    expect(await image.isVisible()).toBe(true);
    expect(await shadowStyle(page, '#a', '[part="image"]', 'object-fit')).toBe('cover');
    const base = await box(page, '#a', 'base');
    const picture = await box(page, '#a', 'image');
    const border = parseFloat(await shadowStyle(page, '#a', '[part="base"]', 'border-top-width'));
    // The image fills the inside of the border, so the border stays visible as a ring.
    expect(picture.width).toBeCloseTo(base.width - 2 * border, 0);
    expect(picture.height).toBeCloseTo(base.height - 2 * border, 0);
    expect(await shadowStyle(page, '#a', '[part="initials"]', 'visibility')).toBe('hidden');

    const node = await axNode(page, await inner(page, '#a', 'base'));
    expect([node.ignored, node.role, node.name]).toEqual([false, 'image', 'Ada Lovelace']);
    const tree = await axSubtreeOf(page, await inner(page, '#a', 'base'));
    expect(flattenAxTree(tree as NonNullable<typeof tree>).filter((n) => !n.ignored)).toHaveLength(
      1,
    );

    await expect.poll(() => imageState(page, '#d'), POLL).toBe('loaded');
    const decorative = await axNode(page, await inner(page, '#d', 'base'));
    expect(decorative.ignored).toBe(true);
  });

  test('AC-6.AV12 When the image request never completes, Then the state stays loading and the initials are visible', async ({
    page,
  }) => {
    await page.route('**/hang.png', () => undefined);
    // A pending image request holds back the page's own load event, so the avatar is added after it.
    await openModuleFixture(page, 'au-avatar', '');
    await page.evaluate(() => {
      const avatar = document.createElement('au-avatar');
      avatar.id = 'a';
      avatar.setAttribute('label', 'Ada Lovelace');
      avatar.setAttribute('src', '/hang.png');
      avatar.setAttribute('loading', 'eager');
      document.body.append(avatar);
    });
    await expect(page.locator('#a')).toBeVisible();
    await frames(page, 5);
    expect(await imageState(page, '#a')).toBe('loading');
    const initials = await inner(page, '#a', 'initials');
    expect(await initials.isVisible()).toBe(true);
    expect(await shadowStyle(page, '#a', '[part="initials"]', 'visibility')).toBe('visible');
  });

  test('AC-6.AV19 When an avatar is far below the fold, Then no image request is made until it is scrolled into view', async ({
    page,
  }) => {
    const requests = await routePixel(page, '/lazy.png');
    await openModuleFixture(
      page,
      'au-avatar',
      `<div style="height:100000px"></div>
       <au-avatar id="a" label="Ada" src="/lazy.png"></au-avatar>`,
    );
    await frames(page, 2);
    await page.waitForTimeout(300);
    expect(await imageState(page, '#a')).toBe('loading');
    expect(requests.count()).toBe(0);

    await page.evaluate(() => document.querySelector('#a')?.scrollIntoView());
    await expect.poll(() => imageState(page, '#a'), POLL).toBe('loaded');
    expect(requests.count()).toBe(1);
  });
});

test.describe('Given au-avatar sizes and shapes', () => {
  test('AC-6.AV11 When every size is rendered, Then the hosts are 24, 32, 40, 48 and 64px square, and the custom property wins', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-avatar',
      `<au-avatar id="xs" label="Ada Lovelace" size="extraSmall"></au-avatar>
       <au-avatar id="s" label="Ada Lovelace" size="small"></au-avatar>
       <au-avatar id="m" label="Ada Lovelace"></au-avatar>
       <au-avatar id="l" label="Ada Lovelace" size="large"></au-avatar>
       <au-avatar id="xl" label="Ada Lovelace" size="extraLarge"></au-avatar>
       <au-avatar id="big" label="Ada Lovelace" size="small" style="--aurora-avatar-size:72px"></au-avatar>`,
    );
    const expected: Array<[string, number]> = [
      ['#xs', 24],
      ['#s', 32],
      ['#m', 40],
      ['#l', 48],
      ['#xl', 64],
      ['#big', 72],
    ];
    for (const [host, size] of expected) {
      const hostBox = await box(page, host);
      expect(hostBox.width, `${host} width`).toBeCloseTo(size, 0);
      expect(hostBox.height, `${host} height`).toBeCloseTo(size, 0);
      const fontSize = parseFloat(await shadowStyle(page, host, '[part="initials"]', 'font-size'));
      expect(fontSize, `${host} initials font size`).toBeCloseTo(size * 0.4, 0);
    }
  });

  test('AC-6.AV11 When the shape is square, Then the radius is --aurora-radius-md; when circle, Then 50%', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-avatar',
      `<style>:root { --aurora-radius-md: 12px; }</style>
       <au-avatar id="sq" label="Ada Lovelace" shape="square"></au-avatar>
       <au-avatar id="ci" label="Ada Lovelace"></au-avatar>`,
    );
    expect(await shadowStyle(page, '#sq', '[part="base"]', 'border-top-left-radius')).toBe('12px');
    expect(await shadowStyle(page, '#ci', '[part="base"]', 'border-top-left-radius')).toBe('50%');
  });
});

test.describe('Given au-avatar in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-6.AV13 When the Variants story is shown in the ${name} theme, Then axe is clean and every initials text reaches 4.5:1`, async ({
      page,
      request,
    }) => {
      await openAvatarStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await expect(page.locator('au-avatar')).toHaveCount(14);
      await expect
        .poll(() => page.locator('au-avatar[image-state="loaded"]').count(), POLL)
        .toBe(1);
      await expect.poll(() => page.locator('au-avatar[image-state="error"]').count(), POLL).toBe(1);
      await frames(page, 2);
      await expectNoSeriousViolations(page);

      const measured = await page.evaluate(() =>
        Array.from(document.querySelectorAll('au-avatar'), (avatar) => {
          const root = avatar.shadowRoot;
          const initials = root?.querySelector('[part="initials"]');
          return {
            background: getComputedStyle(root?.querySelector('[part="base"]') as Element)
              .backgroundColor,
            color: initials ? getComputedStyle(initials).color : null,
            visible: initials ? getComputedStyle(initials).visibility === 'visible' : false,
          };
        }),
      );
      expect(measured).toHaveLength(14);
      const withInitials = measured.filter((entry) => entry.visible);
      expect(withInitials.length).toBeGreaterThanOrEqual(10);
      for (const entry of measured) expect(channels(entry.background)[3]).toBe(1);
      for (const entry of withInitials) {
        expect(contrast(entry.color as string, entry.background)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

test.describe('Given the other au-avatar stories', () => {
  for (const name of ['Playground', 'Usage']) {
    test(`AC-6.AV13 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openAvatarStory(page, request, name);
      await expect(page.locator('au-avatar')).not.toHaveCount(0);
      await frames(page, 2);
      await expectNoSeriousViolations(page);
    });
  }
});

test.describe('Given au-avatar under user preferences', () => {
  test('AC-6.AV14 When forced colors are active, Then an initials and an icon avatar keep a CanvasText border and the initials are CanvasText', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      'au-avatar',
      `<au-avatar id="i" label="Ada Lovelace"></au-avatar>
       <au-avatar id="c" decorative></au-avatar>`,
    );
    const canvasText = await probe(page, 'color', 'CanvasText');
    const borderCanvasText = await probe(page, 'border', 'CanvasText');
    for (const host of ['#i', '#c']) {
      const width = parseFloat(await shadowStyle(page, host, '[part="base"]', 'border-top-width'));
      expect(width, `${host} border width`).toBeGreaterThanOrEqual(1);
      expect(await shadowStyle(page, host, '[part="base"]', 'border-top-color')).toBe(
        borderCanvasText,
      );
    }
    expect(await shadowStyle(page, '#i', '[part="initials"]', 'color')).toBe(canvasText);
  });

  test('AC-6.AV14 When forced colors are active and the border width is 0, Then the border is still at least 1px', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      'au-avatar',
      '<au-avatar id="i" label="Ada Lovelace" style="--aurora-avatar-border-width:0"></au-avatar>',
    );
    expect(
      parseFloat(await shadowStyle(page, '#i', '[part="base"]', 'border-top-width')),
    ).toBeGreaterThanOrEqual(1);
  });

  test('AC-6.AV15 When reduced motion is requested, Then the image transition lasts 0s and nothing animates', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await routePixel(page, '/pixel.png');
    await openModuleFixture(
      page,
      'au-avatar',
      '<au-avatar id="a" label="Ada" src="/pixel.png"></au-avatar>',
    );
    await expect.poll(() => imageState(page, '#a'), POLL).toBe('loaded');
    expect(await shadowStyle(page, '#a', '[part="image"]', 'transition-duration')).toBe('0s');
    expect(await animationNames(page, '#a')).toEqual([]);
  });

  test('AC-6.AV15 When there is no motion preference, Then the image fades in over more than 0s and at most 0.12s', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await routePixel(page, '/pixel.png');
    await openModuleFixture(
      page,
      'au-avatar',
      '<au-avatar id="a" label="Ada" src="/pixel.png"></au-avatar>',
    );
    await expect.poll(() => imageState(page, '#a'), POLL).toBe('loaded');
    const duration = parseFloat(
      await shadowStyle(page, '#a', '[part="image"]', 'transition-duration'),
    );
    expect(duration).toBeGreaterThan(0);
    expect(duration).toBeLessThanOrEqual(0.12);
    expect(await animationNames(page, '#a')).toEqual([]);
  });
});

test.describe('Given the au-avatar group recipe', () => {
  test('AC-6.AV16 When the recipe is read in LTR and RTL, Then the avatars overlap toward the inline start and the overflow is named', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="group-recipe"]');
    const recipe = '[data-section="group-recipe"] [data-recipe]';
    await expect(page.locator(recipe)).toHaveCount(1);
    await page.evaluate((selector) => {
      const source = document.querySelector(selector) as Element;
      const wrapper = document.createElement('div');
      wrapper.id = 'rtl-copy';
      wrapper.setAttribute('dir', 'rtl');
      wrapper.innerHTML = source.outerHTML;
      document.body.append(wrapper);
    }, recipe);
    await frames(page, 2);

    const edges = (selector: string) =>
      page.evaluate(
        (scope) =>
          Array.from(document.querySelectorAll(`${scope} au-avatar`), (avatar) => {
            const { left, right } = avatar.getBoundingClientRect();
            return { left, right };
          }),
        selector,
      );
    const ltr = await edges(recipe);
    expect(ltr.length).toBeGreaterThanOrEqual(3);
    for (let index = 1; index < ltr.length; index += 1) {
      const previous = ltr[index - 1] as { left: number; right: number };
      const current = ltr[index] as { left: number; right: number };
      expect(current.left, `LTR avatar ${index} is after the previous`).toBeGreaterThan(
        previous.left,
      );
      expect(current.left, `LTR avatar ${index} overlaps the previous`).toBeLessThan(
        previous.right,
      );
    }
    const rtl = await edges('#rtl-copy');
    expect(rtl).toHaveLength(ltr.length);
    for (let index = 1; index < rtl.length; index += 1) {
      const previous = rtl[index - 1] as { right: number };
      const current = rtl[index] as { right: number };
      expect(current.right, `RTL avatar ${index} is before the previous`).toBeLessThan(
        previous.right,
      );
    }

    const overflow = await page.evaluateHandle((selector) => {
      const avatars = Array.from(document.querySelectorAll(`${selector} au-avatar`));
      return avatars[avatars.length - 1]?.shadowRoot?.querySelector('[part="base"]');
    }, recipe);
    const overflowBase = overflow.asElement();
    if (!overflowBase) throw new Error('the overflow avatar has no base');
    const node = await axNode(page, overflowBase);
    expect([node.ignored, node.role, node.name]).toEqual([false, 'image', '3 more people']);
  });
});

test.describe('Given au-avatar packaging', () => {
  test('AC-6.AV17 When only the au-avatar module is imported, Then au-avatar and au-icon are defined and the icon fallback renders an SVG', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-avatar', '<au-avatar id="a" decorative></au-avatar>');
    expect(
      await page.evaluate(() => ({
        avatar: customElements.get('au-avatar') !== undefined,
        icon: customElements.get('au-icon') !== undefined,
      })),
    ).toEqual({ avatar: true, icon: true });
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document
                .querySelector('#a')
                ?.shadowRoot?.querySelector('au-icon')
                ?.shadowRoot?.querySelector('svg') instanceof SVGElement,
          ),
        POLL,
      )
      .toBe(true);
  });
});

test.describe('Given the au-avatar stories', () => {
  test('AC-6.AV18 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="image"]');
    for (const section of [
      'image',
      'initials',
      'icon',
      'sizes',
      'shape',
      'decorative',
      'fallback',
      'group-recipe',
      'rtl',
      'theming',
    ]) {
      await expect(page.locator(`[data-section="${section}"]`)).toHaveCount(1);
    }
    const disabled = await page.evaluate(() => {
      const preview = (
        window as unknown as {
          __STORYBOOK_PREVIEW__?: {
            currentRender?: { story?: { parameters?: { controls?: { disable?: boolean } } } };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      return preview?.currentRender?.story?.parameters?.controls?.disable;
    });
    expect(disabled).toBe(true);
  });
});
