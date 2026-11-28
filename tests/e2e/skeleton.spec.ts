import { expect, test, type Page } from '@playwright/test';
import { axSubtreeOf, flattenAxTree } from './helpers/ax';
import { announcerContent } from './helpers/live-announcer';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  applyTheme,
  expectNoSeriousViolations,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Feedback/Skeleton';
const POLL = { timeout: 5000 };

/** The stage of each story. The skeleton itself is not the ready signal: an unpainted bar has no size. */
const STAGES: Record<string, string> = {
  Playground: '.skeleton-story-stage',
  Variants: '.skeleton-story-grid',
  Usage: '.skeleton-usage',
};

const openSkeletonStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, STAGES[name] ?? 'main');

/** Waits until every `au-skeleton` in the page has rendered its base. */
const rendered = (page: Page): Promise<void> =>
  expect
    .poll(
      () =>
        page.evaluate(() => {
          const all = Array.from(document.querySelectorAll('au-skeleton'));
          return all.length > 0 && all.every((el) => el.shadowRoot?.querySelector('[part="base"]'));
        }),
      POLL,
    )
    .toBe(true);

interface BarReading {
  host: string;
  shape: string;
  animation: string;
  animationName: string;
  backgroundImage: string;
  backgroundColor: string;
  borderTopWidth: string;
  borderTopColor: string;
  width: number;
  height: number;
}

/**
 * Every painted bar of every skeleton in the page: each line of a text skeleton, and the base of a
 * circle or a rect. The bars are real elements, so `getComputedStyle` reads them (no pseudo-elements).
 */
const readBars = (page: Page): Promise<BarReading[]> =>
  page.evaluate(() => {
    const out: BarReading[] = [];
    for (const host of Array.from(document.querySelectorAll('au-skeleton'))) {
      const base = host.shadowRoot?.querySelector<HTMLElement>('[part="base"]');
      if (!base) continue;
      const shape = host.getAttribute('shape') ?? 'text';
      const bars =
        shape === 'text'
          ? Array.from(base.querySelectorAll<HTMLElement>('[part~="line"]'))
          : [base];
      for (const bar of bars) {
        const style = getComputedStyle(bar);
        const box = bar.getBoundingClientRect();
        out.push({
          host: host.closest('[data-variant]')?.getAttribute('data-variant') ?? '',
          shape,
          animation: host.getAttribute('animation') ?? '',
          animationName: style.animationName,
          backgroundImage: style.backgroundImage,
          backgroundColor: style.backgroundColor,
          borderTopWidth: style.borderTopWidth,
          borderTopColor: style.borderTopColor,
          width: box.width,
          height: box.height,
        });
      }
    }
    return out;
  });

/** Channels 0..255 and alpha of a computed color (`rgb()`, `rgba()` or `color(srgb ...)`). */
function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return value.startsWith('color(srgb') ? [r * 255, g * 255, b * 255, a] : [r, g, b, a];
}

function luminance([r, g, b]: [number, number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(
  foreground: [number, number, number, number],
  background: [number, number, number, number],
): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const BASE_COLOR = 'color-mix(in srgb, var(--aurora-color-text) 10%, var(--aurora-color-canvas))';

test.describe('Given the Variants story and the motion preferences', () => {
  test('AC-9.SK7 When motion is allowed, Then shimmer bars animate and none bars do not; When reduced, Then every bar is static with no highlight', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openSkeletonStory(page, request, 'Variants');
    await rendered(page);

    const allowed = await readBars(page);
    expect(allowed.length).toBeGreaterThanOrEqual(8);
    for (const bar of allowed) {
      const label = `${bar.host} ${bar.shape} ${bar.animation}`;
      if (bar.animation === 'none') expect(bar.animationName, label).toBe('none');
      else expect(bar.animationName, label).not.toBe('none');
    }
    expect(allowed.some((bar) => bar.animation === 'shimmer')).toBe(true);
    expect(allowed.some((bar) => bar.animation === 'none')).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(async () => (await readBars(page)).every((bar) => bar.animationName === 'none'), POLL)
      .toBe(true);
    for (const bar of await readBars(page)) {
      expect(bar.animationName, `${bar.host} ${bar.shape}`).toBe('none');
      expect(bar.backgroundImage, `${bar.host} ${bar.shape}`).toBe('none');
    }
  });

  test('AC-9.SK8 When forced colors are active, Then every bar has a GrayText border, no animation and a non-empty box', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'no-preference' });
    await openSkeletonStory(page, request, 'Variants');
    await rendered(page);

    const grayText = await probe(page, 'border', 'GrayText');
    const bars = await readBars(page);
    expect(bars.length).toBeGreaterThanOrEqual(8);
    for (const bar of bars) {
      const label = `${bar.host} ${bar.shape} ${bar.animation}`;
      expect(Number.parseFloat(bar.borderTopWidth), label).toBeGreaterThanOrEqual(1);
      expect(bar.borderTopColor, label).toBe(grayText);
      expect(bar.animationName, label).toBe('none');
      expect(bar.width, label).toBeGreaterThan(0);
      expect(bar.height, label).toBeGreaterThan(0);
    }
  });
});

test.describe('Given the Variants story in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-9.SK10 When the ${name} theme is applied, Then each bar is opaque, equals the soft mix, is distinct from the canvas and axe finds nothing serious`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await openSkeletonStory(page, request, 'Variants');
      await rendered(page);
      await applyTheme(page, theme, scheme);
      await page.evaluate(() => {
        document.body.style.background = 'var(--aurora-color-canvas)';
      });

      const expected = await probe(page, 'background', BASE_COLOR);
      const canvas = await probe(page, 'background', 'var(--aurora-color-canvas)');
      await expect
        .poll(
          async () => (await readBars(page)).every((bar) => bar.backgroundColor === expected),
          POLL,
        )
        .toBe(true);
      for (const bar of await readBars(page)) {
        const label = `${bar.host} ${bar.shape}`;
        expect(channels(bar.backgroundColor)[3], label).toBe(1);
        expect(bar.backgroundColor, label).toBe(expected);
        expect(contrast(channels(bar.backgroundColor), channels(canvas)), label).toBeGreaterThan(
          1.15,
        );
      }
      await expectNoSeriousViolations(page);
    });
  }

  test('AC-9.SK10 When --aurora-skeleton-background is set on a static host, Then its bars use it', async ({
    page,
    request,
  }) => {
    await openSkeletonStory(page, request, 'Variants');
    await rendered(page);
    await page.evaluate(() => {
      const host = document.querySelector<HTMLElement>('[data-variant="text-3-none"] au-skeleton');
      if (!host) throw new Error('static text variant not found');
      host.style.setProperty('--aurora-skeleton-background', 'rgb(1, 2, 3)');
    });
    const bars = (await readBars(page)).filter((bar) => bar.host === 'text-3-none');
    expect(bars).toHaveLength(3);
    for (const bar of bars) expect(bar.backgroundColor).toBe('rgb(1, 2, 3)');
  });
});

interface Box {
  left: number;
  right: number;
  width: number;
  height: number;
  radius: string;
}

const boxOf = (page: Page, selector: string, part: string): Promise<Box[]> =>
  page.evaluate(
    ([hostSelector, partName]) =>
      Array.from(
        document
          .querySelector(hostSelector as string)
          ?.shadowRoot?.querySelectorAll<HTMLElement>(`[part~="${partName as string}"]`) ?? [],
      ).map((element) => {
        const { left, right, width, height } = element.getBoundingClientRect();
        return {
          left,
          right,
          width,
          height,
          radius: getComputedStyle(element).borderTopLeftRadius,
        };
      }),
    [selector, part] as const,
  );

const hostBox = (page: Page, selector: string): Promise<{ width: number; height: number }> =>
  page.evaluate((hostSelector) => {
    const { width, height } =
      document.querySelector(hostSelector)?.getBoundingClientRect() ?? new DOMRect();
    return { width, height };
  }, selector);

const near = (actual: number, expected: number): void => {
  expect(Math.abs(actual - expected), `${actual} vs ${expected}`).toBeLessThanOrEqual(0.75);
};

test.describe('Given skeleton sizing', () => {
  test('AC-9.SK11 When a 4-line text skeleton is 400px wide, Then lines 1 to 3 are 400px and line 4 is 240px, and in RTL the lines share an inline end', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-skeleton',
      `<div style="inline-size: 400px"><au-skeleton id="ltr" lines="4"></au-skeleton></div>
       <div dir="rtl" style="inline-size: 400px"><au-skeleton id="rtl" lines="4"></au-skeleton></div>`,
    );
    await expect.poll(async () => (await boxOf(page, '#ltr', 'line')).length, POLL).toBe(4);

    const ltr = await boxOf(page, '#ltr', 'line');
    ltr.slice(0, 3).forEach((line) => near(line.width, 400));
    near(ltr[3]?.width ?? 0, 240);
    near(ltr[3]?.left ?? -1, ltr[0]?.left ?? -2);

    const rtl = await boxOf(page, '#rtl', 'line');
    expect(rtl).toHaveLength(4);
    near(rtl[3]?.width ?? 0, 240);
    near(rtl[3]?.right ?? -1, rtl[0]?.right ?? -2);
  });

  test('AC-9.SK11 When the shape is circle, Then the base is 40px square and round, the host is 40px wide, and --aurora-skeleton-size resizes it; a rect is 96px tall', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-skeleton',
      `<au-skeleton id="circle" shape="circle"></au-skeleton>
       <au-skeleton id="big" shape="circle" style="--aurora-skeleton-size: 64px"></au-skeleton>
       <au-skeleton id="rect" shape="rect"></au-skeleton>`,
    );
    await expect.poll(async () => (await boxOf(page, '#circle', 'base')).length, POLL).toBe(1);

    const [circle] = await boxOf(page, '#circle', 'base');
    near(circle?.width ?? 0, 40);
    near(circle?.height ?? 0, 40);
    expect(circle?.radius).toBe('50%');
    near((await hostBox(page, '#circle')).width, 40);

    const [big] = await boxOf(page, '#big', 'base');
    near(big?.width ?? 0, 64);
    near(big?.height ?? 0, 64);

    const [rect] = await boxOf(page, '#rect', 'base');
    near(rect?.height ?? 0, 96);
  });
});

test.describe('Given the pre-upgrade window and the module graph', () => {
  test('AC-9.SK12 When only styles.css is loaded, Then the undefined element paints a full-width opaque bar, and importing the module upgrades it', async ({
    page,
  }) => {
    await page.route('**/skeleton-fixture.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><head><link rel="stylesheet" href="/dist/styles.css"></head>
<body style="margin: 0"><div id="wrap" style="inline-size: 320px"><au-skeleton id="sk" lines="3"></au-skeleton></div></body></html>`,
      }),
    );
    await page.goto('/skeleton-fixture.html');

    expect(await page.evaluate(() => customElements.get('au-skeleton'))).toBeUndefined();
    const canvas = await probe(page, 'background', 'var(--aurora-color-canvas)');
    const before = await page.evaluate(() => {
      const host = document.querySelector('#sk') as HTMLElement;
      const { width, height } = host.getBoundingClientRect();
      return { width, height, background: getComputedStyle(host).backgroundColor };
    });
    expect(before.height).toBeGreaterThan(0);
    near(before.width, 320);
    expect(channels(before.background)[3]).toBe(1);
    expect(before.background).not.toBe(canvas);

    await page.evaluate((url) => import(url), '/dist/components/au-skeleton.js');
    await page.evaluate(() => customElements.whenDefined('au-skeleton'));
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const host = document.querySelector('#sk') as HTMLElement;
            return [
              host.getAttribute('aria-hidden'),
              host.shadowRoot?.querySelectorAll('[part~="line"]').length ?? 0,
            ];
          }),
        POLL,
      )
      .toEqual(['true', 3]);
  });

  test('AC-9.SK13 When a page imports only the au-skeleton module, Then au-skeleton is defined and au-icon is not', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-skeleton', '<au-skeleton lines="2"></au-skeleton>');
    expect(
      await page.evaluate(() => [
        customElements.get('au-skeleton') !== undefined,
        customElements.get('au-icon'),
      ]),
    ).toEqual([true, undefined]);
  });
});

test.describe('Given the Storybook stories', () => {
  test('AC-9.SK14 When Storybook lists Feedback/Skeleton, Then it has exactly Playground, Usage and Variants, and Usage has its nine sections and disabled controls', async ({
    page,
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="shapes"]');
    for (const section of [
      'shapes',
      'lines',
      'animation',
      'sizing',
      'card-placeholder',
      'loading-region',
      'reduced-motion',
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

test.describe('Given the Usage story loading region', () => {
  test('AC-9.SK9 When the region is busy, Then no skeleton node is in the accessibility tree, the region is busy and Tab skips it; When Load is pressed, Then aria-busy is false, the skeletons are gone and the loaded text is announced', async ({
    page,
    request,
  }) => {
    await openSkeletonStory(page, request, 'Usage');
    await waitForStoryContent(page, '[data-section="loading-region"] [data-region]');
    await rendered(page);

    const region = page.locator('[data-section="loading-region"] [data-region]');
    await expect(region).toHaveAttribute('aria-busy', 'true');
    expect(await region.evaluate((el) => el.tagName)).toBe('SECTION');
    expect(await region.locator('au-skeleton').count()).toBeGreaterThan(0);

    // The region is busy and no skeleton contributes a node (ignored nodes are not in the tree a user meets).
    const regionNode = await axSubtreeOf(page, (await region.elementHandle())!);
    expect(regionNode?.ignored).toBe(false);
    // CDP reports the busy property as 1, not true.
    expect(Boolean(regionNode?.properties['busy'])).toBe(true);
    for (const handle of await region.locator('au-skeleton').elementHandles()) {
      const subtree = await axSubtreeOf(page, handle);
      const exposed = subtree ? flattenAxTree(subtree).filter((node) => !node.ignored) : [];
      expect(exposed.map((node) => node.role)).toEqual([]);
    }
    const roles = flattenAxTree(regionNode!)
      .filter((node) => !node.ignored)
      .map((node) => node.role);
    expect(roles).not.toContain('status');

    // No tab stop inside the region.
    await page.locator('[data-section="loading-region"] [data-focus="before"]').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-focus'))).toBe(
      'after',
    );

    await page.locator('[data-section="loading-region"] [data-load]').click();
    await expect(region).toHaveAttribute('aria-busy', 'false');
    expect(await region.locator('au-skeleton').count()).toBe(0);
    await expect.poll(() => announcerContent(page), POLL).toContain('Latest runs loaded');
  });
});
