import { expect, test, type Page } from '@playwright/test';
import { applyTheme, seriousAxeViolations, type ButtonTheme } from './helpers/button';
import { openStory, probeColor } from './helpers/overlay';

/**
 * The `warning` badge takes its text color from the theme (`--aurora-color-warning`), not from a
 * fixed amber, so it is readable on light and dark surfaces. Found by AC-L24 of the Storybook
 * landing (docs/specs/storybook-landing-v2.md): `#93620b` is 4.19:1 on a light surface and about
 * 2:1 on a dark one. `--aurora-badge-warning-color` stays the consumer override.
 */
interface Appearance extends ButtonTheme {
  /** The emulated `prefers-color-scheme` (the themes with no attribute follow the system). */
  emulated: 'light' | 'dark';
}

/** The four themes by two color schemes (landing spec, table 3.1). */
const APPEARANCES: readonly Appearance[] = [
  { name: 'default light', theme: null, scheme: null, emulated: 'light' },
  { name: 'default dark', theme: null, scheme: null, emulated: 'dark' },
  { name: 'dark', theme: 'dark', scheme: null, emulated: 'light' },
  { name: 'glass light', theme: 'glass', scheme: null, emulated: 'light' },
  { name: 'glass dark', theme: 'glass', scheme: 'dark', emulated: 'light' },
  { name: 'minimal light', theme: 'minimal', scheme: null, emulated: 'light' },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark', emulated: 'light' },
];

const WARNING_SOFT = 'au-badge[color="warning"][variant="soft"]';

/** A consumer page paints its own canvas; the Storybook body stays white in every theme. */
const paintThemedCanvas = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.body.style.background = 'var(--aurora-color-canvas)';
    document.body.style.color = 'var(--aurora-color-text)';
  });

const badgeColor = (page: Page, selector: string): Promise<string> =>
  page.evaluate(
    (host) =>
      getComputedStyle(
        document.querySelector(host)?.shadowRoot?.querySelector('[part="badge"]') as Element,
      ).color,
    selector,
  );

for (const appearance of APPEARANCES) {
  test.describe(`Given the warning badge in the ${appearance.name} appearance`, () => {
    test.use({ colorScheme: appearance.emulated });

    test('AC-BW1 When axe checks every warning badge (soft, solid, outline), Then there is no color-contrast violation', async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Data Display/Badge', 'Variants', WARNING_SOFT);
      await applyTheme(page, appearance);
      await paintThemedCanvas(page);
      await expect(page.locator('au-badge[color="warning"]')).toHaveCount(3);
      await expect
        .poll(async () =>
          (await seriousAxeViolations(page, 'au-badge[color="warning"]')).map((item) => item.id),
        )
        .toEqual([]);
    });

    test('AC-BW2 When a soft warning badge is read, Then its text color is the warning token', async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Data Display/Badge', 'Variants', WARNING_SOFT);
      await applyTheme(page, appearance);
      const token = await probeColor(page, 'color', 'var(--aurora-color-warning)');
      await expect.poll(() => badgeColor(page, WARNING_SOFT)).toBe(token);
    });
  });
}

test('AC-BW3 When --aurora-badge-warning-color is set on the badge, Then it overrides the text color', async ({
  page,
  request,
}) => {
  await openStory(page, request, 'Data Display/Badge', 'Variants', WARNING_SOFT);
  await page.evaluate((selector) => {
    (document.querySelector(selector) as HTMLElement).style.setProperty(
      '--aurora-badge-warning-color',
      'rgb(1, 2, 3)',
    );
  }, WARNING_SOFT);
  await expect.poll(() => badgeColor(page, WARNING_SOFT)).toBe('rgb(1, 2, 3)');
});
