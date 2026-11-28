import { expect, test } from '@playwright/test';
import { applyTheme, contrastRatio } from './helpers/button';
import { APPEARANCES, paintThemedCanvas } from './helpers/contrast';
import { openStory } from './helpers/overlay';
import { regionHandle } from './helpers/toast';

/**
 * The toast accent (the icon and the inline-start border) is non-text UI: 3:1 against the toast
 * surface (WCAG 1.4.11) in every theme. The `info` accent was the fixed `#2563a6`.
 */
for (const appearance of APPEARANCES) {
  test.describe(`Given one toast per variant in the ${appearance.name} appearance`, () => {
    test.use({ colorScheme: appearance.emulated });

    test('AC-CS3 When the accent of each toast is measured against its surface, Then it is at least 3:1', async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Feedback/Toast', 'Variants', 'body');
      await expect.poll(async () => (await regionHandle(page)) !== null).toBe(true);
      await applyTheme(page, appearance);
      await paintThemedCanvas(page);
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              (document as unknown as Record<symbol, HTMLElement>)[
                Symbol.for('@re-code/aurora/toast-region')
              ]?.shadowRoot?.querySelectorAll('au-toast').length,
          ),
        )
        .toBe(4);
      const pairs = await page.evaluate(() => {
        const region = (document as unknown as Record<symbol, HTMLElement>)[
          Symbol.for('@re-code/aurora/toast-region')
        ];
        return Array.from(region?.shadowRoot?.querySelectorAll('au-toast') ?? []).map((toast) => {
          const box = getComputedStyle(toast.shadowRoot?.querySelector('.toast') as Element);
          return { accent: box.borderInlineStartColor, surface: box.backgroundColor };
        });
      });
      for (const { accent, surface } of pairs) {
        expect(contrastRatio(accent, surface)).toBeGreaterThanOrEqual(3);
      }
    });
  });
}
