import { expect, test, type ElementHandle, type Page } from '@playwright/test';
import { axSubtreeOf, flattenAxTree, type AxTreeNode } from './helpers/ax';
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

const TITLE = 'Layout/Divider';

/** A part element in a divider's shadow root, by the divider's selector. */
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
  top: number;
  bottom: number;
  width: number;
  height: number;
}

/** Bounding box of an element of the page, or of a part in a divider's shadow root. */
const box = (page: Page, host: string, part?: string): Promise<Box> =>
  page.evaluate(
    ([hostSelector, partName]) => {
      const element = document.querySelector(hostSelector as string);
      const target = partName
        ? element?.shadowRoot?.querySelector(`[part~="${partName as string}"]`)
        : element;
      if (!target) throw new Error(`not found: ${hostSelector} ${partName ?? ''}`);
      const { left, right, top, bottom, width, height } = target.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    },
    [host, part ?? null] as const,
  );

const cssPixels = (value: string): number => parseFloat(value);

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

const openDividerStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, 'au-divider >> nth=0');

test.describe('Given au-divider in the accessibility tree', () => {
  test('AC-6.DV8 When six dividers are read through CDP, Then each base has the role, orientation and name the contract gives', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `
      <au-divider id="plain"></au-divider>
      <au-divider id="vertical" orientation="vertical"></au-divider>
      <au-divider id="label">Or</au-divider>
      <au-divider id="vlabel" orientation="vertical">And</au-divider>
      <au-divider id="deco" decorative></au-divider>
      <au-divider id="deco-label" decorative>Or</au-divider>`,
    );
    const base = async (id: string): Promise<AxTreeNode> => {
      const tree = await axSubtreeOf(page, await inner(page, `#${id}`, 'base'));
      expect(tree, `${id} must have a node in the accessibility tree`).not.toBeNull();
      return tree as AxTreeNode;
    };

    const plain = await base('plain');
    expect([plain.ignored, plain.role, plain.properties.orientation]).toEqual([
      false,
      'separator',
      'horizontal',
    ]);
    const vertical = await base('vertical');
    expect([vertical.ignored, vertical.role, vertical.properties.orientation]).toEqual([
      false,
      'separator',
      'vertical',
    ]);
    const label = await base('label');
    expect([label.ignored, label.role, label.name, label.properties.orientation]).toEqual([
      false,
      'separator',
      'Or',
      'horizontal',
    ]);
    const vlabel = await base('vlabel');
    expect([vlabel.ignored, vlabel.role, vlabel.name, vlabel.properties.orientation]).toEqual([
      false,
      'separator',
      'And',
      'vertical',
    ]);

    const deco = await base('deco');
    expect(deco.role === 'separator' && !deco.ignored).toBe(false);
    expect(
      flattenAxTree(deco).filter((node) => !node.ignored && node.role === 'separator'),
    ).toEqual([]);
    expect(
      flattenAxTree(deco).filter((node) => !node.ignored && node.role === 'StaticText'),
    ).toEqual([]);

    const decoLabel = flattenAxTree(await base('deco-label')).filter((node) => !node.ignored);
    expect(decoLabel.filter((node) => node.role === 'separator')).toEqual([]);
    expect(decoLabel.filter((node) => node.role === 'StaticText').map((node) => node.name)).toEqual(
      ['Or'],
    );
  });
});

test.describe('Given au-divider layout', () => {
  test('AC-6.DV9 When a vertical divider sits in a 48px flex row, Then it stretches and draws a 1px solid inline-start border', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<div style="display:flex;align-items:center;height:48px;gap:8px">
         <span>a</span><au-divider id="v" orientation="vertical"></au-divider><span>b</span>
       </div>`,
    );
    expect((await box(page, '#v')).height).toBeCloseTo(48, 0);
    const line = '[part~="line-start"]';
    expect(await shadowStyle(page, '#v', line, 'border-inline-start-width')).toBe('1px');
    expect(await shadowStyle(page, '#v', line, 'border-inline-start-style')).toBe('solid');
  });

  test('AC-6.DV9 When a vertical divider sits in a paragraph, Then it is at least 1em tall', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<p id="p" style="font-size:20px;line-height:1.5">before <au-divider id="v" orientation="vertical"></au-divider> after</p>`,
    );
    const height = (await box(page, '#v')).height;
    const em = cssPixels(
      await page.evaluate(() => getComputedStyle(document.querySelector('#v') as Element).fontSize),
    );
    expect(em).toBe(20);
    expect(height).toBeGreaterThanOrEqual(em);
  });

  test('AC-6.DV9 When a horizontal divider sits in a 400px container, Then it is 400px wide with a 1px block-start border', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<div style="width:400px"><au-divider id="h"></au-divider></div>`,
    );
    expect((await box(page, '#h')).width).toBe(400);
    expect(await shadowStyle(page, '#h', '[part~="line-start"]', 'border-block-start-width')).toBe(
      '1px',
    );
  });

  test('AC-6.DV10 When a 400px labelled divider is centered, Then the lines are equal and the label gap is --aurora-divider-label-gap', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<div style="width:400px"><au-divider id="h" style="--aurora-divider-label-gap:12px">Or</au-divider></div>`,
    );
    const start = await box(page, '#h', 'line-start');
    const end = await box(page, '#h', 'line-end');
    const label = await box(page, '#h', 'label');
    expect(Math.abs(start.width - end.width)).toBeLessThanOrEqual(1);
    expect(label.left - start.right).toBeCloseTo(12, 0);
    expect(end.left - label.right).toBeCloseTo(12, 0);
  });

  test('AC-6.DV10 When the label is aligned to the start, Then the start line is narrower than the end line, and in RTL the label is near the right edge', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<div id="ltr" style="width:400px"><au-divider id="a" align="start">Section</au-divider></div>
       <div id="rtl" dir="rtl" style="width:400px"><au-divider id="b" align="start">Section</au-divider></div>`,
    );
    const start = await box(page, '#a', 'line-start');
    const end = await box(page, '#a', 'line-end');
    expect(start.width).toBeLessThan(end.width);
    const ltrLabel = await box(page, '#a', 'label');
    const ltrHost = await box(page, '#ltr');
    expect(ltrLabel.left - ltrHost.left).toBeLessThan(ltrHost.right - ltrLabel.right);

    const label = await box(page, '#b', 'label');
    const host = await box(page, '#rtl');
    expect(host.right - label.right).toBeLessThan(label.left - host.left);
  });

  test('AC-6.DV11 When a 400px divider has inset="start" and 24px, Then the line starts 24px in and ends at the host, mirrored in RTL', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<div id="ltr" style="width:400px"><au-divider id="a" inset="start" style="--aurora-divider-inset:24px"></au-divider></div>
       <div id="rtl" dir="rtl" style="width:400px"><au-divider id="b" inset="start" style="--aurora-divider-inset:24px"></au-divider></div>
       <div style="width:400px"><au-divider id="c" inset="both" style="--aurora-divider-inset:24px"></au-divider></div>`,
    );
    const ltrHost = await box(page, '#a');
    const ltrLine = await box(page, '#a', 'line-start');
    expect(ltrLine.left - ltrHost.left).toBeCloseTo(24, 0);
    expect(ltrLine.right).toBeCloseTo(ltrHost.right, 0);

    const rtlHost = await box(page, '#b');
    const rtlLine = await box(page, '#b', 'line-start');
    expect(rtlHost.right - rtlLine.right).toBeCloseTo(24, 0);
    expect(rtlLine.left).toBeCloseTo(rtlHost.left, 0);

    expect((await box(page, '#c', 'line-start')).width).toBeCloseTo(352, 0);
  });

  test('AC-6.DV11 When a 48px vertical divider has inset="both" and 8px, Then the line is 32px tall', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-divider',
      `<div style="display:flex;height:48px"><au-divider id="v" orientation="vertical" inset="both" style="--aurora-divider-inset:8px"></au-divider></div>`,
    );
    expect((await box(page, '#v', 'line-start')).height).toBeCloseTo(32, 0);
  });
});

test.describe('Given au-divider in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-6.DV12 When the Variants story is shown in the ${name} theme, Then axe is clean and every label reaches 4.5:1`, async ({
      page,
      request,
    }) => {
      await openDividerStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await expect(page.locator('au-divider')).toHaveCount(12);
      await expect(page.locator('au-divider[labelled]')).toHaveCount(4);
      await frames(page, 2);
      await expectNoSeriousViolations(page);

      const measured = await page.evaluate(() => {
        const canvas = getComputedStyle(
          document.querySelector('.divider-story-grid') as Element,
        ).backgroundColor;
        const labels = Array.from(
          document.querySelectorAll('au-divider[labelled]'),
          (divider) =>
            getComputedStyle(divider.shadowRoot?.querySelector('[part="label"]') as Element).color,
        );
        return { canvas, labels };
      });
      expect(channels(measured.canvas)[3]).toBe(1);
      expect(measured.labels).toHaveLength(4);
      for (const label of measured.labels) {
        expect(contrast(label, measured.canvas)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

test.describe('Given the other au-divider stories', () => {
  for (const name of ['Playground', 'Usage']) {
    test(`AC-6.DV12 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openDividerStory(page, request, name);
      await expect(page.locator('au-divider')).not.toHaveCount(0);
      await frames(page, 2);
      await expectNoSeriousViolations(page);
    });
  }
});

test.describe('Given au-divider under user preferences', () => {
  test('AC-6.DV13 When forced colors are active, Then the line border and the label use CanvasText and the border stays 1px', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      'au-divider',
      `<div style="width:400px"><au-divider id="h">Or</au-divider></div>`,
    );
    const canvasText = await probe(page, 'color', 'CanvasText');
    const borderCanvasText = await probe(page, 'border', 'CanvasText');
    expect(await shadowStyle(page, '#h', '[part~="line-start"]', 'border-block-start-color')).toBe(
      borderCanvasText,
    );
    expect(await shadowStyle(page, '#h', '[part~="line-start"]', 'border-block-start-width')).toBe(
      '1px',
    );
    expect(await shadowStyle(page, '#h', '[part="label"]', 'color')).toBe(canvasText);
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`AC-6.DV13 When reduced motion is ${reducedMotion}, Then no divider element transitions or animates`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openModuleFixture(
        page,
        'au-divider',
        `<au-divider id="a">Or</au-divider><au-divider id="b" orientation="vertical" decorative></au-divider>`,
      );
      const motion = await page.evaluate(() =>
        Array.from(document.querySelectorAll('au-divider')).flatMap((divider) =>
          Array.from(divider.shadowRoot?.querySelectorAll('*') ?? [], (element) => {
            const style = getComputedStyle(element);
            return {
              part: element.getAttribute('part'),
              duration: style.transitionDuration,
              animation: style.animationName,
            };
          }),
        ),
      );
      expect(motion.length).toBeGreaterThanOrEqual(8);
      for (const entry of motion) {
        expect(entry.duration, `${entry.part} transition-duration`).toBe('0s');
        expect(entry.animation, `${entry.part} animation-name`).toBe('none');
      }
    });
  }
});

test.describe('Given au-divider packaging', () => {
  test('AC-6.DV14 When only the au-divider module is imported, Then it is defined and au-icon is not', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-divider', '<au-divider id="h">Or</au-divider>');
    expect(
      await page.evaluate(() => ({
        divider: customElements.get('au-divider') !== undefined,
        icon: customElements.get('au-icon'),
      })),
    ).toEqual({ divider: true, icon: undefined });
  });
});

test.describe('Given the au-divider stories', () => {
  test('AC-6.DV15 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="horizontal"]');
    for (const section of [
      'horizontal',
      'vertical',
      'label',
      'align',
      'inset',
      'decorative',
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
