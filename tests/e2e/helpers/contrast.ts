import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { ButtonTheme } from './button';

/** A theme and color scheme, plus the `prefers-color-scheme` the theme follows when it has none. */
export interface Appearance extends ButtonTheme {
  /** The emulated `prefers-color-scheme` (the themes with no attribute follow the system). */
  emulated: 'light' | 'dark';
}

/** The four themes by two color schemes (landing spec, table 3.1). */
export const APPEARANCES: readonly Appearance[] = [
  { name: 'default light', theme: null, scheme: null, emulated: 'light' },
  { name: 'default dark', theme: null, scheme: null, emulated: 'dark' },
  { name: 'dark', theme: 'dark', scheme: null, emulated: 'light' },
  { name: 'glass light', theme: 'glass', scheme: null, emulated: 'light' },
  { name: 'glass dark', theme: 'glass', scheme: 'dark', emulated: 'light' },
  { name: 'minimal light', theme: 'minimal', scheme: null, emulated: 'light' },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark', emulated: 'light' },
];

/** A consumer page paints its own canvas; the Storybook body stays white in every theme. */
export const paintThemedCanvas = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.body.style.background = 'var(--aurora-color-canvas)';
    document.body.style.color = 'var(--aurora-color-text)';
  });

/** The nodes axe reports for the `color-contrast` rule only, as `selector: message` lines. */
export async function contrastFailures(page: Page, include?: string): Promise<string[]> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      let builder = new AxeBuilder({ page }).withRules(['color-contrast']);
      if (include) builder = builder.include(include);
      const results = await builder.analyze();
      return results.violations.flatMap((violation) =>
        violation.nodes.map(
          (node) => `${node.target.join(' >> ')}: ${node.any[0]?.message ?? violation.help}`,
        ),
      );
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('Axe is already running')) throw error;
      await page.waitForTimeout(500);
    }
  }
}
