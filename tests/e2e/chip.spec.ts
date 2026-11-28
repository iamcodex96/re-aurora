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

const TITLE = 'Data Display/Chip';
const POLL = { timeout: 5000 };

/** A part element in a chip's shadow root, by the chip's selector. */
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

interface Point {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Bounding box of an element of the page, or of a part in a chip's shadow root. */
const box = (page: Page, host: string, part?: string): Promise<Point> =>
  page.evaluate(
    ([hostSelector, partName]) => {
      const element = document.querySelector(hostSelector as string);
      const target = partName
        ? element?.shadowRoot?.querySelector(`[part~="${partName as string}"]`)
        : element;
      if (!target) throw new Error(`not found: ${hostSelector} ${partName ?? ''}`);
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x, y, width, height };
    },
    [host, part ?? null] as const,
  );

const centerX = (rect: Point): number => rect.x + rect.width / 2;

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

/**
 * The deep active element as `<host id>:<part>` (or the element's own id outside a chip), and
 * whether it shows a keyboard focus ring.
 */
const focused = (page: Page): Promise<{ at: string; ring: boolean }> =>
  page.evaluate(() => {
    let element: Element | null = document.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    if (!element) return { at: 'none', ring: false };
    const host = (element.getRootNode() as ShadowRoot).host as Element | undefined;
    const style = getComputedStyle(element);
    return {
      at: host ? `${host.id}:${element.getAttribute('part') ?? element.localName}` : element.id,
      ring:
        element.matches(':focus-visible') &&
        style.outlineStyle !== 'none' &&
        parseFloat(style.outlineWidth) > 0,
    };
  });

/** Records the `au-chip-change` and `au-before-remove` events of the document, with their target. */
const recordChipEvents = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const log: Array<{ type: string; target: string; detail: unknown }> = [];
    (window as unknown as { __chipEvents: typeof log }).__chipEvents = log;
    for (const type of ['au-chip-change', 'au-before-remove']) {
      document.addEventListener(type, (event) => {
        const target = event.target as Element;
        log.push({
          type,
          target: target.id || target.localName,
          detail: (event as CustomEvent).detail,
        });
      });
    }
  });

const chipEvents = (
  page: Page,
): Promise<Array<{ type: string; target: string; detail: unknown }>> =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __chipEvents: Array<{ type: string; target: string; detail: unknown }>;
        }
      ).__chipEvents,
  );

const ROW = `
  <button id="before" type="button">Before</button>
  <ul role="list" aria-label="Filters">
    <li><au-chip id="c1" removable selectable>One</au-chip></li>
    <li><au-chip id="c2" removable selectable>Two</au-chip></li>
    <li><au-chip id="c3" removable selectable>Three</au-chip></li>
  </ul>
  <button id="after" type="button">After</button>`;

const openChipStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, 'au-chip >> nth=0');

test.describe('Given au-chip in the accessibility tree', () => {
  test('AC-6.CH13 When the Variants story is shown, Then each chip exposes its role, name and state and axe is clean', async ({
    page,
    request,
  }) => {
    await openChipStory(page, request, 'Variants');
    await frames(page, 2);
    await expect(page.locator('au-chip').first()).toBeVisible();
    expect(await page.locator('au-chip').count()).toBeGreaterThan(5);

    const handleOf = async (variant: string, part: string): Promise<ElementHandle> => {
      const handle = await page.evaluateHandle(
        ([name, partName]) =>
          document
            .querySelector(`au-chip[data-variant="${name as string}"]`)
            ?.shadowRoot?.querySelector(`[part~="${partName as string}"]`),
        [variant, part] as const,
      );
      const element = handle.asElement();
      if (!element) throw new Error(`no [part~="${part}"] in [data-variant="${variant}"]`);
      return element;
    };

    const unselected = await axNode(page, await handleOf('selectable', 'button'));
    expect(unselected).toMatchObject({ role: 'button', name: 'Rust', pressed: 'false' });
    const selected = await axNode(page, await handleOf('selected', 'button'));
    expect(selected).toMatchObject({ role: 'button', name: 'Rust', pressed: 'true' });

    const remove = await axNode(page, await handleOf('removable', 'remove-button'));
    expect(remove).toMatchObject({ role: 'button', name: 'Remove TypeScript' });

    // A static chip exposes its label as text and has no button.
    const staticChip = await page.evaluateHandle(() =>
      document.querySelector('au-chip[data-variant="static"]'),
    );
    const subtree = await axSubtreeOf(page, staticChip.asElement() as ElementHandle);
    expect(subtree).not.toBeNull();
    const nodes = flattenAxTree(subtree as NonNullable<typeof subtree>).filter(
      (node) => !node.ignored,
    );
    expect(nodes.some((node) => node.role === 'button')).toBe(false);
    expect(nodes.some((node) => node.role === 'StaticText' && node.name.includes('Draft'))).toBe(
      true,
    );
    expect(
      await page.evaluate(
        () =>
          document
            .querySelector('au-chip[data-variant="static"]')
            ?.shadowRoot?.querySelectorAll('button').length,
      ),
    ).toBe(0);

    const disabled = await axNode(page, await handleOf('disabled', 'button'));
    expect(disabled.disabled).toBe(true);
    const disabledRemove = await axNode(page, await handleOf('disabled', 'remove-button'));
    expect(disabledRemove.disabled).toBe(true);

    await expectNoSeriousViolations(page);
  });
});

test.describe('Given a row of chips (keyboard)', () => {
  test('AC-6.CH14 When Tab walks the row, Then each button gets a focus ring, Space selects and Enter on a remove button hides the chip and moves focus', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-chip', ROW);
    await recordChipEvents(page);
    await page.locator('#before').focus();

    const order = [
      'c1:button',
      'c1:remove-button',
      'c2:button',
      'c2:remove-button',
      'c3:button',
      'c3:remove-button',
      'after',
    ];
    for (const expected of order) {
      await page.keyboard.press('Tab');
      const state = await focused(page);
      expect(state.at).toBe(expected);
      expect(state.ring, `${expected} must show a focus ring`).toBe(true);
    }

    // Space on chip 1's toggle selects it and records one change whose target is the host.
    await (await inner(page, '#c1', 'button')).focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#c1')).toHaveAttribute('selected', '');
    expect(await chipEvents(page)).toEqual([
      { type: 'au-chip-change', target: 'c1', detail: { selected: true } },
    ]);

    // Enter on chip 2's remove button hides chip 2 and focus lands on chip 3's remove button.
    await (await inner(page, '#c2', 'remove-button')).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#c2')).toBeHidden();
    await expect(page.locator('#c2')).toHaveAttribute('removed', '');
    expect((await focused(page)).at).toBe('c3:remove-button');
    expect((await chipEvents(page)).map((event) => `${event.type}:${event.target}`)).toEqual([
      'au-chip-change:c1',
      'au-before-remove:c2',
    ]);
  });

  test('AC-6.CH15 When Backspace is held, Then one chip is removed, focus moves to the next toggle and a modified Backspace removes nothing', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-chip', ROW);
    await (await inner(page, '#c1', 'button')).focus();

    await page.keyboard.down('Backspace');
    await page.keyboard.down('Backspace');
    await page.keyboard.up('Backspace');

    await expect(page.locator('#c1')).toHaveAttribute('removed', '');
    expect(await page.locator('au-chip[removed]').count()).toBe(1);
    expect((await focused(page)).at).toBe('c2:button');

    await page.keyboard.press('Control+Backspace');
    expect(await page.locator('au-chip[removed]').count()).toBe(1);
    await expect(page.locator('#c2')).toBeVisible();
  });

  test('AC-6.CH21 When a chip is disabled, Then Tab skips it and forced clicks record nothing', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-chip',
      `<button id="before" type="button">Before</button>
       <au-chip id="d" selectable removable disabled>Disabled</au-chip>
       <button id="after" type="button">After</button>`,
    );
    await recordChipEvents(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect((await focused(page)).at).toBe('after');

    await page.locator('#d >> [part="remove-button"]').click({ force: true });
    await page.locator('#d >> [part="button"]').click({ force: true });

    expect(await chipEvents(page)).toEqual([]);
    await expect(page.locator('#d')).toBeVisible();
    await expect(page.locator('#d')).not.toHaveAttribute('selected', '');
    await expect(page.locator('#d')).not.toHaveAttribute('removed', '');
  });
});

test.describe('Given au-chip in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-6.CH16 When the Variants story is shown in the ${name} theme, Then axe is clean, the chips are opaque and the label reaches 4.5:1`, async ({
      page,
      request,
    }) => {
      await openChipStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await expect(page.locator('au-chip').first()).toBeVisible();
      await frames(page, 3);
      await expectNoSeriousViolations(page);

      for (const variant of ['soft', 'outline', 'selected']) {
        const measured = await page.evaluate((name) => {
          const chip = document.querySelector(`au-chip[data-variant="${name}"]`);
          const base = chip?.shadowRoot?.querySelector('[part="base"]');
          const label = chip?.shadowRoot?.querySelector('[part="label"]');
          if (!base || !label) return null;
          return {
            background: getComputedStyle(base).backgroundColor,
            color: getComputedStyle(label).color,
          };
        }, variant);
        expect(
          measured,
          `[data-variant="${variant}"] must be in the Variants story`,
        ).not.toBeNull();
        const { background, color } = measured as { background: string; color: string };
        expect(channels(background)[3], `${variant} background alpha`).toBe(1);
        expect(contrast(color, background), `${variant} label contrast`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    });

    test(`AC-6.CH24 When the Variants story is shown in the ${name} theme, Then a soft chip is a tint of the canvas and an outline chip is the canvas`, async ({
      page,
      request,
    }) => {
      await openChipStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await expect(page.locator('au-chip').first()).toBeVisible();
      await frames(page, 3);

      const surface = (variant: string): Promise<{ background: string; border: string } | null> =>
        page.evaluate((name) => {
          const base = document
            .querySelector(`au-chip[data-variant="${name}"]`)
            ?.shadowRoot?.querySelector('[part="base"]');
          if (!base) return null;
          const style = getComputedStyle(base);
          return { background: style.backgroundColor, border: style.borderTopColor };
        }, variant);

      const canvas = await probe(page, 'background', 'var(--aurora-color-canvas)');
      const tint = await probe(
        page,
        'background',
        'color-mix(in srgb, var(--aurora-color-text) 10%, var(--aurora-color-canvas))',
      );

      // The surface transitions, so wait for it to settle on the expected value.
      await expect
        .poll(async () => (await surface('soft'))?.background, {
          ...POLL,
          message: 'soft background is the 10% text tint of the canvas',
        })
        .toBe(tint);
      const soft = await surface('soft');
      expect(soft, '[data-variant="soft"] must be in the Variants story').not.toBeNull();
      expect(
        contrast(soft?.background ?? '', canvas),
        'soft background against the canvas',
      ).toBeGreaterThanOrEqual(1.15);

      const outline = await surface('outline');
      expect(outline, '[data-variant="outline"] must be in the Variants story').not.toBeNull();
      expect(outline?.background, 'outline background is the canvas').toBe(canvas);
      expect(
        channels(outline?.border ?? '')[3],
        'outline border is not transparent',
      ).toBeGreaterThan(0);

      // The CH16 label contrast still holds on both surfaces.
      for (const variant of ['soft', 'outline']) {
        const color = await page.evaluate((name) => {
          const label = document
            .querySelector(`au-chip[data-variant="${name}"]`)
            ?.shadowRoot?.querySelector('[part="label"]');
          return label ? getComputedStyle(label).color : '';
        }, variant);
        const background = variant === 'soft' ? soft?.background : outline?.background;
        expect(
          contrast(color, background ?? ''),
          `${variant} label contrast`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test('AC-6.CH24 When --aurora-chip-background is set on a soft chip, Then that value is its background', async ({
    page,
    request,
  }) => {
    await openChipStory(page, request, 'Variants');
    await expect(page.locator('au-chip[data-variant="soft"]')).toBeVisible();
    await page.evaluate(() => {
      const chip = document.querySelector('au-chip[data-variant="soft"]') as HTMLElement;
      chip.style.setProperty('--aurora-chip-background', 'rgb(1, 2, 3)');
    });
    // The surface transitions, so poll until it settles.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const base = document
              .querySelector('au-chip[data-variant="soft"]')
              ?.shadowRoot?.querySelector('[part="base"]');
            return base ? getComputedStyle(base).backgroundColor : null;
          }),
        POLL,
      )
      .toBe('rgb(1, 2, 3)');
  });
});

test.describe('Given the other au-chip stories', () => {
  for (const name of ['Playground', 'Usage']) {
    test(`AC-6.CH16 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openChipStory(page, request, name);
      await expect(page.locator('au-chip').first()).toBeVisible();
      await frames(page, 3);
      await expectNoSeriousViolations(page);
    });
  }
});

test.describe('Given au-chip hit areas and preferences', () => {
  test('AC-6.CH17 When the chip is small, Then the remove button hit area covers 11px around its center', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-chip',
      '<p><au-chip id="s" size="small" removable>Small</au-chip></p>',
    );
    await expect
      .poll(async () => (await box(page, '#s', 'remove-button')).width, POLL)
      .toBeGreaterThan(0);
    const rect = await box(page, '#s', 'remove-button');
    const cx = centerX(rect);
    const cy = rect.y + rect.height / 2;

    const hits = await page.evaluate(
      ([x, y]) => {
        const button = document
          .querySelector('#s')
          ?.shadowRoot?.querySelector('[part="remove-button"]');
        const deepAt = (px: number, py: number): Element | null => {
          let element = document.elementFromPoint(px, py);
          while (element?.shadowRoot) {
            const inner = element.shadowRoot.elementFromPoint(px, py);
            if (!inner || inner === element) break;
            element = inner;
          }
          return element;
        };
        const within = (element: Element | null): boolean => {
          let current: Element | null = element;
          while (current) {
            if (current === button) return true;
            const root = current.getRootNode();
            current = current.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
          }
          return false;
        };
        return {
          up: within(deepAt(x as number, (y as number) - 11)),
          down: within(deepAt(x as number, (y as number) + 11)),
          start: within(deepAt((x as number) - 11, y as number)),
          end: within(deepAt((x as number) + 11, y as number)),
        };
      },
      [cx, cy] as const,
    );
    // The button's own box stays small so the chip keeps its height; its pseudo-element is the hit area.
    for (const property of ['width', 'height']) {
      const area = parseFloat(
        await shadowStyle(page, '#s', '[part="remove-button"]', property, '::after'),
      );
      expect(area, `hit area ${property}`).toBeGreaterThanOrEqual(24);
    }
    expect(hits).toEqual({ up: true, down: true, start: true, end: true });
  });

  test('AC-6.CH18 When forced colors are active, Then a selected toggle is SelectedItem with its check, an unselected one is bordered, a disabled chip is GrayText and focus is Highlight', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      'au-chip',
      `<au-chip id="sel" selectable selected>Selected</au-chip>
       <au-chip id="uns" selectable>Plain</au-chip>
       <au-chip id="dis" selectable disabled>Disabled</au-chip>`,
    );
    const selectedItem = await probe(page, 'background', 'SelectedItem');
    expect(await shadowStyle(page, '#sel', '[part="button"]', 'background-color')).toBe(
      selectedItem,
    );
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const svg = document
              .querySelector('#sel')
              ?.shadowRoot?.querySelector('[part="check"]')
              ?.shadowRoot?.querySelector('svg');
            if (!svg) return false;
            const rect = svg.getBoundingClientRect();
            return (
              rect.width > 0 && rect.height > 0 && getComputedStyle(svg).visibility === 'visible'
            );
          }),
        POLL,
      )
      .toBe(true);

    expect(
      parseFloat(await shadowStyle(page, '#uns', '[part="button"]', 'border-top-width')),
    ).toBeGreaterThanOrEqual(1);
    expect(await shadowStyle(page, '#dis', '[part="label"]', 'color')).toBe(
      await probe(page, 'color', 'GrayText'),
    );

    await page.locator('body').click({ position: { x: 1, y: 1 } });
    await page.keyboard.press('Tab');
    expect((await focused(page)).at).toBe('sel:button');
    expect(await shadowStyle(page, '#sel', '[part="button"]', 'outline-color')).toBe(
      await probe(page, 'color', 'Highlight'),
    );
  });

  test('AC-6.CH19 When reduced motion is requested, Then every transition lasts 0s and nothing animates', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openModuleFixture(page, 'au-chip', '<au-chip id="c" selectable removable>Chip</au-chip>');
    for (const part of ['base', 'button', 'remove-button']) {
      const value = await shadowStyle(page, '#c', `[part="${part}"]`, 'transition-duration');
      const durations = value.split(',').map((entry) => entry.trim());
      expect(durations.length).toBeGreaterThan(0);
      for (const duration of durations) expect(duration, `${part} transition`).toBe('0s');
    }
    expect(await animationNames(page, '#c')).toEqual([]);
  });

  test('AC-6.CH19 When there is no motion preference, Then the toggle transition lasts more than 0s', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openModuleFixture(page, 'au-chip', '<au-chip id="c" selectable removable>Chip</au-chip>');
    const durations = (await shadowStyle(page, '#c', '[part="button"]', 'transition-duration'))
      .split(',')
      .map((entry) => parseFloat(entry));
    expect(Math.max(...durations)).toBeGreaterThan(0);
    expect(await animationNames(page, '#c')).toEqual([]);
  });

  test('AC-6.CH20 When the page is right-to-left, Then the remove button sits before the label and the check after it', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-chip',
      '<div dir="rtl"><au-chip id="r" selectable selected removable>Chip</au-chip></div>',
    );
    await expect.poll(async () => (await box(page, '#r', 'check')).width, POLL).toBeGreaterThan(0);
    const label = centerX(await box(page, '#r', 'label'));
    expect(centerX(await box(page, '#r', 'remove-button'))).toBeLessThan(label);
    expect(centerX(await box(page, '#r', 'check'))).toBeGreaterThan(label);
  });
});

test.describe('Given au-chip packaging', () => {
  test('AC-6.CH22 When only the au-chip module is imported, Then au-chip and au-icon are defined, the remove icon renders and au-badge is not', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-chip', '<au-chip id="a" removable>Chip</au-chip>');
    expect(
      await page.evaluate(() => ({
        chip: customElements.get('au-chip') !== undefined,
        icon: customElements.get('au-icon') !== undefined,
        badge: customElements.get('au-badge'),
      })),
    ).toEqual({ chip: true, icon: true, badge: undefined });
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document
                .querySelector('#a')
                ?.shadowRoot?.querySelector('[part="remove-button"] au-icon')
                ?.shadowRoot?.querySelector('svg') instanceof SVGElement,
          ),
        POLL,
      )
      .toBe(true);
  });
});

test.describe('Given the au-chip stories', () => {
  test('AC-6.CH23 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="static"]');
    for (const section of [
      'static',
      'selectable',
      'removable',
      'filter-row',
      'disabled',
      'sizes',
      'start-slot',
      'localization',
      'badge-or-chip',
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
