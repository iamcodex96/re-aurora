import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { resolveStoryUrl } from './helpers/storybook';
import { ICONS } from '../../src/foundations/icons/icon.constants';

test.describe('Given au-icon', () => {
  test('When a registered Lucide icon is rendered, Then it exposes inline SVG and remains decorative by default', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Playground'));
    const icon = page.locator('au-icon[name="outline:search"]');
    await expect(icon).toBeVisible();
    await expect(icon.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(icon.locator('svg path, svg circle').first()).toBeVisible();
  });

  test('When an accessible label is provided, Then the icon is exposed as an image', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Accessible Icon'));
    await expect(page.getByRole('img', { name: 'Information' })).toBeVisible();
  });

  test('When composed inside au-button, Then the icon remains decorative and the button keeps its accessible name', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Composed With Button'));
    const button = page.getByRole('button', { name: 'Create project' });
    await expect(button).toBeVisible();

    // Slotted content remains a light-DOM child of the au-button host, not a descendant
    // of the native button inside au-button's Shadow Root.
    const iconHost = page.locator('au-button > au-icon').first();
    await expect(iconHost).toHaveAttribute('aria-hidden', 'true');
    await expect(iconHost.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('When the icon catalogue is rendered, Then every documented identifier has an SVG', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Catalogue'));
    const icons = page.locator('au-icon');
    const expectedCount = Object.keys(ICONS.outline).length;
    await expect(icons).toHaveCount(expectedCount);
    await expect(page.locator('au-icon svg')).toHaveCount(expectedCount);
  });

  test('When the icon playground is rendered, Then axe reports no serious accessibility violations', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Playground'));
    await expect(page.locator('au-icon')).toHaveCount(1);
    await expect(page.locator('au-icon svg')).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? '')))
      .toEqual([]);
  });
});
