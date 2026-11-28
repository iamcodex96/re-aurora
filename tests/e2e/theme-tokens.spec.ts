import { expect, test, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';

/**
 * Phase 5 Step 8, section 5 (TK-D3, TK-D4): the alias properties (`--aurora-focus-ring-color`,
 * `--aurora-elevation-*`, `--aurora-color-code-*`) are redeclared at every theme root, so they follow
 * a subtree theme instead of keeping the value of `:root`; and the glass dark theme has a focus color
 * that contrasts with its canvas.
 *
 * The fixture is a consumer page (module fixture): the global stylesheet plus both opt-in themes, no
 * Storybook decorator, so `:root` carries no theme attribute until a test applies one.
 */
const THEME_MODULE = '/dist/collection/foundations/themes/theme.js';
const STYLES =
  '<link rel="stylesheet" href="/dist/styles.css">' +
  '<link rel="stylesheet" href="/dist/themes/glass.css">' +
  '<link rel="stylesheet" href="/dist/themes/minimal.css">';

const VARIANTS = [
  { name: 'default', theme: 'default', colorScheme: null },
  { name: 'dark', theme: 'dark', colorScheme: null },
  { name: 'glass', theme: 'glass', colorScheme: null },
  { name: 'glass dark', theme: 'glass', colorScheme: 'dark' },
  { name: 'minimal', theme: 'minimal', colorScheme: null },
  { name: 'minimal dark', theme: 'minimal', colorScheme: 'dark' },
] as const;

type ThemeInput = { theme: string; colorScheme?: string | null };

/** Apply a theme through the theme service on the element matching `selector` (the root by default). */
const applyOn = (page: Page, input: ThemeInput, selector?: string): Promise<void> =>
  page.evaluate(
    async ([path, themeInput, targetSelector]) => {
      const module = (await import(/* @vite-ignore */ path as string)) as {
        applyTheme: (input: unknown, options?: { target?: Element }) => void;
      };
      const target = targetSelector
        ? (document.querySelector(targetSelector as string) as Element)
        : undefined;
      module.applyTheme(themeInput, target ? { target } : undefined);
    },
    [THEME_MODULE, input, selector ?? ''] as const,
  );

/** A computed custom property of the element matching `selector`. */
const property = (page: Page, selector: string, name: string): Promise<string> =>
  page.evaluate(
    ([target, prop]) =>
      getComputedStyle(document.querySelector(target as string) as Element)
        .getPropertyValue(prop as string)
        .trim(),
    [selector, name] as const,
  );

async function open(page: Page): Promise<void> {
  await openModuleFixture(
    page,
    THEME_MODULE,
    `${STYLES}<div id="light"><div id="dark">dark</div><div id="glass">glass</div></div>`,
  );
}

test.describe('Given a light page with themed subtrees', () => {
  test('AC-8.TK3 When a dark subtree is read, Then the focus ring and code surface follow the dark values, and a glass subtree has the glass overlay elevation', async ({
    page,
  }) => {
    await open(page);
    await applyOn(page, { theme: 'dark' }, '#dark');
    await applyOn(page, { theme: 'glass' }, '#glass');

    // The subtree has its own `--aurora-color-focus`; the alias must be resolved there, not on :root.
    expect(await property(page, '#dark', '--aurora-color-focus')).toBe('#b6c7ff');
    expect(await property(page, '#dark', '--aurora-focus-ring-color')).toBe('#b6c7ff');
    expect(await property(page, '#light', '--aurora-focus-ring-color')).toBe('#2458c6');

    const darkCanvas = await property(page, '#dark', '--aurora-color-canvas');
    expect(darkCanvas).toBe('#111723');
    expect(await property(page, '#dark', '--aurora-color-code-surface')).toBe(darkCanvas);
    expect(await property(page, '#light', '--aurora-color-code-surface')).not.toBe(darkCanvas);

    const glassLarge = await property(page, '#glass', '--aurora-shadow-lg');
    expect(glassLarge).toContain('0 24px 64px rgb(30 41 59 / 26%)');
    expect(glassLarge).toContain('inset');
    expect(await property(page, '#glass', '--aurora-elevation-overlay')).toBe(glassLarge);
    expect(await property(page, '#light', '--aurora-elevation-overlay')).not.toBe(glassLarge);
  });
});

test.describe('Given the glass theme in the dark color scheme', () => {
  test('AC-8.TK4 When the computed focus color is read, Then it is #b6c7ff with at least 3:1 against the canvas and the muted surface', async ({
    page,
  }) => {
    await open(page);
    await applyOn(page, { theme: 'glass', colorScheme: 'dark' });

    expect(await property(page, ':root', '--aurora-color-focus')).toBe('#b6c7ff');

    // Resolve the colors through a probe so every token is an rgb() triple, then compute the WCAG ratio.
    const ratios = await page.evaluate(() => {
      const probe = document.createElement('span');
      document.body.append(probe);
      type Rgb = [number, number, number];
      const rgb = (token: string): Rgb => {
        probe.style.color = `var(${token})`;
        const [r = 0, g = 0, b = 0] = (
          getComputedStyle(probe).color.match(/\d+(\.\d+)?/g) ?? []
        ).map(Number);
        return [r, g, b];
      };
      const luminance = ([r, g, b]: Rgb): number => {
        const channel = (value: number): number => {
          const unit = value / 255;
          return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
      };
      const contrast = (first: Rgb, second: Rgb): number => {
        const one = luminance(first);
        const two = luminance(second);
        return (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05);
      };
      const focus = rgb('--aurora-color-focus');
      const result = {
        canvas: contrast(focus, rgb('--aurora-color-canvas')),
        muted: contrast(focus, rgb('--aurora-color-surface-muted')),
      };
      probe.remove();
      return result;
    });
    expect(ratios.canvas).toBeGreaterThanOrEqual(3);
    expect(ratios.muted).toBeGreaterThanOrEqual(3);
  });
});

test.describe('Given each of the six theme variants on the root', () => {
  for (const variant of VARIANTS) {
    test(`AC-8.TK5 When the ${variant.name} variant is applied, Then each elevation alias equals its shadow token`, async ({
      page,
    }) => {
      await open(page);
      await applyOn(page, { theme: variant.theme, colorScheme: variant.colorScheme });

      for (const [role, shadow] of [
        ['raised', 'sm'],
        ['floating', 'md'],
        ['overlay', 'lg'],
      ] as const) {
        const value = await property(page, ':root', `--aurora-shadow-${shadow}`);
        expect(value).not.toBe('');
        expect(await property(page, ':root', `--aurora-elevation-${role}`)).toBe(value);
      }
    });
  }

  test('AC-8.TK5 When the minimal theme is applied, Then the three elevations compute to none', async ({
    page,
  }) => {
    await open(page);
    await applyOn(page, { theme: 'minimal' });
    for (const role of ['raised', 'floating', 'overlay']) {
      expect(await property(page, ':root', `--aurora-elevation-${role}`)).toBe('none');
    }
  });

  test('AC-8.TK5 When forced colors are emulated, Then the focus ring color in a dark subtree is the system Highlight color', async ({
    page,
  }) => {
    await open(page);
    await applyOn(page, { theme: 'dark' }, '#dark');
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await property(page, '#dark', '--aurora-focus-ring-color')).toBe('Highlight');
  });
});
