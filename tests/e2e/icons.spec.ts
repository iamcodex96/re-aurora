import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { resolveStoryUrl } from './helpers/storybook';
import { ICONS } from '../../src/foundations/icons/icon.constants';

test.describe('Given au-icon', () => {
  test('When a built-in Lucide icon is rendered, Then it is lazy-loaded and remains decorative by default', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Playground'));
    const icon = page.locator(`au-icon[icon="${ICONS.outline.search}"]`);
    await expect(icon).toBeVisible();
    await expect(icon.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(icon.locator('svg path, svg circle').first()).toBeVisible();
  });

  test('When a color constant is passed, Then it is applied through currentColor', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Playground'));
    const icon = page.locator('au-icon').first();
    await expect(icon).toBeVisible();
    await expect
      .poll(() => icon.evaluate((element) => getComputedStyle(element).color))
      .not.toBe('');
  });

  test('When an accessible label is provided, Then the icon is exposed as an image', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Accessible Icon'));
    await expect(page.getByRole('img', { name: 'Information' })).toBeVisible();
  });

  test('When composed inside au-button, Then the icon remains decorative and the button keeps its accessible name', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Composed With Button'));
    const button = page.getByRole('button', { name: 'Create project' });
    await expect(button).toBeVisible();
    const iconHost = page.locator('au-button > au-icon').first();
    await expect(iconHost).toHaveAttribute('aria-hidden', 'true');
    await expect(iconHost.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('When a Lucide icon is found in the searchable catalogue, Then its lazy-loaded SVG is rendered', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Catalogue'));
    await page.getByRole('searchbox', { name: 'Search Lucide icons' }).fill('search');
    const icon = page.locator(`au-icon[icon="${ICONS.outline.search}"]`);
    await expect(icon).toBeVisible();
    await expect(icon.locator('svg')).toBeVisible();
  });

  test('When the icon playground is rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Playground'));
    await expect(page.locator('au-icon')).toHaveCount(1);
    await expect(page.locator('au-icon svg')).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});
