import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const tokenStory = '/iframe.html?id=foundations-design-tokens--color-tokens&viewMode=story';

test.describe('Given the Aurora foundations Storybook story', () => {
  test('When the default theme loads, Then semantic tokens are available to consumers', async ({ page }) => {
    await page.goto(tokenStory);

    const surface = await page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
    );

    await expect(page.getByRole('heading', { name: 'Design tokens' })).toBeVisible();
    expect(surface).not.toBe('');
  });

  test('When a theme override is applied, Then inherited tokens change without component code', async ({ page }) => {
    await page.goto(tokenStory);

    const defaultSurface = await page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
    );

    await page.locator('html').evaluate((element) => {
      element.setAttribute('data-aurora-theme', 'glass');
    });

    const glassSurface = await page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
    );

    expect(glassSurface).not.toBe(defaultSurface);
  });

  test('When reduced motion is requested, Then motion duration tokens resolve to zero', async ({ page }) => {
    await page.goto(tokenStory);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    const duration = await page.locator('html').evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--aurora-motion-duration-long').trim(),
    );

    expect(duration).toBe('0ms');
  });

  test('When forced colors are active, Then semantic surface and text tokens use system colors', async ({ page }) => {
    await page.goto(tokenStory);
    await page.emulateMedia({ forcedColors: 'active' });

    const colors = await page.locator('html').evaluate((element) => {
      const styles = getComputedStyle(element);
      return {
        surface: styles.getPropertyValue('--aurora-color-surface').trim(),
        text: styles.getPropertyValue('--aurora-color-text').trim(),
      };
    });

    expect(colors).toEqual({ surface: 'Canvas', text: 'CanvasText' });
  });

  test('When the foundations story is rendered, Then axe reports no serious accessibility violations', async ({ page }) => {
    await page.goto(tokenStory);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const seriousViolations = results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );

    expect(seriousViolations).toEqual([]);
  });
});
