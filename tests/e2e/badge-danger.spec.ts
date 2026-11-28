import { expect, test } from '@playwright/test';
import { applyTheme } from './helpers/button';
import { APPEARANCES, contrastFailures, paintThemedCanvas } from './helpers/contrast';
import { openStory, probeColor } from './helpers/overlay';

/**
 * The `danger` badge takes its text color from the theme (`--aurora-color-danger`), like the
 * `warning` badge (badge-warning.spec.ts). It used the fixed `#a63838`: about 2.1:1 on a dark
 * surface. `--aurora-badge-danger-color` stays the consumer override.
 */
const DANGER_SOFT = 'au-badge[color="danger"][variant="soft"]';

const badgeColor = (page: import('@playwright/test').Page, selector: string): Promise<string> =>
  page.evaluate(
    (host) =>
      getComputedStyle(
        document.querySelector(host)?.shadowRoot?.querySelector('[part="badge"]') as Element,
      ).color,
    selector,
  );

for (const appearance of APPEARANCES) {
  test.describe(`Given the danger badge in the ${appearance.name} appearance`, () => {
    test.use({ colorScheme: appearance.emulated });

    test('AC-CS2a When axe checks every danger badge (soft, solid, outline), Then there is no color-contrast failure', async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Data Display/Badge', 'Variants', DANGER_SOFT);
      await applyTheme(page, appearance);
      await paintThemedCanvas(page);
      await expect(page.locator('au-badge[color="danger"]')).toHaveCount(3);
      await expect.poll(() => contrastFailures(page, 'au-badge[color="danger"]')).toEqual([]);
    });

    test('AC-CS2b When a soft danger badge is read, Then its text color is the danger token', async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Data Display/Badge', 'Variants', DANGER_SOFT);
      await applyTheme(page, appearance);
      const token = await probeColor(page, 'color', 'var(--aurora-color-danger)');
      await expect.poll(() => badgeColor(page, DANGER_SOFT)).toBe(token);
    });
  });
}

test('AC-CS2c When --aurora-badge-danger-color is set on the badge, Then it overrides the text color', async ({
  page,
  request,
}) => {
  await openStory(page, request, 'Data Display/Badge', 'Variants', DANGER_SOFT);
  await page.evaluate((selector) => {
    (document.querySelector(selector) as HTMLElement).style.setProperty(
      '--aurora-badge-danger-color',
      'rgb(1, 2, 3)',
    );
  }, DANGER_SOFT);
  await expect.poll(() => badgeColor(page, DANGER_SOFT)).toBe('rgb(1, 2, 3)');
});
