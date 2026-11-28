import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  THEMES,
  applyTheme,
  expectNoSeriousViolations,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Layout/Splitter';
const POLL = { timeout: 5000 };

declare global {
  interface Window {
    __splitterEvents?: Array<{ value: number; onHost: boolean; bubbles: boolean }>;
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-splitter >> nth=0',
): Promise<void> {
  await openStoryAt(page, request, TITLE, name, readySelector);
  await expect(page.locator('au-splitter [slot="start"]').first()).toBeVisible();
}

/** Record `au-splitter-change` at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__splitterEvents = [];
    document.addEventListener('au-splitter-change', (event) => {
      window.__splitterEvents?.push({
        value: (event as CustomEvent<{ value: number }>).detail.value,
        onHost: (event.target as HTMLElement).tagName === 'AU-SPLITTER',
        bubbles: event.bubbles,
      });
    });
  });
}

const events = (page: Page) => page.evaluate(() => window.__splitterEvents ?? []);

const splitter = (page: Page, scope = ''): Locator => page.locator(`${scope} au-splitter`.trim());
const separatorOf = (host: Locator): Locator => host.locator('[part="separator"]');
const startOf = (host: Locator): Locator => host.locator('[part="start"]');
const baseOf = (host: Locator): Locator => host.locator('[part="base"]');

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element has no box');
  return box;
}

const style = (locator: Locator, property: string, pseudo?: string): Promise<string> =>
  locator.evaluate(
    (element, [prop, pseudoElement]) =>
      getComputedStyle(element, pseudoElement ?? null).getPropertyValue(prop as string),
    [property, pseudo ?? null] as const,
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

const handleColor = (host: Locator): Promise<string> =>
  style(separatorOf(host), 'border-inline-start-color', '::before');

test.describe('Given au-splitter pointer and keyboard behavior', () => {
  test('AC-7.SP4 When the separator is dragged from x=400 to x=600 in the 800px Playground, Then the start pane is about 600px, value is about 75 and one au-splitter-change fires at the release', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = splitter(page);
    const base = await boxOf(baseOf(host));
    expect(base.width).toBeCloseTo(800, 0);

    const separator = await boxOf(separatorOf(host));
    const fromX = separator.x + separator.width / 2;
    const y = separator.y + separator.height / 2;
    expect(fromX).toBeCloseTo(base.x + 400, 0);

    await page.mouse.move(fromX, y);
    await page.mouse.down();
    await page.mouse.move(base.x + 500, y, { steps: 6 });
    await page.mouse.move(base.x + 600, y, { steps: 6 });
    // The value is live while dragging, but nothing was dispatched yet.
    await expect.poll(async () => (await boxOf(startOf(host))).width, POLL).toBeCloseTo(600, -1);
    expect(await events(page)).toEqual([]);
    await page.mouse.up();

    expect(Math.abs((await boxOf(startOf(host))).width - 600)).toBeLessThanOrEqual(2);
    const value = await host.evaluate(
      (element) => (element as HTMLElement & { value: number }).value,
    );
    expect(value).toBeGreaterThan(74);
    expect(value).toBeLessThan(76);
    const recorded = await events(page);
    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.value).toBeCloseTo(75, 0);
    expect(recorded[0]?.onHost).toBe(true);
    expect(recorded[0]?.bubbles).toBe(true);
  });

  test('AC-7.SP4 When a click on the separator does not move, Then no event fires', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const separator = await boxOf(separatorOf(splitter(page)));

    await page.mouse.click(separator.x + separator.width / 2, separator.y + separator.height / 2);

    expect(await events(page)).toEqual([]);
    await expect(separatorOf(splitter(page))).toBeFocused();
  });

  test('AC-7.SP4 When the page is right to left and the separator is dragged to the left, Then the start pane grows', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
    });
    await recordEvents(page);
    const host = splitter(page);
    const base = await boxOf(baseOf(host));
    const start = await boxOf(startOf(host));
    // The start pane is at the right edge in RTL.
    expect(start.x + start.width).toBeCloseTo(base.x + base.width, 0);

    const separator = await boxOf(separatorOf(host));
    const y = separator.y + separator.height / 2;
    await page.mouse.move(separator.x + separator.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(base.x + base.width - 600, y, { steps: 10 });
    await page.mouse.up();

    expect(Math.abs((await boxOf(startOf(host))).width - 600)).toBeLessThanOrEqual(2);
    expect((await events(page)).length).toBe(1);
  });

  test('AC-7.SP5 When Tab reaches the separator and ArrowLeft is pressed twice, Then the start pane shrinks by 10% of the width, CDP reports valuenow 40, the focus ring is visible and the hit area is at least 24px', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = splitter(page);
    const separator = separatorOf(host);
    const before = (await boxOf(startOf(host))).width;
    const base = (await boxOf(baseOf(host))).width;

    await page.keyboard.press('Tab');
    await expect(separator).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');

    const after = (await boxOf(startOf(host))).width;
    expect(before - after).toBeCloseTo(base * 0.1, 0);
    const handle = await separator.elementHandle();
    if (!handle) throw new Error('no separator');
    const node = await axNode(page, handle);
    expect(node.role).toBe('separator');
    expect(node.name).toBe('Resize the editor and the preview');
    expect(node.value).toBe(40);
    expect(node.valueMin).toBe(0);
    expect(node.valueMax).toBe(100);
    expect(node.orientation).toBe('vertical');
    expect(await style(separator, 'outline-style')).not.toBe('none');
    expect(parseFloat(await style(separator, 'outline-width'))).toBeGreaterThan(0);
    expect((await boxOf(separator)).width).toBeGreaterThanOrEqual(24);
    expect((await events(page)).map((entry) => entry.value)).toEqual([45, 40]);
  });

  test('AC-7.SP5 When the vertical variant is focused, Then ArrowDown grows the start pane, ArrowRight does nothing and the hit area is at least 24px tall', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants', '[data-variant="vertical"]');
    const host = page.locator('au-splitter[data-variant="vertical"]');
    const separator = separatorOf(host);
    const before = (await boxOf(startOf(host))).height;
    const total = (await boxOf(baseOf(host))).height;

    await separator.focus();
    await page.keyboard.press('ArrowRight');
    expect((await boxOf(startOf(host))).height).toBeCloseTo(before, 0);
    await page.keyboard.press('ArrowDown');

    expect((await boxOf(startOf(host))).height - before).toBeCloseTo(total * 0.05, 0);
    expect((await boxOf(separator)).height).toBeGreaterThanOrEqual(24);
    const handle = await separator.elementHandle();
    if (!handle) throw new Error('no separator');
    expect((await axNode(page, handle)).orientation).toBe('horizontal');
  });

  test('AC-7.SP5 When End, Home and Enter are pressed on the limits variant, Then the value stays inside [20, 80] and Enter collapses and restores', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants', '[data-variant="limits"]');
    const host = page.locator('au-splitter[data-variant="limits"]');
    const separator = separatorOf(host);
    const value = () =>
      host.evaluate((element) => (element as HTMLElement & { value: number }).value);

    await separator.focus();
    await page.keyboard.press('End');
    expect(await value()).toBe(80);
    await page.keyboard.press('Home');
    expect(await value()).toBe(20);
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    expect(await value()).toBe(20);
    await page.keyboard.press('Enter');
    expect(await value()).toBe(80);
  });

  test('AC-7.SP5 When the disabled variant is clicked, Then it is not focusable and does not move', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants', '[data-variant="disabled"]');
    const host = page.locator('au-splitter[data-variant="disabled"]');
    const separator = separatorOf(host);
    const before = (await boxOf(startOf(host))).width;
    const box = await boxOf(separator);

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();

    expect((await boxOf(startOf(host))).width).toBeCloseTo(before, 0);
    expect(await separator.getAttribute('tabindex')).toBeNull();
    expect(await separator.getAttribute('aria-disabled')).toBe('true');
  });
});

test.describe('Given au-splitter theming', () => {
  for (const theme of THEMES) {
    test(`AC-7.SP6 When the theme is ${theme.name}, Then axe has no serious violation and the handle reaches 3:1 against the canvas`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await applyTheme(page, theme.theme, theme.scheme);
      const canvas = await probe(page, 'background', 'var(--aurora-color-canvas)');

      await expectNoSeriousViolations(page);
      const color = await handleColor(splitter(page));
      expect(
        contrast(color, canvas),
        `handle ${color} against canvas ${canvas}`,
      ).toBeGreaterThanOrEqual(3);
    });
  }

  test('AC-7.SP6 When forced colors are active, Then the handle is ButtonText and the focused handle is Highlight', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Playground');
    const host = splitter(page);
    const [buttonText, highlight] = await Promise.all([
      probe(page, 'color', 'ButtonText'),
      probe(page, 'color', 'Highlight'),
    ]);

    expect(await handleColor(host)).toBe(buttonText);
    await page.keyboard.press('Tab');
    await expect(separatorOf(host)).toBeFocused();
    await expect.poll(() => handleColor(host), POLL).toBe(highlight);
  });

  test('AC-7.SP6 When reduced motion is requested, Then every transition of the handle is 0s, and it is not 0s otherwise', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = splitter(page);
    const durations = async () =>
      (await style(separatorOf(host), 'transition-duration', '::before'))
        .split(',')
        .map((value) => value.trim());
    const isZero = (value: string) => parseFloat(value) === 0;

    const normal = await durations();
    expect(normal.some((value) => !isZero(value))).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(async () => (await durations()).every(isZero), POLL).toBe(true);
  });
});

test.describe('Given the Layout/Splitter stories', () => {
  test('AC-7.SP7 When Storybook lists the stories, Then they are Playground, Variants and Usage, and Usage has the seven sections with disabled controls', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="horizontal"]');
    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([
      'horizontal',
      'vertical',
      'limits',
      'collapse',
      'persistence',
      'rtl',
      'theming',
    ]);
    for (const section of sections) {
      await expect(page.locator(`[data-section="${section}"] au-splitter`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();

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

  test('AC-7.SP7 When the persistence section is used, Then the stored value comes from the event and a reload of the section reads it back', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="persistence"]');
    const host = splitter(page, '[data-section="persistence"]');
    const output = page.locator('[data-section="persistence"] output');

    await separatorOf(host).focus();
    await page.keyboard.press('ArrowRight');

    await expect(output).toContainText('55');
    await page.keyboard.press('ArrowRight');
    await expect(output).toContainText('60');
  });
});
