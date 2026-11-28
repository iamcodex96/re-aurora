import { expect, test, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';
import { resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const THEME_MODULE = '/dist/collection/foundations/themes/theme.js';
const STORAGE_KEY = 'aurora-theme';
const POLL = { timeout: 5000 };

declare global {
  interface Window {
    __firstFrameTheme?: string | null | 'unset';
  }
}

/** The computed `--aurora-color-canvas` of the document root. */
const canvas = (page: Page): Promise<string> =>
  page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--aurora-color-canvas').trim(),
  );

/** Calls an exported function of the theme module in the page. */
const callTheme = (page: Page, name: string, ...args: unknown[]): Promise<unknown> =>
  page.evaluate(
    async ([path, exportName, params]) => {
      const module = (await import(/* @vite-ignore */ path as string)) as Record<
        string,
        (...input: unknown[]) => unknown
      >;
      return module[exportName as string]?.(...(params as unknown[]));
    },
    [THEME_MODULE, name, args] as const,
  );

test.describe('Given the theme service on the document root (dark system preference)', () => {
  test.use({ colorScheme: 'dark' });

  test('AC-7.TH1 When default is applied on the root, Then the canvas is the light value, and after system it is the dark value again', async ({
    page,
  }) => {
    await openModuleFixture(page, THEME_MODULE, '<link rel="stylesheet" href="/dist/styles.css">');
    await expect.poll(() => canvas(page), POLL).not.toBe('');
    // No attribute and a dark system preference: the automatic dark rule applies.
    const dark = await canvas(page);
    await page.emulateMedia({ colorScheme: 'light' });
    const light = await canvas(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(dark).not.toBe(light);
    expect(await canvas(page)).toBe(dark);

    await callTheme(page, 'applyTheme', { theme: 'default' });
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-aurora-theme')),
    ).toBe('default');
    expect(await canvas(page)).toBe(light);

    await callTheme(page, 'applyTheme', { theme: 'system' });
    expect(
      await page.evaluate(() => document.documentElement.hasAttribute('data-aurora-theme')),
    ).toBe(false);
    expect(await canvas(page)).toBe(dark);
  });
});

test.describe('Given a theme switcher built on the service', () => {
  /**
   * A routed page, not Storybook: a head script records the theme at the first animation frame
   * (registered first, so the later restore script cannot make it tautological), and a
   * render-blocking module script restores the stored theme.
   */
  async function openSwitcher(page: Page): Promise<void> {
    await page.route('**/theme-fixture.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><head>
<script>window.__firstFrameTheme = 'unset'; requestAnimationFrame(function () { window.__firstFrameTheme = document.documentElement.getAttribute('data-aurora-theme'); });</script>
<script type="module" blocking="render">import { restoreTheme } from '${THEME_MODULE}'; restoreTheme({ storageKey: '${STORAGE_KEY}' });</script>
<link rel="stylesheet" href="/dist/styles.css">
</head><body>
<au-segmented-control id="switcher" aria-label="Theme" value="system">
  <au-segmented-option value="system" label="System"></au-segmented-option>
  <au-segmented-option value="light" label="Light"></au-segmented-option>
  <au-segmented-option value="dark" label="Dark"></au-segmented-option>
</au-segmented-control>
<script type="module">
import '/dist/components/au-segmented-control.js';
import '/dist/components/au-segmented-option.js';
import { applyTheme } from '${THEME_MODULE}';
const states = { system: { theme: 'system' }, light: { theme: 'default' }, dark: { theme: 'dark' } };
const switcher = document.getElementById('switcher');
switcher.addEventListener('change', () => applyTheme(states[switcher.value], { storageKey: '${STORAGE_KEY}' }));
</script></body></html>`,
      }),
    );
    await page.goto('/theme-fixture.html');
    await page.evaluate(() =>
      Promise.all(
        ['au-segmented-control', 'au-segmented-option'].map((name) =>
          customElements.whenDefined(name),
        ),
      ),
    );
    await page.evaluate((key) => {
      // The beforeEach of the criterion: no stored theme, no theme attributes.
      localStorage.clear();
      document.documentElement.removeAttribute('data-aurora-theme');
      document.documentElement.removeAttribute('data-aurora-color-scheme');
      return key;
    }, STORAGE_KEY);
  }

  test('AC-7.TH2 When the user selects dark and the page reloads, Then the dark canvas applies and the theme is restored before the first animation frame', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openSwitcher(page);
    const light = await canvas(page);
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await canvas(page);
    await page.emulateMedia({ colorScheme: 'light' });
    expect(dark).not.toBe(light);

    await page.locator('au-segmented-option[value="dark"]').click();

    await expect.poll(() => canvas(page), POLL).toBe(dark);
    expect(
      JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? 'null', STORAGE_KEY)),
    ).toEqual({ theme: 'dark', colorScheme: null });

    await page.reload();
    await page.waitForFunction(() => window.__firstFrameTheme !== 'unset');
    expect(await page.evaluate(() => window.__firstFrameTheme)).toBe('dark');
    expect(await canvas(page)).toBe(dark);

    // Light forces the light theme even under the dark system preference, and system follows it.
    await page.locator('au-segmented-option[value="light"]').click();
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => canvas(page), POLL).toBe(light);
    await page.locator('au-segmented-option[value="system"]').click();
    await expect.poll(() => canvas(page), POLL).toBe(dark);
  });

  test('AC-7.TH2 When the theme-switcher section of the Segmented Control Usage story selects glass, Then only the section wrapper is themed and localStorage is untouched', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Segmented Control', 'Usage'));
    await waitForStoryContent(page, '[data-section="theme-switcher"] au-segmented-control');
    const section = page.locator('[data-section="theme-switcher"]');
    const wrapper = section.locator('[data-theme-demo]');
    const rootTheme = () =>
      page.evaluate(() => document.documentElement.getAttribute('data-aurora-theme'));
    const storage = () => page.evaluate(() => JSON.stringify({ ...localStorage }));
    const rootBefore = await rootTheme();
    const storageBefore = await storage();
    expect(await wrapper.getAttribute('data-aurora-theme')).toBeNull();

    await section.locator('au-segmented-option[value="glass"]').click();

    await expect(wrapper).toHaveAttribute('data-aurora-theme', 'glass');
    expect(await rootTheme()).toBe(rootBefore);
    expect(await storage()).toBe(storageBefore);
    const canvasOf = (selector: string) =>
      page.evaluate(
        (css) =>
          getComputedStyle(document.querySelector(css) as Element)
            .getPropertyValue('--aurora-color-canvas')
            .trim(),
        selector,
      );
    // The wrapper took the glass canvas; the rest of the page did not.
    expect(await canvasOf('[data-section="theme-switcher"] [data-theme-demo]')).not.toBe(
      await canvasOf('[data-section="single"]'),
    );

    await section.locator('au-segmented-option[value="system"]').click();
    await expect(wrapper).not.toHaveAttribute('data-aurora-theme', /.+/);
  });
});
