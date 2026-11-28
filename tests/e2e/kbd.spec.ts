import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { axNode, axSubtreeOf, flattenAxTree } from './helpers/ax';
import { applyTheme as applyAppearance } from './helpers/button';
import { APPEARANCES, contrastFailures, paintThemedCanvas } from './helpers/contrast';
import { openModuleFixture } from './helpers/module-fixture';
import { analyze, frames, openStoryAt, probe, shadowStyle } from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/Kbd';
const POLL = { timeout: 5000 };

const openKbdStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, 'au-kbd >> nth=0');

/** The CDP accessible name of a native element in the page (the KS1 method of the spec). */
async function accessibleName(page: Page, selector: string): Promise<string | undefined> {
  const handle = await page.locator(selector).elementHandle();
  if (!handle) throw new Error(`not found: ${selector}`);
  // Chromium keeps the text node around a hidden hint, so ` Open` has a leading space.
  return (await axNode(page, handle)).name?.trim();
}

/** Waits until every `au-kbd` in the page has rendered its base. */
const rendered = (page: Page): Promise<void> =>
  expect
    .poll(
      () =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll('au-kbd')).every(
            (kbd) => kbd.shadowRoot?.querySelector('[part="base"]') !== null,
          ),
        ),
      POLL,
    )
    .toBe(true);

const rect = (page: Page, host: string, part: string, index = 0) =>
  page.evaluate(
    ([hostSelector, partName, position]) => {
      const target = document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelectorAll(`[part~="${partName as string}"]`)[position as number];
      if (!target) throw new Error(`not found: ${hostSelector} ${partName as string}`);
      const { left, right, width, height } = target.getBoundingClientRect();
      return { left, right, width, height, center: left + width / 2 };
    },
    [host, part, index] as const,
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

function contrast(
  foreground: [number, number, number, number],
  background: [number, number, number, number],
): number {
  const a = luminance(foreground);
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

test.describe('Given au-kbd inside a native button (the name method, KS1)', () => {
  test('AC-9.KB10 When a button holds a hint, Then its name spells the keys out and never holds a symbol or a plus', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      `<button id="a">Search <au-kbd keys="Mod+K" platform="apple"></au-kbd></button>
       <button id="b">Search <au-kbd keys="Mod+K" platform="other"></au-kbd></button>
       <button id="c">Search <au-kbd keys="Shift+K" platform="other"></au-kbd></button>
       <button id="d">Search <au-kbd keys="Mod+Shift+P" platform="apple"></au-kbd></button>`,
    );
    await rendered(page);
    const expected = {
      '#a': 'Search Command K',
      '#b': 'Search Control K',
      '#c': 'Search Shift K',
      '#d': 'Search Command Shift P',
    };
    for (const [selector, name] of Object.entries(expected)) {
      await expect.poll(() => accessibleName(page, selector), POLL).toBe(name);
      expect(await accessibleName(page, selector)).not.toMatch(/[+⌘⇧]/);
    }
  });

  test('AC-9.KB12 When the hint is aria-hidden, Then the button name is only its own text', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      '<button id="p2"><au-kbd keys="Mod+K" aria-hidden="true"></au-kbd> Open</button>',
    );
    await rendered(page);
    await expect.poll(() => accessibleName(page, '#p2'), POLL).toBe('Open');
  });

  test('AC-9.KB13 When the page forces the base to display inline, Then the names still hold a word boundary', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      `<style>au-kbd::part(base) { display: inline; }</style>
       <button id="p3"><au-kbd id="k3" keys="Shift+K" platform="other"></au-kbd></button>
       <button id="p4"><au-kbd id="k4" keys="Mod+K" platform="apple"></au-kbd></button>
       <button id="p5"><au-kbd id="k5" keys="Mod+Alt+K" platform="apple"></au-kbd></button>
       <button id="p6"><au-kbd id="k6" keys="Mod+Shift+P" platform="other"></au-kbd></button>`,
    );
    await rendered(page);
    for (const host of ['#k3', '#k4', '#k5', '#k6']) {
      expect(await shadowStyle(page, host, '[part="base"]', 'display'), `${host} base`).toBe(
        'inline',
      );
    }
    await expect.poll(() => accessibleName(page, '#p3'), POLL).toBe('Shift K');
    await expect.poll(() => accessibleName(page, '#p4'), POLL).toBe('Command K');
    await expect.poll(() => accessibleName(page, '#p5'), POLL).toBe('Command Option K');
    await expect.poll(() => accessibleName(page, '#p6'), POLL).toBe('Control Shift P');
  });
});

test.describe('Given au-kbd in the accessibility tree and axe', () => {
  test('AC-9.KB11 When the Variants story is read, Then axe has no serious violation, no kbd has an aria-label and separators and glyphs are ignored', async ({
    page,
    request,
  }) => {
    await openKbdStory(page, request, 'Variants');
    await frames(page, 2);
    await expect(page.locator('au-kbd')).not.toHaveCount(0);
    await rendered(page);

    expect(
      await page.evaluate(
        () =>
          Array.from(document.querySelectorAll('au-kbd')).filter((kbd) =>
            kbd.shadowRoot?.querySelector('kbd[aria-label], kbd[aria-labelledby]'),
          ).length,
      ),
    ).toBe(0);
    expect(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('au-kbd')).reduce(
          (total, kbd) =>
            total +
            (kbd.shadowRoot?.querySelectorAll('[part="separator"], [part="glyph"]').length ?? 0),
          0,
        ),
      ),
    ).toBeGreaterThan(0);

    for (const part of ['separator', 'glyph']) {
      const handles = await page.evaluateHandle((name) => {
        const found: Element[] = [];
        for (const kbd of Array.from(document.querySelectorAll('au-kbd'))) {
          found.push(...Array.from(kbd.shadowRoot?.querySelectorAll(`[part="${name}"]`) ?? []));
        }
        return found;
      }, part);
      const properties = await handles.getProperties();
      expect(properties.size, `${part} elements`).toBeGreaterThan(0);
      for (const property of properties.values()) {
        const element = property.asElement();
        if (!element) continue;
        const tree = await axSubtreeOf(page, element);
        expect(
          tree === null || flattenAxTree(tree).every((node) => node.ignored),
          `${part} subtree is ignored`,
        ).toBe(true);
      }
    }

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
        ['aria-prohibited-attr', 'aria-hidden-focus'].includes(violation.id),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-kbd platform detection in a browser', () => {
  const stubNavigator = (
    page: Page,
    platform: string,
    userAgentData: { platform: string } | undefined,
  ) =>
    page.addInitScript(
      ([platformValue, dataValue]) => {
        Object.defineProperty(navigator, 'platform', {
          get: () => platformValue,
          configurable: true,
        });
        Object.defineProperty(navigator, 'userAgentData', {
          get: () => dataValue ?? undefined,
          configurable: true,
        });
      },
      [platform, userAgentData] as const,
    );

  const firstKey = (page: Page) =>
    page.evaluate(() => {
      const root = document.querySelector('#k')?.shadowRoot;
      return {
        glyph: root?.querySelector('[part="key"]')?.textContent?.trim() ?? '',
        separator: (() => {
          const separator = root?.querySelector('[part="separator"]');
          if (!separator) return null;
          const { width, height } = separator.getBoundingClientRect();
          return { text: separator.textContent, visible: width > 0 && height > 0 };
        })(),
      };
    });

  test('AC-9.KB14 When navigator.platform is MacIntel and userAgentData is undefined, Then auto shows the command glyph', async ({
    page,
  }) => {
    await stubNavigator(page, 'MacIntel', undefined);
    await openModuleFixture(page, 'au-kbd', '<au-kbd id="k" keys="Mod+K"></au-kbd>');
    await rendered(page);
    const { glyph, separator } = await firstKey(page);
    expect(glyph).toContain('⌘');
    expect(separator).toBeNull();
  });

  test('AC-9.KB14 When navigator.platform is Win32, Then auto shows Ctrl and a visible plus separator', async ({
    page,
  }) => {
    await stubNavigator(page, 'Win32', undefined);
    await openModuleFixture(page, 'au-kbd', '<au-kbd id="k" keys="Mod+K"></au-kbd>');
    await rendered(page);
    const { glyph, separator } = await firstKey(page);
    expect(glyph).toContain('Ctrl');
    expect(separator).toEqual({ text: '+', visible: true });
  });

  test('AC-9.KB14 When userAgentData says macOS and navigator.platform says Win32, Then userAgentData wins', async ({
    page,
  }) => {
    await stubNavigator(page, 'Win32', { platform: 'macOS' });
    await openModuleFixture(page, 'au-kbd', '<au-kbd id="k" keys="Mod+K"></au-kbd>');
    await rendered(page);
    expect((await firstKey(page)).glyph).toContain('⌘');
  });
});

test.describe('Given au-kbd in every appearance', () => {
  for (const appearance of APPEARANCES) {
    test.describe(`in ${appearance.name}`, () => {
      test.use({ colorScheme: appearance.emulated });

      test(`AC-9.KB15 When the Variants story is shown in ${appearance.name}, Then axe color-contrast is clean, every key reaches 4.5:1 on an opaque background and the separator reaches 4.5:1 on the canvas`, async ({
        page,
        request,
      }) => {
        await openKbdStory(page, request, 'Variants');
        await applyAppearance(page, appearance);
        await paintThemedCanvas(page);
        await frames(page, 2);
        await rendered(page);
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
          const keys: Array<{ color: string; background: string }> = [];
          const separators: string[] = [];
          for (const kbd of Array.from(document.querySelectorAll('au-kbd'))) {
            for (const key of Array.from(kbd.shadowRoot?.querySelectorAll('[part="key"]') ?? [])) {
              const style = getComputedStyle(key);
              keys.push({ color: style.color, background: style.backgroundColor });
            }
            for (const separator of Array.from(
              kbd.shadowRoot?.querySelectorAll('[part="separator"]') ?? [],
            )) {
              separators.push(getComputedStyle(separator).color);
            }
          }
          return { canvas: probeColor('var(--aurora-color-canvas)'), keys, separators };
        });
        const canvas = composite(measured.canvas, [255, 255, 255, 1]);
        expect(measured.keys.length).toBeGreaterThan(0);
        expect(measured.separators.length).toBeGreaterThan(0);
        for (const key of measured.keys) {
          const background = channels(key.background);
          expect(background[3], `key background alpha (${key.background})`).toBe(1);
          expect(
            contrast(channels(key.color), background),
            `key text ${key.color}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
        for (const separator of measured.separators) {
          expect(
            contrast(channels(separator), canvas),
            `separator ${separator} on the canvas`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      });
    });
  }
});

test.describe('Given au-kbd under user preferences', () => {
  test('AC-9.KB16 When forced colors are active, Then each key has a CanvasText border and text and the hidden name stays hidden', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      'au-kbd',
      '<au-kbd id="k" keys="Mod+Shift+K" platform="apple"></au-kbd><au-kbd id="o" keys="Mod+K" platform="other"></au-kbd>',
    );
    await rendered(page);
    const canvasText = await probe(page, 'color', 'CanvasText');
    const canvasTextBorder = await probe(page, 'border', 'CanvasText');
    for (const host of ['#k', '#o']) {
      const keys = await page.evaluate(
        (selector) =>
          Array.from(
            document.querySelector(selector)?.shadowRoot?.querySelectorAll('[part="key"]') ?? [],
            (key) => {
              const style = getComputedStyle(key);
              return {
                width: parseFloat(style.borderTopWidth),
                border: style.borderTopColor,
                color: style.color,
              };
            },
          ),
        host,
      );
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) {
        expect(key.width, `${host} border width`).toBeGreaterThanOrEqual(1);
        expect(key.border, `${host} border color`).toBe(canvasTextBorder);
        expect(key.color, `${host} text color`).toBe(canvasText);
      }
      const hidden = await page.evaluate((selector) => {
        const name = document
          .querySelector(selector)
          ?.shadowRoot?.querySelector('.kbd__name') as HTMLElement;
        const { width, height } = name.getBoundingClientRect();
        return { width, height, clipPath: getComputedStyle(name).clipPath };
      }, host);
      expect(hidden.width).toBe(1);
      expect(hidden.height).toBe(1);
      expect(hidden.clipPath).not.toBe('none');
    }
    expect(await shadowStyle(page, '#o', '[part="separator"]', 'color')).toBe(canvasText);
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`AC-9.KB17 When reduced motion is ${reducedMotion}, Then no shadow element has a transition or an animation`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openModuleFixture(
        page,
        'au-kbd',
        '<au-kbd id="k" keys="Mod+Shift+K" platform="other"></au-kbd>',
      );
      await rendered(page);
      const computed = await page.evaluate(() =>
        Array.from(
          document.querySelector('#k')?.shadowRoot?.querySelectorAll('*') ?? [],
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

  test('AC-9.KB17 When a hint is empty between two words, Then the host is not displayed and takes no space', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-kbd', '<p>one<au-kbd id="e"></au-kbd>two</p>');
    await rendered(page);
    await expect
      .poll(() => page.evaluate(() => document.querySelector('#e')?.hasAttribute('empty')), POLL)
      .toBe(true);
    const box = await page.evaluate(() => {
      const host = document.querySelector('#e') as HTMLElement;
      const { width, height } = host.getBoundingClientRect();
      return { display: getComputedStyle(host).display, width, height };
    });
    expect(box).toEqual({ display: 'none', width: 0, height: 0 });
  });

  test('AC-9.KB18 When the paragraph is right to left, Then the keys stay left to right and the base is isolated', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      '<p dir="rtl">مفتاح <au-kbd id="k" keys="Ctrl+K" platform="other"></au-kbd> للبحث</p>',
    );
    await rendered(page);
    const ctrl = await rect(page, '#k', 'key', 0);
    const k = await rect(page, '#k', 'key', 1);
    expect(ctrl.center).toBeLessThan(k.center);
    expect(await shadowStyle(page, '#k', '[part="base"]', 'direction')).toBe('ltr');
    expect(await shadowStyle(page, '#k', '[part="base"]', 'unicode-bidi')).toBe('isolate');
  });
});

test.describe('Given au-kbd sizing and copying', () => {
  test('AC-9.KB19 When the parent is 32px, Then the base is 0.85 of it, and the hidden names are not selectable', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      '<div style="font-size: 32px"><p>Press <au-kbd id="k" keys="Mod+K" platform="apple"></au-kbd> now</p></div>',
    );
    await rendered(page);
    const size = parseFloat(await shadowStyle(page, '#k', '[part="base"]', 'font-size'));
    expect(Math.abs(size - 0.85 * 32)).toBeLessThanOrEqual(0.5);
    expect(await shadowStyle(page, '#k', '.kbd__name', 'user-select')).toBe('none');
  });
});

test.describe('Given au-kbd packaging', () => {
  test('AC-9.KB20 When only the au-kbd module is imported, Then au-icon is not defined and no live announcer exists', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      '<au-kbd id="k" keys="Mod+K" platform="apple"></au-kbd>',
    );
    await rendered(page);
    expect(
      await page.evaluate(() => ({
        kbd: customElements.get('au-kbd') !== undefined,
        icon: customElements.get('au-icon'),
        announcer: document.querySelector('[data-aurora-live-announcer]'),
      })),
    ).toEqual({ kbd: true, icon: undefined, announcer: null });
  });
});

test.describe('Given au-kbd and the keyboard', () => {
  test('AC-9.KB22 When Tab is pressed from the button before, Then focus lands on the button after and nothing in a hint is focusable', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-kbd',
      `<button id="before">Before</button>
       <p>Press <au-kbd id="a" keys="Mod+K" platform="apple"></au-kbd></p>
       <au-kbd id="b">Fn</au-kbd>
       <button id="after">After</button>`,
    );
    await rendered(page);
    await page.evaluate(() => {
      (window as unknown as { focused: string[] }).focused = [];
      document.addEventListener('focusin', () => {
        for (const kbd of Array.from(document.querySelectorAll('au-kbd'))) {
          if (kbd.matches(':focus-within')) {
            (window as unknown as { focused: string[] }).focused.push(kbd.id);
          }
        }
      });
    });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('after');
    expect(
      await page.evaluate(() => ({
        tabindex: Array.from(document.querySelectorAll('au-kbd')).flatMap((kbd) =>
          Array.from(kbd.shadowRoot?.querySelectorAll('[tabindex]') ?? [], (el) => el.localName),
        ),
        focusWithin: (window as unknown as { focused: string[] }).focused,
      })),
    ).toEqual({ tabindex: [], focusWithin: [] });
  });
});

test.describe('Given the au-kbd stories', () => {
  test('AC-9.KB21 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="single-key"]');
    for (const section of [
      'single-key',
      'combination',
      'platform',
      'symbols',
      'plus-key',
      'slotted',
      'in-text',
      'in-button',
      'in-menu',
      'localization',
      'native-kbd',
      'rtl',
      'theming',
    ]) {
      await expect(page.locator(`[data-section="${section}"]`)).toHaveCount(1);
    }

    // The trigger pattern (KD-D11): aria-hidden on the hint, aria-keyshortcuts on a native button or a menu item.
    expect(await page.locator('au-button[aria-keyshortcuts]').count()).toBe(0);
    const controls = await page.evaluate(() =>
      ['in-button', 'in-menu'].map((section) => {
        const control = document.querySelector(
          `[data-section="${section}"] [aria-keyshortcuts]`,
        ) as HTMLElement | null;
        const hint = control?.querySelector('au-kbd') as HTMLElement | null;
        return {
          section,
          control: control?.localName ?? null,
          hintHidden: hint?.getAttribute('aria-hidden') ?? null,
          hintPlatform: hint?.getAttribute('platform') ?? null,
          hintKeys: hint?.getAttribute('keys') ?? null,
          shortcuts: control?.getAttribute('aria-keyshortcuts') ?? null,
        };
      }),
    );
    expect(controls.map((entry) => [entry.section, entry.control, entry.hintHidden])).toEqual([
      ['in-button', 'button', 'true'],
      ['in-menu', 'au-menu-item', 'true'],
    ]);
    for (const entry of controls) {
      const modifier = entry.hintPlatform === 'apple' ? 'Meta' : 'Control';
      expect(entry.hintKeys, `${entry.section} hint keys`).toBe('Mod+K');
      expect(entry.shortcuts, `${entry.section} aria-keyshortcuts`).toContain(`${modifier}+K`);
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

  for (const name of ['Playground', 'Usage']) {
    test(`AC-9.KB11 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openKbdStory(page, request, name);
      await frames(page, 2);
      const results = await analyze(
        new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']),
      );
      expect(
        results.violations.filter((violation) =>
          ['critical', 'serious'].includes(violation.impact ?? ''),
        ),
      ).toEqual([]);
    });
  }
});
