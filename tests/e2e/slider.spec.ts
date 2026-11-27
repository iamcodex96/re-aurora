import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import {
  THEMES,
  applyTheme,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Slider';
const POLL = { timeout: 5000 };
const THUMB = 24;

// AC-7.SL10 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type SliderHost = HTMLElement & { value: number };

interface RecordedEvent {
  type: string;
  /** True when the event target, seen at the document, is the slider host itself. */
  onHost: boolean;
  /** The host `value` when the listener ran. */
  value: number;
  entries: string[][];
}

declare global {
  interface Window {
    __sliderEvents?: RecordedEvent[];
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-slider >> nth=0',
): Promise<void> {
  await openStoryAt(page, request, TITLE, name, readySelector);
  // The component has rendered its native input.
  await expect(page.locator('au-slider input[type="range"]').first()).toBeVisible();
}

/** Record `input` and `change` from au-slider hosts, and form submit and reset, at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__sliderEvents = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === 'AU-SLIDER') {
          window.__sliderEvents?.push({
            type,
            onHost: true,
            value: (target as SliderHost).value,
            entries: [],
          });
        }
      });
    }
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const entries: string[][] = [];
        if (type === 'submit') {
          new FormData(event.target as HTMLFormElement).forEach((value, key) =>
            entries.push([key, String(value)]),
          );
        }
        window.__sliderEvents?.push({ type, onHost: false, value: 0, entries });
      });
    }
  });
}

const events = (page: Page, ...types: string[]): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__sliderEvents ?? []).filter((event) => wanted.includes(event.type)),
    types,
  );

const slider = (page: Page, selector: string): Locator => page.locator(selector);
const inputOf = (host: Locator): Locator => host.locator('input[type="range"]');
const hostValue = (host: Locator): Promise<number> =>
  host.evaluate((element) => (element as SliderHost).value);

/** The native input's box, after scrolling it into view. */
async function boxOf(
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element has no box.');
  return box;
}

interface CdpSlider {
  role: string | undefined;
  name: string | undefined;
  orientation: string | undefined;
}

/** The slider's node in Chromium's accessibility tree (raw CDP: `orientation` and `valuetext`). */
async function sliderAx(page: Page, input: Locator): Promise<CdpSlider> {
  const handle = await input.elementHandle();
  if (!handle) throw new Error('The input was not found.');
  const session = await page.context().newCDPSession(page);
  try {
    await handle.evaluate((element) => {
      (window as unknown as Record<string, unknown>).__sliderAxProbe = element;
    });
    const { result } = await session.send('Runtime.evaluate', {
      expression: 'window.__sliderAxProbe',
    });
    if (!result.objectId) throw new Error('Could not resolve the input in the browser.');
    const { node } = await session.send('DOM.describeNode', { objectId: result.objectId });
    await session.send('Runtime.releaseObject', { objectId: result.objectId });
    const { nodes } = (await session.send('Accessibility.getPartialAXTree', {
      backendNodeId: node.backendNodeId,
      fetchRelatives: false,
    })) as {
      nodes: Array<{
        role?: { value?: unknown };
        name?: { value?: unknown };
        properties?: Array<{ name: string; value?: { value?: unknown } }>;
      }>;
    };
    const ax = nodes[0];
    const property = (name: string): unknown =>
      ax?.properties?.find((candidate) => candidate.name === name)?.value?.value;
    const text = (value: unknown): string | undefined =>
      typeof value === 'string' ? value : undefined;
    return {
      role: text(ax?.role?.value),
      name: text(ax?.name?.value),
      orientation: text(property('orientation')),
    };
  } finally {
    await handle.evaluate(() => {
      delete (window as unknown as Record<string, unknown>).__sliderAxProbe;
    });
    await session.detach();
  }
}

interface PixelReading {
  /** `rgb(r, g, b)` strings of the requested points, offsets from the clip's top left. */
  pixels: string[];
  /** The columns, from the clip's left, that hold a thumb (a tall run of the thumb color). */
  thumb: { left: number; right: number } | null;
}

/**
 * Screenshot a box and read it in the page: the color of each point, and where the thumb is. The
 * thumb and the track fill are pseudo-elements that `getComputedStyle` does not report in Chromium,
 * so the painted pixels are the ground truth. The thumb is found as the columns where the thumb
 * border color spans at least 20 px from top to bottom (the track is thinner).
 */
async function readPixels(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
  points: Array<[number, number]>,
  thumbColor: string,
  vertical = false,
): Promise<PixelReading> {
  const shot = await page.screenshot({ clip: box });
  return page.evaluate(
    async ([base64, wanted, thumb, isVertical]) => {
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No 2d context.');
      context.drawImage(bitmap, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const at = (x: number, y: number): [number, number, number] => {
        const index = (Math.round(y) * width + Math.round(x)) * 4;
        return [data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0];
      };
      const target = (thumb.match(/\d+/g) ?? []).slice(0, 3).map(Number);
      const near = (x: number, y: number): boolean => {
        const pixel = at(x, y);
        return pixel.every((channel, index) => Math.abs(channel - (target[index] ?? 0)) <= 24);
      };
      // Walk the length of the control; the thumb has a long run of the border color across it.
      const length = isVertical ? height : width;
      const across = isVertical ? width : height;
      const runs: number[] = [];
      for (let position = 0; position < length; position += 1) {
        let first = -1;
        let last = -1;
        for (let offset = 0; offset < across; offset += 1) {
          const hit = isVertical ? near(offset, position) : near(position, offset);
          if (hit) {
            if (first < 0) first = offset;
            last = offset;
          }
        }
        if (first >= 0 && last - first >= 20) runs.push(position);
      }
      const rgb = (pixel: [number, number, number]): string => `rgb(${pixel.join(', ')})`;
      return {
        pixels: wanted.map(([x, y]) => rgb(at(x, y))),
        thumb: runs.length > 0 ? { left: Math.min(...runs), right: Math.max(...runs) } : null,
      };
    },
    [shot.toString('base64'), points, thumbColor, vertical] as const,
  );
}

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

/** A computed style of an element, by CSS property. */
const style = (locator: Locator, property: string): Promise<string> =>
  locator.evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

test.describe('Given au-slider keyboard and pointer behavior', () => {
  test('AC-7.SL8 When the Playground slider is focused and ArrowRight is pressed 3 times, Then the value is 53 and the document sees the input events with the host as target; End sets 100 and Home sets 0', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = slider(page, 'au-slider');
    await inputOf(host).focus();

    for (let press = 0; press < 3; press += 1) await page.keyboard.press('ArrowRight');

    expect(await hostValue(host)).toBe(53);
    const inputs = await events(page, 'input');
    const changes = await events(page, 'change');
    expect(inputs).toHaveLength(3);
    expect(changes.length).toBeGreaterThanOrEqual(1);
    expect([...inputs, ...changes].every((event) => event.onHost)).toBe(true);
    // The host value is already up to date when a listener runs (SL-D4).
    expect(inputs.map((event) => event.value)).toEqual([51, 52, 53]);

    await page.keyboard.press('End');
    expect(await hostValue(host)).toBe(100);
    await page.keyboard.press('Home');
    expect(await hostValue(host)).toBe(0);
  });

  test('AC-7.SL9 When the track is clicked at 75 percent of the thumb travel, Then the value is within one step of 75 and one change fires', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = slider(page, 'au-slider');
    const box = await boxOf(inputOf(host));

    // The platform maps a click onto the thumb's travel, which is the width minus the thumb, so
    // "75% of the track" is measured along that travel (the thumb centre runs from 12 px to width - 12 px).
    await page.mouse.click(box.x + THUMB / 2 + 0.75 * (box.width - THUMB), box.y + box.height / 2);

    expect(Math.abs((await hostValue(host)) - 75)).toBeLessThanOrEqual(1);
    expect(await events(page, 'change')).toHaveLength(1);
  });
});

test.describe('Given au-slider in a form', () => {
  const openForm = (page: Page, request: APIRequestContext) =>
    openStory(page, request, 'Usage', '#slider-form');

  test('AC-7.SL10 When the user moves vol to 80 and the form is submitted, Then FormData has vol 80 and nothing from a disabled slider or a disabled fieldset', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    await recordEvents(page);
    const vol = slider(page, 'au-slider[name="vol"]');
    await inputOf(vol).focus();
    for (let press = 0; press < 50; press += 1) await page.keyboard.press('ArrowRight');
    expect(await hostValue(vol)).toBe(80);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length, POLL).toBe(1);
    const [submit] = await events(page, 'submit');
    const entries = submit?.entries ?? [];
    expect(entries.find(([key]) => key === 'vol')?.[1]).toBe('80');
    expect(entries.find(([key]) => key === 'gain')?.[1]).toBe('70');
    expect(entries.some(([key]) => key === 'off')).toBe(false);
    expect(entries.some(([key]) => key === 'inside')).toBe(false);
  });

  test('AC-7.SL10 When the form is reset, Then each slider returns to its default or initial value and no change fires', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    await recordEvents(page);
    const vol = slider(page, 'au-slider[name="vol"]');
    const gain = slider(page, 'au-slider[name="gain"]');
    await inputOf(vol).focus();
    await page.keyboard.press('End');
    await inputOf(gain).focus();
    await page.keyboard.press('Home');
    expect(await hostValue(vol)).toBe(100);
    expect(await hostValue(gain)).toBe(0);
    const changesBefore = (await events(page, 'change')).length;
    const inputsBefore = (await events(page, 'input')).length;

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect.poll(() => hostValue(vol), POLL).toBe(30);
    // `default-value="20"` wins over the initial value 70.
    expect(await hostValue(gain)).toBe(20);
    await expect(inputOf(vol)).toHaveValue('30');
    expect(await events(page, 'reset')).toHaveLength(1);
    expect(await events(page, 'change')).toHaveLength(changesBefore);
    expect(await events(page, 'input')).toHaveLength(inputsBefore);
  });

  test('AC-7.SL10 When the page is left and revisited through history, Then the value the user set survives', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls.
    await openRestoreFixture(
      page,
      'au-slider',
      '<au-slider name="vol" aria-label="Volume" value="30"></au-slider>',
    );
    const host = slider(page, 'au-slider');
    await expect(inputOf(host)).toBeVisible();
    await inputOf(host).focus();
    for (let press = 0; press < 5; press += 1) await page.keyboard.press('ArrowRight');
    expect(await hostValue(host)).toBe(35);

    await leaveAndReturnThroughHistory(page, 'au-slider');

    await expect.poll(() => hostValue(host), POLL).toBe(35);
    await expect(inputOf(host)).toHaveValue('35');
  });
});

test.describe('Given au-slider semantics and geometry', () => {
  test('AC-7.SL11 When the value-text section has a percent formatter, Then the slider is named Opacity with valuetext 40 %, and 41 % after ArrowRight with a matching readout', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#slider-percent');
    const host = slider(page, '#slider-percent');
    const input = inputOf(host);

    // Measured in Chromium 156: the CDP `valuetext` property does not report `aria-valuetext` (it
    // reads "40" for this input and "" for a plain `role=slider` element that sets one), so the
    // accessible name and role come from CDP and the value text is asserted on the native input.
    await expect
      .poll(() => sliderAx(page, input), POLL)
      .toMatchObject({ role: 'slider', name: 'Opacity' });
    await expect(input).toHaveAttribute('aria-valuetext', '40 %');
    await expect(host.locator('[part="value"]')).toHaveText('40 %');

    await input.focus();
    await page.keyboard.press('ArrowRight');

    await expect(input).toHaveAttribute('aria-valuetext', '41 %');
    await expect(host.locator('[part="value"]')).toHaveText('41 %');
  });

  test('AC-7.SL12 When the vertical slider is read, Then its box is taller than wide, CDP reports orientation vertical natively and ArrowUp adds one step', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#slider-vertical');
    const host = slider(page, '#slider-vertical');
    const input = inputOf(host);
    const box = await boxOf(input);

    expect(box.height).toBeGreaterThan(box.width);
    expect((await sliderAx(page, input)).orientation).toBe('vertical');
    // The native orientation is enough: the component adds no aria-orientation (SL-D8a).
    await expect(input).not.toHaveAttribute('aria-orientation');

    await input.focus();
    expect(await hostValue(host)).toBe(50);
    await page.keyboard.press('ArrowUp');
    expect(await hostValue(host)).toBe(51);
    await page.keyboard.press('ArrowDown');
    expect(await hostValue(host)).toBe(50);
  });

  test('AC-7.SL13 When the rtl slider is at min, Then its thumb is at the right end of the track and the mark at 0 is right of the mark at 100', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#slider-rtl');
    const host = slider(page, '#slider-rtl');
    const box = await boxOf(inputOf(host));
    const primary = await probe(page, 'color', 'var(--aurora-color-primary, #3157a4)');

    const { thumb } = await readPixels(page, box, [], primary);
    expect(thumb, 'the thumb must be painted').not.toBeNull();
    const center = ((thumb?.left ?? 0) + (thumb?.right ?? 0)) / 2;
    expect(center).toBeGreaterThan(box.width / 2);
    expect(Math.abs(center - (box.width - THUMB / 2))).toBeLessThanOrEqual(3);

    const marks = await host
      .locator('[part="mark"]')
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().x));
    expect(marks).toHaveLength(3);
    // Marks are in value order: 0, 50, 100. In RTL the mark at 0 is the rightmost.
    expect(marks[0]).toBeGreaterThan(marks[2] ?? Number.POSITIVE_INFINITY);
    expect(marks[1]).toBeLessThan(marks[0] ?? 0);
  });

  test('AC-7.SL13 When a slider has a mark at its value, Then the mark lines up with the thumb centre', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#slider-marks');
    const host = slider(page, '#slider-marks');
    const box = await boxOf(inputOf(host));
    const primary = await probe(page, 'color', 'var(--aurora-color-primary, #3157a4)');

    const { thumb } = await readPixels(page, box, [], primary);
    expect(thumb).not.toBeNull();
    const thumbCenter = box.x + ((thumb?.left ?? 0) + (thumb?.right ?? 0)) / 2;
    const marks = await host
      .locator('[part="mark"]')
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().x));
    // The value is 50, the third of five marks.
    expect(Math.abs((marks[2] ?? 0) - thumbCenter)).toBeLessThanOrEqual(2);
  });

  for (const target of [
    { name: 'the Playground', story: 'Playground', selector: 'au-slider', vertical: false },
    { name: 'the vertical slider', story: 'Usage', selector: '#slider-vertical', vertical: true },
  ]) {
    test(`AC-7.SL14 When four points 11 px from the thumb centre are hit-tested on ${target.name}, Then each resolves to the input`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, target.story, target.selector);
      const host = slider(page, target.selector);
      const box = await boxOf(inputOf(host));
      // Both sliders are at 50 of 0 to 100, so the thumb centre is the middle of the travel.
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(THUMB);

      const hits = await host.evaluate(
        (element, points) =>
          points.map(([x, y]) => {
            const found = element.shadowRoot?.elementFromPoint(x, y);
            return found?.getAttribute('part') ?? found?.tagName ?? null;
          }),
        [
          [cx - 11, cy],
          [cx + 11, cy],
          [cx, cy - 11],
          [cx, cy + 11],
        ] as Array<[number, number]>,
      );
      expect(hits).toEqual(['control', 'control', 'control', 'control']);
    });
  }
});

test.describe('Given au-slider in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-7.SLT1 and AC-7.SLT2 When the Variants story is shown in the ${name} theme, Then axe is clean and the fill against the track and the thumb border against the canvas reach 3:1`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await frames(page, 4);
      await expectNoSeriousViolations(page);
      await expectNoContrastViolations(page);

      const host = slider(page, '[data-variant="show-value"]');
      const input = inputOf(host);
      const box = await boxOf(input);
      const primary = await probe(page, 'color', 'var(--aurora-color-primary, #3157a4)');
      const middle = box.height / 2;
      // The value is 65. The fill covers the first part of the track, the rest is the track, and the
      // transparent input above the track shows the canvas.
      const { pixels, thumb } = await readPixels(
        page,
        box,
        [
          [box.width * 0.2, middle],
          [box.width * 0.9, middle],
          [box.width * 0.9, 1],
        ],
        primary,
      );
      const [fill, track, canvas] = pixels as [string, string, string];
      expect(thumb, 'the thumb must be painted').not.toBeNull();
      const thumbCenter = ((thumb?.left ?? 0) + (thumb?.right ?? 0)) / 2;
      const [border] = (await readPixels(page, box, [[thumbCenter, 1]], primary)).pixels as [
        string,
      ];

      expect(contrast(fill, track), `fill ${fill} against track ${track}`).toBeGreaterThanOrEqual(
        3,
      );
      expect(
        contrast(border, canvas),
        `thumb border ${border} against canvas ${canvas}`,
      ).toBeGreaterThanOrEqual(3);
    });
  }

  test('AC-7.SLT3 When forced colors are active, Then the track is ButtonText, the fill Highlight, a disabled slider GrayText, an invalid thumb Mark and the focus outline Highlight', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');
    const [highlight, buttonText, grayText, mark] = (await Promise.all(
      ['Highlight', 'ButtonText', 'GrayText', 'Mark'].map((color) => probe(page, 'color', color)),
    )) as [string, string, string, string];

    // A system color can be painted with an alpha (Highlight is translucent in Chromium), so the
    // expected pixel is the color blended over the canvas pixel read from the same shot.
    const paintedAs = (pixel: string, color: string, canvas: string): boolean => {
      const [r = 0, g = 0, b = 0, alpha = 1] = channels(color);
      const [cr = 0, cg = 0, cb = 0] = channels(canvas);
      const expected = [r, g, b].map((value, index) =>
        Math.round(alpha * value + (1 - alpha) * [cr, cg, cb][index]!),
      );
      return channels(pixel)
        .slice(0, 3)
        .every((value, index) => Math.abs(value - (expected[index] ?? 0)) <= 3);
    };
    const read = async (variant: string, fractions: number[], color: string) => {
      const input = inputOf(slider(page, `[data-variant="${variant}"]`));
      const box = await boxOf(input);
      const points: Array<[number, number]> = [
        ...fractions.map((fraction): [number, number] => [box.width * fraction, box.height / 2]),
        [box.width * 0.95, 1],
      ];
      const { pixels, thumb } = await readPixels(page, box, points, color);
      const canvas = pixels.at(-1) ?? '';
      return { pixels: pixels.slice(0, -1), canvas, thumb };
    };

    // Value 65: the fill covers the first part of the track and the rest is the track.
    await expect
      .poll(async () => {
        const { pixels, canvas } = await read('show-value', [0.2, 0.9], buttonText);
        return [
          paintedAs(pixels[0] ?? '', highlight, canvas),
          paintedAs(pixels[1] ?? '', buttonText, canvas),
        ];
      }, POLL)
      .toEqual([true, true]);

    const disabled = await read('disabled', [0.2, 0.9], grayText);
    expect(paintedAs(disabled.pixels[0] ?? '', grayText, disabled.canvas), 'disabled fill').toBe(
      true,
    );
    expect(paintedAs(disabled.pixels[1] ?? '', grayText, disabled.canvas), 'disabled track').toBe(
      true,
    );

    // The invalid slider has a Mark fill and a Mark thumb with a thicker border.
    const invalid = await read('invalid', [0.2], mark);
    expect(paintedAs(invalid.pixels[0] ?? '', mark, invalid.canvas), 'invalid fill').toBe(true);
    expect(invalid.thumb, 'the invalid thumb is drawn in Mark').not.toBeNull();
    // The border is thicker than the usual 2px: the thumb fills the 24px box, so the pixel 3px below
    // its top is inside a 4px border (Mark) and inside the face of a 2px one.
    const invalidBox = await boxOf(inputOf(slider(page, '[data-variant="invalid"]')));
    const invalidCenter = ((invalid.thumb?.left ?? 0) + (invalid.thumb?.right ?? 0)) / 2;
    const [thickBorder] = (await readPixels(page, invalidBox, [[invalidCenter, 3]], mark)).pixels;
    expect(
      paintedAs(thickBorder ?? '', mark, invalid.canvas),
      `invalid thumb border at 3px (${thickBorder})`,
    ).toBe(true);

    await page.keyboard.press('Tab');
    await expect(inputOf(slider(page, '[data-variant="default"]'))).toBeFocused();
    const focused = await page.evaluate(() => {
      const active = document.querySelector('au-slider')?.shadowRoot?.activeElement;
      return active ? getComputedStyle(active).outlineColor : null;
    });
    expect(focused).toBe(highlight);
  });

  test('AC-7.SLT4 When reduced motion is requested, Then every transition of the thumb is 0s, and it is greater than 0s otherwise', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    // The thumb is a pseudo-element, which `getComputedStyle` does not report in Chromium, so read the
    // authored rules that style it, and evaluate which of them apply under the current media state.
    const durations = () =>
      page.evaluate(() => {
        const root = document.querySelector('au-slider')?.shadowRoot;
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
            } else if (rule instanceof CSSStyleRule && rule.selectorText.includes('slider-thumb')) {
              const value = rule.style.getPropertyValue('transition-duration');
              if (value) found.push(value);
              else if (rule.style.getPropertyValue('transition')) {
                found.push(rule.style.getPropertyValue('transition'));
              }
            }
          }
        };
        for (const sheet of sheets) visit(sheet.cssRules);
        return found;
      });
    const isZero = (value: string) => /^0(s|ms)$/.test(value.trim());

    // The duration the thumb rules use is a custom property on the host, which `getComputedStyle`
    // does report: above 0s normally, and 0s under reduced motion, even for a custom token.
    const token = () =>
      page.evaluate(() => {
        const input = document.querySelector('au-slider')?.shadowRoot?.querySelector('input');
        return input
          ? getComputedStyle(input).getPropertyValue('--_slider-transition-duration')
          : '';
      });
    const seconds = (value: string): number =>
      value.trim().endsWith('ms') ? parseFloat(value) / 1000 : parseFloat(value);
    // A consumer's own duration token must not escape the reduced-motion policy.
    await page.evaluate(() =>
      (document.querySelector('au-slider') as HTMLElement | null)?.style.setProperty(
        '--aurora-slider-transition-duration',
        '300ms',
      ),
    );
    expect(seconds(await token())).toBeGreaterThan(0);

    const normal = await durations();
    expect(normal.length).toBeGreaterThan(0);
    expect(normal.some((value) => !isZero(value))).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(async () => seconds(await token()), POLL).toBe(0);
    await expect
      .poll(async () => {
        const reduced = await durations();
        // The last applying declaration wins: the reduced-motion rule comes after the base one.
        return isZero(reduced.at(-1) ?? '');
      }, POLL)
      .toBe(true);
  });

  test('AC-7.SLT5 When the slider is focused by keyboard, Then it shows a visible focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.keyboard.press('Tab');
    const input = inputOf(slider(page, 'au-slider'));
    await expect(input).toBeFocused();

    expect(await style(input, 'outline-style')).not.toBe('none');
    expect(parseFloat(await style(input, 'outline-width'))).toBeGreaterThan(0);
  });

  test('AC-7.SLT6 When an ancestor fieldset is disabled, Then the slider cannot be focused or changed, and it works again when the fieldset is enabled', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#slider-form');
    const fieldset = page.locator('#slider-disabled-fieldset');
    const inside = slider(page, 'au-slider[name="inside"]');
    await expect(inputOf(inside)).toBeDisabled();
    await inputOf(inside).click({ force: true });
    await expect(inputOf(inside)).not.toBeFocused();
    expect(await hostValue(inside)).toBe(40);

    await fieldset.evaluate((element) => {
      (element as HTMLFieldSetElement).disabled = false;
    });

    await expect(inputOf(inside)).toBeEnabled();
    await inputOf(inside).focus();
    await page.keyboard.press('ArrowRight');
    expect(await hostValue(inside)).toBe(41);
  });

  test('AC-7.SLT1 When the Playground and Usage stories are shown in the default theme, Then axe is clean', async ({
    page,
    request,
  }) => {
    for (const name of ['Playground', 'Usage']) {
      await openStory(page, request, name);
      await frames(page, 3);
      await expectNoSeriousViolations(page);
    }
  });
});

test.describe('Given the au-slider stories', () => {
  test('AC-7.SL15 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section in order with its controls disabled', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="basic"]');
    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([
      'basic',
      'value-text',
      'marks',
      'step',
      'vertical',
      'states',
      'rtl',
      'form',
      'theming',
    ]);
    for (const section of sections) {
      await expect(page.locator(`[data-section="${section}"] au-slider`).first()).toBeVisible();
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
});
