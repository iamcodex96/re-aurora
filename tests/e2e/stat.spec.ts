import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { axSubtreeOf, flattenAxTree, type AxTreeNode } from './helpers/ax';
import { applyTheme as applyAppearance } from './helpers/button';
import { APPEARANCES, contrastFailures, paintThemedCanvas } from './helpers/contrast';
import { announcerContent } from './helpers/live-announcer';
import { openModuleFixture } from './helpers/module-fixture';
import {
  analyze,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
  shadowStyle,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/Stat';
const POLL = { timeout: 5000 };

const openStatStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, 'au-stat >> nth=0');

const rect = (page: Page, host: string, part: string) =>
  page.evaluate(
    ([hostSelector, partName]) => {
      const target = document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(`[part~="${partName as string}"]`);
      if (!target) throw new Error(`not found: ${hostSelector} ${partName as string}`);
      const { left, right, width, height } = target.getBoundingClientRect();
      return { left, right, width, height, center: left + width / 2 };
    },
    [host, part] as const,
  );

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

function contrast(foreground: string, background: [number, number, number, number]): number {
  const a = luminance(channels(foreground));
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** `surface` composited over `canvas`, as an opaque color. */
function composite(
  surface: string,
  canvas: [number, number, number, number],
): [number, number, number, number] {
  const [r, g, b, a] = channels(surface);
  return [r * a + canvas[0] * (1 - a), g * a + canvas[1] * (1 - a), b * a + canvas[2] * (1 - a), 1];
}

/** The text of the non-ignored static text nodes under a node, in order. */
const visibleText = (node: AxTreeNode): string =>
  flattenAxTree(node)
    .filter((candidate) => !candidate.ignored && candidate.role === 'StaticText')
    .map((candidate) => candidate.name)
    .join('');

const normalized = (value: string): string => value.replace(/\s+/g, ' ').trim();

test.describe('Given au-stat in the accessibility tree', () => {
  test('AC-9.ST12 When the Variants story is read, Then each stat is a DescriptionList of a term and definitions, with the direction word before the delta', async ({
    page,
    request,
  }) => {
    await openStatStory(page, request, 'Variants');
    await expect(page.locator('au-stat')).not.toHaveCount(0);
    await frames(page, 2);

    const baseOf = async (selector: string): Promise<AxTreeNode> => {
      const handle = await page.evaluateHandle(
        (hostSelector) =>
          document.querySelector(hostSelector)?.shadowRoot?.querySelector('[part="base"]'),
        selector,
      );
      const element = handle.asElement();
      if (!element) throw new Error(`no base for ${selector}`);
      const tree = await axSubtreeOf(page, element);
      if (!tree) throw new Error(`no AX node for ${selector}`);
      return tree;
    };

    const danger = await baseOf('[data-variant="danger"] au-stat');
    expect(danger.ignored).toBe(false);
    expect(danger.role).toBe('DescriptionList');
    const visible = flattenAxTree(danger).filter((node) => !node.ignored);
    const term = visible.find((node) => node.role === 'term');
    expect(term?.name).toBe('Median frame');
    const definitions = visible.filter((node) => node.role === 'definition');
    const texts = (node: AxTreeNode): string[] =>
      flattenAxTree(node)
        .filter((candidate) => !candidate.ignored && candidate.role === 'StaticText')
        .map((candidate) => normalized(candidate.name))
        .filter((name) => name !== '');
    // Chromium drops a whitespace-only text node, so the word and the delta are two text nodes, word first.
    expect(definitions.map(texts)).toEqual([
      ['16.7', 'ms'],
      ['Up', '+0.4 ms'],
    ]);
    // The trend icon has no node in the accessibility tree.
    expect(visible.filter((node) => /^(img|image|graphics)/i.test(node.role))).toEqual([]);

    const empty = await baseOf('[data-variant="empty"] au-stat');
    const emptyText = normalized(visibleText(empty));
    expect(emptyText).toContain('No data');
    expect(emptyText).not.toContain('—');

    const results = await analyze(
      new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']),
    );
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
    expect(
      results.violations.filter((violation) =>
        ['definition-list', 'dlitem', 'aria-hidden-focus'].includes(violation.id),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-stat in every appearance', () => {
  for (const appearance of APPEARANCES) {
    test.describe(`in ${appearance.name}`, () => {
      test.use({ colorScheme: appearance.emulated });

      test(`AC-9.ST13 When the Variants story is shown in ${appearance.name}, Then axe color-contrast is clean and every text reaches 4.5:1 on the canvas and on the surface`, async ({
        page,
        request,
      }) => {
        await openStatStory(page, request, 'Variants');
        await applyAppearance(page, appearance);
        await paintThemedCanvas(page);
        await frames(page, 2);
        await expect.poll(() => contrastFailures(page)).toEqual([]);

        const measured = await page.evaluate(() => {
          const probeColor = (expression: string): string => {
            const element = document.createElement('div');
            element.style.cssText = `background: ${expression}`;
            document.body.append(element);
            const color = getComputedStyle(element).backgroundColor;
            element.remove();
            return color;
          };
          const colorOf = (selector: string, part: string): string => {
            const target = document
              .querySelector(selector)
              ?.shadowRoot?.querySelector(`[part="${part}"]`);
            if (!target) throw new Error(`not found: ${selector} ${part}`);
            return getComputedStyle(target).color;
          };
          return {
            canvas: probeColor('var(--aurora-color-canvas)'),
            surface: probeColor('var(--aurora-color-surface)'),
            texts: {
              label: colorOf('[data-variant="value-unit"] au-stat', 'label'),
              number: colorOf('[data-variant="value-unit"] au-stat', 'number'),
              unit: colorOf('[data-variant="value-unit"] au-stat', 'unit'),
              neutral: colorOf('[data-variant="neutral"] au-stat', 'delta-text'),
              success: colorOf('[data-variant="success"] au-stat', 'delta-text'),
              danger: colorOf('[data-variant="danger"] au-stat', 'delta-text'),
            },
          };
        });
        const canvas = composite(measured.canvas, [255, 255, 255, 1]);
        const surface = composite(measured.surface, canvas);
        for (const [name, color] of Object.entries(measured.texts)) {
          expect(contrast(color, canvas), `${name} on the canvas`).toBeGreaterThanOrEqual(4.5);
          expect(contrast(color, surface), `${name} on the surface`).toBeGreaterThanOrEqual(4.5);
        }
      });
    });
  }
});

test.describe('Given au-stat numerals', () => {
  test('AC-9.ST14 When a stat is shown, Then the number and the delta use tabular numerals and a same-length change keeps the width', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-stat',
      '<au-stat id="s" label="Frame time" value="11.1" unit="ms" delta="+1.1" trend="up"></au-stat>',
    );
    for (const part of ['number', 'delta-text']) {
      expect(await shadowStyle(page, '#s', `[part="${part}"]`, 'font-variant-numeric')).toBe(
        'tabular-nums',
      );
    }
    const before = (await rect(page, '#s', 'number')).width;
    await page.evaluate(() => {
      (document.querySelector('#s') as HTMLElement & { value: string }).value = '88.8';
    });
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.querySelector('#s')?.shadowRoot?.querySelector('[part="number"]')
                ?.textContent,
          ),
        POLL,
      )
      .toBe('88.8');
    const after = (await rect(page, '#s', 'number')).width;
    expect(Math.abs(after - before)).toBeLessThanOrEqual(0.5);
  });
});

test.describe('Given au-stat announcements in a browser', () => {
  test('AC-9.ST15 When a live stat loads and then changes, Then nothing is announced on load, the change is announced, and a stat with live off is never announced', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-stat',
      `<au-stat id="on" live="polite" label="Frame time" value="16.7" unit="ms"></au-stat>
       <au-stat id="off" label="Other" value="1"></au-stat>`,
    );
    await page.waitForTimeout(1000);
    expect(
      await page.evaluate(() => document.querySelector('[data-aurora-live-announcer]')),
    ).toBeNull();

    await page.evaluate(() => {
      (document.querySelector('#on') as HTMLElement & { value: string }).value = '18.2';
    });
    await expect.poll(() => announcerContent(page), POLL).toBe('Frame time, 18.2 ms');

    await page.evaluate(() => {
      (document.querySelector('#off') as HTMLElement & { value: string }).value = '2';
    });
    await page.waitForTimeout(1200);
    expect(await announcerContent(page)).not.toContain('Other');
  });
});

test.describe('Given au-stat under user preferences', () => {
  test('AC-9.ST16 When forced colors are active, Then the delta text, the label and the trend icon are CanvasText', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      'au-stat',
      `<au-stat id="ok" label="Throughput" value="1" delta="+8 %" trend="up" intent="success"></au-stat>
       <au-stat id="bad" label="Frame time" value="2" delta="+3 %" trend="up" intent="danger"></au-stat>`,
    );
    const canvasText = await probe(page, 'color', 'CanvasText');
    for (const host of ['#ok', '#bad']) {
      expect(await shadowStyle(page, host, '[part="delta-text"]', 'color'), `${host} delta`).toBe(
        canvasText,
      );
      expect(await shadowStyle(page, host, '[part="label"]', 'color'), `${host} label`).toBe(
        canvasText,
      );
      await expect
        .poll(
          () =>
            page.evaluate(
              (selector) =>
                document
                  .querySelector(selector)
                  ?.shadowRoot?.querySelector('[part="trend-icon"]')
                  ?.shadowRoot?.querySelector('svg') instanceof SVGElement,
              host,
            ),
          POLL,
        )
        .toBe(true);
      const icon = await page.evaluate((selector) => {
        const svg = document
          .querySelector(selector)
          ?.shadowRoot?.querySelector('[part="trend-icon"]')
          ?.shadowRoot?.querySelector('svg') as SVGElement;
        const { width, height } = svg.getBoundingClientRect();
        return { width, height, stroke: getComputedStyle(svg).stroke };
      }, host);
      expect(icon.width).toBeGreaterThan(0);
      expect(icon.height).toBeGreaterThan(0);
      expect(icon.stroke, `${host} icon stroke`).toBe(canvasText);
    }
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`AC-9.ST17 When reduced motion is ${reducedMotion}, Then no shadow element has a transition or an animation`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openModuleFixture(
        page,
        'au-stat',
        '<au-stat id="s" label="Frame time" value="16.7" unit="ms" delta="+3 %" trend="up" intent="danger"><span slot="description">vs previous</span></au-stat>',
      );
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                document.querySelector('#s')?.shadowRoot?.querySelector('[part="description"]') !==
                null,
            ),
          POLL,
        )
        .toBe(true);
      const computed = await page.evaluate(() =>
        Array.from(
          document.querySelector('#s')?.shadowRoot?.querySelectorAll('*') ?? [],
          (element) => ({
            part: element.getAttribute('part') ?? element.localName,
            duration: getComputedStyle(element).transitionDuration,
            animation: getComputedStyle(element).animationName,
          }),
        ),
      );
      expect(computed.length).toBeGreaterThan(5);
      for (const entry of computed) {
        expect(entry.duration, `${entry.part} transition-duration`).toBe('0s');
        expect(entry.animation, `${entry.part} animation-name`).toBe('none');
      }
    });
  }

  test('AC-9.ST18 When the page is right to left, Then the trend icon and the start content are at the inline start, and the icon is not mirrored', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-stat',
      `<div dir="rtl">
         <au-stat id="s" label="Frame time" value="16.7" unit="ms" delta="+3 %" trend="up">
           <span id="start" slot="start">*</span>
         </au-stat>
       </div>`,
    );
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document
                .querySelector('#s')
                ?.shadowRoot?.querySelector('[part="trend-icon"]')
                ?.shadowRoot?.querySelector('svg') instanceof SVGElement,
          ),
        POLL,
      )
      .toBe(true);
    const measured = await page.evaluate(() => {
      const root = document.querySelector('#s')?.shadowRoot as ShadowRoot;
      const centre = (target: Element | Range): number => {
        const { left, width } = target.getBoundingClientRect();
        return left + width / 2;
      };
      const label = root.querySelector('[part="label"]') as Element;
      const labelText = Array.from(label.childNodes).find((node) => node.nodeType === 3) as Text;
      const range = document.createRange();
      range.selectNodeContents(labelText);
      const icon = root.querySelector('[part="trend-icon"]') as Element;
      return {
        icon: centre(icon),
        deltaText: centre(root.querySelector('[part="delta-text"]') as Element),
        start: centre(document.querySelector('#start') as Element),
        labelText: centre(range),
        transform: getComputedStyle(icon.shadowRoot?.querySelector('svg') as Element).transform,
      };
    });
    expect(measured.icon).toBeGreaterThan(measured.deltaText);
    expect(measured.start).toBeGreaterThan(measured.labelText);
    expect(measured.transform).toBe('none');
  });
});

test.describe('Given au-stat packaging', () => {
  test('AC-9.ST19 When only the au-stat module is imported, Then au-stat and au-icon are defined, the core trend icon renders without autoload, and au-card is not defined', async ({
    page,
  }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning') warnings.push(message.text());
    });
    await openModuleFixture(
      page,
      'au-stat',
      '<au-stat id="s" label="Frame time" value="16.7" delta="+3 %" trend="up"></au-stat>',
    );
    expect(
      await page.evaluate(() => ({
        stat: customElements.get('au-stat') !== undefined,
        icon: customElements.get('au-icon') !== undefined,
        card: customElements.get('au-card'),
      })),
    ).toEqual({ stat: true, icon: true, card: undefined });
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document
                .querySelector('#s')
                ?.shadowRoot?.querySelector('au-icon')
                ?.shadowRoot?.querySelector('svg') instanceof SVGElement,
          ),
        POLL,
      )
      .toBe(true);
    expect(warnings.filter((message) => message.includes('au-icon:unregistered'))).toEqual([]);
  });
});

test.describe('Given au-stat and the keyboard', () => {
  test('AC-9.ST21 When Tab is pressed from the button before a list of stats, Then focus lands on the button after, and nothing in a stat is focusable', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-stat',
      `<button id="before">Before</button>
       <ul role="list">
         <li><au-stat id="a" live="polite" label="Frame time" value="16.7" unit="ms"><span slot="description">vs previous</span></au-stat></li>
         <li><au-stat id="b" label="Throughput" value="1,204" delta="+8 %" trend="up" intent="success"></au-stat></li>
       </ul>
       <button id="after">After</button>`,
    );
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.querySelector('#a')?.shadowRoot?.querySelector('[part="description"]') !==
              null,
          ),
        POLL,
      )
      .toBe(true);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');

    const state = await page.evaluate(() => ({
      tabindex: Array.from(document.querySelectorAll('au-stat')).flatMap((stat) =>
        Array.from(
          stat.shadowRoot?.querySelectorAll('[tabindex]') ?? [],
          (element) => element.localName,
        ),
      ),
      focusWithin: Array.from(document.querySelectorAll('au-stat')).filter((stat) =>
        stat.matches(':focus-within'),
      ).length,
    }));
    expect(state).toEqual({ tabindex: [], focusWithin: 0 });
  });
});

test.describe('Given the au-stat stories', () => {
  test('AC-9.ST20 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="basic"]');
    for (const section of [
      'basic',
      'unit',
      'trend',
      'intent',
      'empty',
      'sizes',
      'description',
      'in-card',
      'row',
      'live',
      'localization',
      'rtl',
      'theming',
    ]) {
      await expect(page.locator(`[data-section="${section}"]`)).toHaveCount(1);
    }
    await expect(
      page.locator('[data-section="row"] ul[role="list"] > li > au-stat'),
    ).not.toHaveCount(0);
    expect(await page.locator('dl > au-stat, dd > au-stat, dt > au-stat').count()).toBe(0);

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

  for (const name of ['Playground', 'Usage']) {
    test(`AC-9.ST12 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openStatStory(page, request, name);
      await frames(page, 2);
      await expectNoSeriousViolations(page);
    });
  }
});
