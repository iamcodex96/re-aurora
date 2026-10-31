import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

async function waitForFoundationTokens(page: import('@playwright/test').Page): Promise<void> {
  await expect.poll(async () => page.locator('html').evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
  ), {
    message: 'Aurora public styles.css must load semantic tokens into the Storybook preview document.',
  }).not.toBe('');
}

test.describe('Given the Aurora foundations Storybook story', () => {
  test('When the default theme loads, Then semantic tokens are available to consumers', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);

    const surface = await page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
    );

    expect(surface).not.toBe('');
  });

  test('When a theme override is applied, Then inherited tokens change without component code', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);

    const defaultSurface = await page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
    );
    expect(defaultSurface).not.toBe('');

    await page.locator('html').evaluate((element) => {
      element.setAttribute('data-aurora-theme', 'glass');
    });

    await expect.poll(() => page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
    )).not.toBe(defaultSurface);
  });

  test('When reduced motion is requested, Then motion duration tokens resolve to zero', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect.poll(() => page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-motion-duration-long').trim(),
    )).toBe('0ms');
  });

  test('When forced colors are active, Then semantic surface and text tokens use system colors', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);
    await page.emulateMedia({ forcedColors: 'active' });

    await expect.poll(() => page.locator('html').evaluate((element) => {
      const styles = getComputedStyle(element);
      return {
        surface: styles.getPropertyValue('--aurora-color-surface').trim(),
        text: styles.getPropertyValue('--aurora-color-text').trim(),
      };
    })).toEqual({ surface: 'Canvas', text: 'CanvasText' });
  });

  test('When the foundations story is rendered, Then axe reports no serious accessibility violations', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);
    await expect(page.getByRole('heading', { name: 'Design tokens' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const seriousViolations = results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );

    expect(seriousViolations).toEqual([]);
  });
});
