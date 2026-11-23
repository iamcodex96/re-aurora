import { expect, test } from '@playwright/test';
import {
  DANGER_THEMES,
  applyTheme,
  contrastRatio,
  innerStyle,
  seriousAxeViolations,
} from './helpers/button';
import { openStory, probeColor } from './helpers/overlay';

const TITLE = 'Actions/Button';

test.describe('au-button danger contrast', () => {
  for (const theme of DANGER_THEMES) {
    test(`AC-5.D1 When the Variants story renders in the ${theme.name} theme, Then the danger button has at least 4.5:1 contrast, also on hover`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, TITLE, 'Variants', 'au-button[variant="danger"]');
      await applyTheme(page, theme);
      const danger = 'au-button[variant="danger"]';

      const ratio = async (): Promise<number> =>
        contrastRatio(
          await innerStyle(page, danger, 'color'),
          await innerStyle(page, danger, 'background-color'),
        );
      // Poll: colors transition after a theme switch.
      await expect.poll(ratio).toBeGreaterThanOrEqual(4.5);

      await page.locator(danger).hover();
      await expect.poll(ratio).toBeGreaterThanOrEqual(4.5);
      await page.mouse.move(0, 0);

      await expect
        .poll(async () => (await seriousAxeViolations(page, danger)).map((item) => item.id))
        .toEqual([]);
    });
  }

  test('AC-5.D1 When the Variants story renders in the default theme, Then the other variants keep their text colors', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Variants', 'au-button[variant="danger"]');
    const expected: Record<string, string> = {
      primary: 'var(--aurora-color-primary-contrast)',
      secondary: 'var(--aurora-color-text)',
      outline: 'var(--aurora-color-primary)',
      ghost: 'var(--aurora-color-primary)',
    };

    for (const [variant, token] of Object.entries(expected)) {
      expect(await innerStyle(page, `au-button[variant="${variant}"]`, 'color')).toBe(
        await probeColor(page, 'color', token),
      );
    }
  });
});
