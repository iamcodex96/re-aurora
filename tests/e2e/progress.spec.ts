import { expect, test, type Locator, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { axSubtreeOf, flattenAxTree } from './helpers/ax';
import { announcementRecords } from './helpers/live-announcer';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  applyTheme,
  expectNoSeriousViolations,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { readColors } from './helpers/pixels';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';
import { recordAnnouncements } from '../helpers/live-announcer';

const TITLE = 'Feedback/Progress';
const POLL = { timeout: 5000 };

/** The stage of each story. The bar itself is not the ready signal: it is sized by its stage. */
const STAGES: Record<string, string> = {
  Playground: '.progress-story-stage',
  Variants: '.progress-story-grid',
  Usage: '.progress-usage',
};

const openProgressStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, STAGES[name] ?? 'main');

/** Waits until every `au-progress` in the page has rendered its native bar. */
const rendered = (page: Page): Promise<void> =>
  expect
    .poll(
      () =>
        page.evaluate(() => {
          const all = Array.from(document.querySelectorAll('au-progress'));
          return all.length > 0 && all.every((el) => el.shadowRoot?.querySelector('progress'));
        }),
      POLL,
    )
    .toBe(true);

/** The authored fallbacks, as expressions the page can resolve (spec section 5). */
const FILL = 'var(--aurora-color-primary)';
const TRACK = 'color-mix(in srgb, var(--aurora-color-text) 12%, var(--aurora-color-canvas))';

/**
 * Appends a fixed, 200px wide fixture (in the viewport at any scroll) with one bar built from
 * `attributes`, optionally inside a wrapper carrying `wrapperAttributes`, and returns the host.
 */
async function mountBar(
  page: Page,
  attributes: string,
  options: { wrapperAttributes?: string; style?: string } = {},
): Promise<Locator> {
  await page.evaluate(
    ([markup, wrapperAttributes, style]) => {
      document.querySelector('#progress-fixture')?.remove();
      const fixture = document.createElement('div');
      fixture.id = 'progress-fixture';
      fixture.style.cssText =
        'position: fixed; inset-block-start: 24px; inset-inline-start: 24px; z-index: 2147483647; ' +
        'inline-size: 200px; padding: 8px; background: var(--aurora-color-canvas, #fff);';
      fixture.innerHTML = `<div ${wrapperAttributes}><au-progress ${markup} style="${style}"></au-progress></div>`;
      document.body.append(fixture);
    },
    [attributes, options.wrapperAttributes ?? '', options.style ?? ''] as const,
  );
  const host = page.locator('#progress-fixture au-progress');
  await expect
    .poll(() => host.evaluate((el) => Boolean(el.shadowRoot?.querySelector('progress'))), POLL)
    .toBe(true);
  return host;
}

const nativeBar = (host: Locator): Locator => host.locator('progress');

/** Channels 0..255 of a computed color (`rgb()`, `rgba()` or `color(srgb ...)`). */
function channels(value: string): [number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  const [r = 0, g = 0, b = 0] = numbers;
  return value.startsWith('color(srgb') ? [r * 255, g * 255, b * 255] : [r, g, b];
}

/** `foreground` (any alpha) composited over the opaque `background`, as `rgb(r, g, b)`. */
function over(foreground: string, background: string): string {
  const alpha = Number((foreground.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? [])[3] ?? 1);
  const front = channels(foreground);
  const back = channels(background);
  return `rgb(${front.map((channel, index) => Math.round(channel * alpha + (back[index] ?? 0) * (1 - alpha))).join(', ')})`;
}

const near = (actual: string, expected: string, tolerance = 2): boolean => {
  const a = channels(actual);
  const e = channels(expected);
  return a.every((channel, index) => Math.abs(channel - (e[index] ?? 0)) <= tolerance);
};

function luminance([r, g, b]: [number, number, number]): number {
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

/** The painted colors of the native bar at fractions of its width, on its middle row. */
async function paintedAt(host: Locator, fractions: number[]): Promise<string[]> {
  const box = await nativeBar(host).boundingBox();
  if (!box) throw new Error('The native progress has no box.');
  const middle = box.height / 2;
  const { pixels } = await readColors(
    host.page(),
    box,
    fractions.map((fraction) => [Math.min(box.width * fraction, box.width - 1), middle]),
  );
  return pixels;
}

/** The painted colors of every column of the native bar's middle row. */
async function paintedRow(host: Locator): Promise<string[]> {
  const box = await nativeBar(host).boundingBox();
  if (!box) throw new Error('The native progress has no box.');
  const { rows } = await readColors(host.page(), box, [], [Math.floor(box.height / 2)]);
  return rows[0] ?? [];
}

/** Collapses a row into alternating runs of `fill` and `track` (other colors are ignored). */
function runsOf(row: string[], fill: string, track: string): Array<'fill' | 'track'> {
  const runs: Array<'fill' | 'track'> = [];
  for (const color of row) {
    const kind = near(color, fill, 24) ? 'fill' : near(color, track, 24) ? 'track' : null;
    if (kind && runs[runs.length - 1] !== kind) runs.push(kind);
  }
  return runs;
}

const nativeAx = async (host: Locator) =>
  axNode(host.page(), (await nativeBar(host).elementHandle())!);

test.describe('Given the Variants story', () => {
  test('AC-9.PG9 When the bars are read through the accessibility tree, Then each is a progressbar with its name and value, the indeterminate one has no value, the readout is not a node, and Tab skips every host', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Variants');
    await rendered(page);

    const cell = (variant: string): Locator =>
      page.locator(`[data-variant="${variant}"] au-progress`);

    const determinate = await nativeAx(cell('determinate'));
    expect(determinate).toMatchObject({
      role: 'progressbar',
      name: 'Upload',
      valueMin: 0,
      valueMax: 100,
      value: 40,
    });

    const hidden = await nativeAx(cell('hide-label'));
    expect(hidden.role).toBe('progressbar');
    expect(hidden.name).toBe(await cell('hide-label').getAttribute('label'));
    expect((hidden.name ?? '').length).toBeGreaterThan(0);

    const indeterminate = await nativeAx(cell('indeterminate'));
    expect(indeterminate.role).toBe('progressbar');
    expect(indeterminate.name).toBeTruthy();
    expect(indeterminate.value).toBeUndefined();

    // The visible readout is aria-hidden: it is not a separate node of the accessibility tree.
    const readoutHost = await cell('readout').elementHandle();
    const subtree = await axSubtreeOf(page, readoutHost!);
    const names = subtree
      ? flattenAxTree(subtree)
          .filter((node) => !node.ignored)
          .map((node) => node.name)
      : [];
    expect(names.some((name) => name.includes('40%'))).toBe(false);
    expect(await cell('readout').locator('[part="value"]').count()).toBe(1);

    // No host takes focus, with or without a tab stop in the page.
    const tabIndexes = await page.evaluate(() =>
      Array.from(document.querySelectorAll('au-progress')).map(
        (el) => (el as HTMLElement).tabIndex,
      ),
    );
    expect(tabIndexes.length).toBeGreaterThan(0);
    expect(tabIndexes.every((index) => index === -1)).toBe(true);
    for (let press = 0; press < 4; press += 1) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(() => document.activeElement?.closest('au-progress') !== null),
      ).toBe(false);
    }

    await expectNoSeriousViolations(page);
  });

  test('AC-9.PG13 When the story is shown in each of the six themes, Then axe finds no serious violation, and the fill has at least 3:1 against the track', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Variants');
    await rendered(page);

    for (const { name, theme, scheme } of THEMES) {
      await applyTheme(page, theme, scheme);
      await expectNoSeriousViolations(page);
      const fill = await probe(page, 'background', FILL);
      const track = await probe(page, 'background', TRACK);
      expect(
        contrast(fill, track),
        `${name}: fill ${fill} on track ${track}`,
      ).toBeGreaterThanOrEqual(3);
    }
    await applyTheme(page, null, null);
  });
});

test.describe('Given a bar painted in the browser', () => {
  test('AC-9.PG10 When value is 40, Then the fill is painted over 40% of the width and the track after it; When value is 80, Then the fill grows; Under dir="rtl" the fill starts at the right', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Playground');
    const fill = await probe(page, 'background', FILL);
    const track = await probe(page, 'background', TRACK);

    const host = await mountBar(page, 'label="Upload" hide-label value="40"');
    await expect
      .poll(async () => (await paintedAt(host, [0.1, 0.9])).map((c) => near(c, fill)), POLL)
      .toEqual([true, false]);
    const [atNinety] = (await paintedAt(host, [0.9])) as [string];
    expect(near(atNinety, track), `track at 90%: ${atNinety} vs ${track}`).toBe(true);

    await host.evaluate((el) => {
      (el as HTMLElement & { value: number }).value = 80;
    });
    await expect
      .poll(async () => near((await paintedAt(host, [0.7])).at(0) ?? '', fill), POLL)
      .toBe(true);

    const rtl = await mountBar(page, 'label="Upload" hide-label value="40"', {
      wrapperAttributes: 'dir="rtl"',
    });
    await expect
      .poll(async () => (await paintedAt(rtl, [0.1, 0.9])).map((c) => near(c, fill)), POLL)
      .toEqual([false, true]);
  });

  test('AC-9.PG11 When motion is allowed, Then the indeterminate bar animates and the fill transitions; When reduced, Then the bar is static stripes and the fill jumps', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Playground');
    const fill = await probe(page, 'background', FILL);
    const track = await probe(page, 'background', TRACK);
    const box = (host: Locator) => nativeBar(host).boundingBox();
    const shot = async (host: Locator) => page.screenshot({ clip: (await box(host))! });
    const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

    // The authored indeterminate rules: one declares an animation when motion is allowed.
    const authoredAnimations = (): Promise<string[]> =>
      page.evaluate(() => {
        const root = document.querySelector('au-progress')?.shadowRoot;
        const sheets = [
          ...(root?.adoptedStyleSheets ?? []),
          ...Array.from(root?.querySelectorAll('style') ?? []).flatMap((element) =>
            element.sheet ? [element.sheet] : [],
          ),
        ];
        const found: string[] = [];
        const visit = (rules: CSSRuleList): void => {
          for (const rule of Array.from(rules)) {
            if (rule instanceof CSSMediaRule) {
              if (window.matchMedia(rule.conditionText).matches) visit(rule.cssRules);
            } else if (
              rule instanceof CSSStyleRule &&
              rule.selectorText.includes('indeterminate') &&
              rule.style.getPropertyValue('animation-name')
            ) {
              found.push(rule.style.getPropertyValue('animation-name'));
            }
          }
        };
        for (const sheet of sheets) visit(sheet.cssRules);
        return found;
      });

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const bar = await mountBar(page, 'label="Loading" hide-label');
    const animations = await authoredAnimations();
    expect(animations.length).toBeGreaterThan(0);
    expect(animations.every((name) => name !== 'none')).toBe(true);
    const first = await shot(bar);
    await sleep(400);
    const second = await shot(bar);
    expect(first.equals(second), 'two screenshots 400ms apart differ').toBe(false);

    // The fill transition runs: a consumer duration of 2s keeps the edge near the start at 30ms.
    const slow = await mountBar(page, 'label="Upload" hide-label value="10"', {
      style: '--aurora-progress-transition-duration: 2s',
    });
    await expect
      .poll(async () => near((await paintedAt(slow, [0.05]))[0] ?? '', fill), POLL)
      .toBe(true);
    await slow.evaluate((el) => {
      (el as HTMLElement & { value: number }).value = 90;
    });
    await sleep(30);
    const [moving] = await paintedAt(slow, [0.85]);
    expect(near(moving ?? '', track), `transition running: ${moving}`).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const staticBar = await mountBar(page, 'label="Loading" hide-label');
    const one = await shot(staticBar);
    await sleep(400);
    const two = await shot(staticBar);
    expect(one.equals(two), 'two screenshots 400ms apart are identical').toBe(true);
    const runs = runsOf(await paintedRow(staticBar), fill, track);
    expect(runs.filter((run) => run === 'fill').length).toBeGreaterThanOrEqual(2);
    expect(runs.filter((run) => run === 'track').length).toBeGreaterThanOrEqual(2);

    // A consumer's own duration does not escape the policy: the jump is immediate.
    const jump = await mountBar(page, 'label="Upload" hide-label value="10"', {
      style: '--aurora-progress-transition-duration: 2s',
    });
    await expect
      .poll(async () => near((await paintedAt(jump, [0.05]))[0] ?? '', fill), POLL)
      .toBe(true);
    await jump.evaluate((el) => {
      (el as HTMLElement & { value: number }).value = 90;
    });
    await sleep(30);
    const [jumped] = await paintedAt(jump, [0.85]);
    expect(near(jumped ?? '', fill), `no transition: ${jumped}`).toBe(true);
  });

  test('AC-9.PG12 When forced colors are active, Then the fill is Highlight, the track Canvas with a CanvasText border, and the indeterminate bar shows Highlight stripes', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Playground');
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    const canvas = await probe(page, 'background', 'Canvas');
    // Chromium's emulated Highlight is translucent: the painted fill is it composited over the Canvas track.
    const highlight = over(await probe(page, 'background', 'Highlight'), canvas);
    const text = await probe(page, 'color', 'CanvasText');

    const host = await mountBar(page, 'label="Upload" hide-label value="40"');
    await expect
      .poll(async () => (await paintedAt(host, [0.2, 0.8])).map((c) => near(c, highlight)), POLL)
      .toEqual([true, false]);
    const [track] = (await paintedAt(host, [0.8])) as [string];
    expect(near(track, canvas), `track ${track} vs Canvas ${canvas}`).toBe(true);
    const border = await nativeBar(host).evaluate((el) => {
      const style = getComputedStyle(el);
      return { width: style.borderTopWidth, color: style.borderTopColor };
    });
    expect(border.width).toBe('1px');
    expect(near(border.color, text, 0)).toBe(true);

    const busy = await mountBar(page, 'label="Loading" hide-label');
    await expect
      .poll(
        async () =>
          runsOf(await paintedRow(busy), highlight, canvas).filter((r) => r === 'fill').length,
        POLL,
      )
      .toBeGreaterThanOrEqual(2);
  });

  test('AC-9.PG13 When the fill and block size are set as custom properties, Then the fill pixels and the bar height follow them', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Playground');
    const host = await mountBar(page, 'label="Upload" hide-label value="60"', {
      style: '--aurora-progress-fill: rgb(1, 2, 3); --aurora-progress-block-size: 2px',
    });
    await expect
      .poll(async () => near((await paintedAt(host, [0.2]))[0] ?? '', 'rgb(1, 2, 3)', 0), POLL)
      .toBe(true);
    expect((await nativeBar(host).boundingBox())?.height).toBe(2);
  });

  test('AC-9.PG14 When size is small or medium, Then the bar is 4px or 8px tall; Under dir="rtl" the readout sits before the label', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Playground');
    const small = await mountBar(page, 'label="Upload" value="40" size="small"');
    expect((await nativeBar(small).boundingBox())?.height).toBe(4);
    const medium = await mountBar(page, 'label="Upload" value="40" size="medium"');
    expect((await nativeBar(medium).boundingBox())?.height).toBe(8);

    const rtl = await mountBar(page, 'label="Upload" value="40" show-value', {
      wrapperAttributes: 'dir="rtl"',
    });
    const label = await rtl.locator('[part="label"]').boundingBox();
    const value = await rtl.locator('[part="value"]').boundingBox();
    expect(label && value).toBeTruthy();
    expect(value!.x + value!.width / 2).toBeLessThan(label!.x + label!.width / 2);
  });
});

test.describe('Given a consumer that imports only au-progress', () => {
  test('AC-9.PG15 When the page loads only the au-progress module, Then au-progress is defined, au-icon is not, and the bar is a progressbar named Upload', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-progress',
      '<au-progress label="Upload" value="40"></au-progress>',
    );

    expect(await page.evaluate(() => customElements.get('au-progress') !== undefined)).toBe(true);
    expect(await page.evaluate(() => customElements.get('au-icon') === undefined)).toBe(true);
    const host = page.locator('au-progress');
    await expect
      .poll(() => host.evaluate((el) => Boolean(el.shadowRoot?.querySelector('progress'))), POLL)
      .toBe(true);
    const ax = await nativeAx(host);
    expect(ax.role).toBe('progressbar');
    expect(ax.name).toBe('Upload');
  });
});

test.describe('Given the Storybook stories', () => {
  test('AC-9.PG16 When Storybook lists Feedback/Progress, Then it has exactly Playground, Usage and Variants, and Usage has its ten sections and disabled controls', async ({
    page,
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="determinate"]');
    for (const section of [
      'determinate',
      'indeterminate',
      'label',
      'value-text',
      'show-value',
      'sizes',
      'announcing',
      'loading-region',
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

  test('AC-9.PG17 When the scripted task of the announcing section runs to completion, Then the announcer received exactly two polite texts, nothing in the section is a live region, and the bar ended at its max', async ({
    page,
    request,
  }) => {
    await openProgressStory(page, request, 'Usage');
    await waitForStoryContent(page, '[data-section="announcing"] au-progress');
    await rendered(page);
    await page.evaluate((source) => {
      const start = new Function(`return (${source})`)() as typeof recordAnnouncements;
      window.__recorder = start(document);
    }, recordAnnouncements.toString());

    const section = page.locator('[data-section="announcing"]');
    await section.locator('[data-run]').click();
    await expect
      .poll(
        () =>
          section.locator('au-progress').evaluate((el) => {
            const bar = el as HTMLElement & { value?: number; max?: number };
            return bar.value !== undefined && bar.value === (bar.max ?? 100);
          }),
        { timeout: 15000 },
      )
      .toBe(true);
    await expect
      .poll(
        async () =>
          (await announcementRecords(page)).filter((r) => r.politeness === 'polite').length,
        {
          timeout: 15000,
        },
      )
      .toBe(2);
    await page.waitForTimeout(1500);

    const records = await announcementRecords(page);
    expect(records.filter((record) => record.politeness === 'polite')).toHaveLength(2);
    expect(records.filter((record) => record.politeness === 'assertive')).toHaveLength(0);
    const liveElements = await section.evaluate(
      (el) =>
        el.querySelectorAll('[aria-live], [role="status"], [role="alert"]').length +
        (el
          .querySelector('au-progress')
          ?.shadowRoot?.querySelectorAll('[aria-live], [role="status"], [role="alert"]').length ??
          0),
    );
    expect(liveElements).toBe(0);
  });
});
