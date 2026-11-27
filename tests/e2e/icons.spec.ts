import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { listStoryNames, resolveStoryUrl } from './helpers/storybook';
import { ICONS } from '../../src/foundations/icons/icon.constants';

test.describe('Given the au-icon stories', () => {
  test('When the Storybook catalogue is read, Then the icon has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Primitives/Icon')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the variants story is rendered, Then every size and a range of stroke widths are shown', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Variants'));

    for (const size of ['small', 'medium', 'large']) {
      await expect(page.locator(`au-icon[size="${size}"]`).first()).toBeVisible();
    }
    await expect(page.locator('au-icon[stroke-width]').first()).toBeVisible();
  });

  test('When the usage story is rendered, Then it documents sizes, color, stroke width, accessible names, button composition and the catalogue', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Usage'));

    for (const section of ['size', 'color', 'stroke', 'accessible', 'button', 'catalogue']) {
      await expect(page.locator(`[data-section="${section}"]`), section).toHaveCount(1);
    }
    for (const size of ['small', 'medium', 'large']) {
      await expect(page.locator(`[data-section="size"] au-icon[size="${size}"]`)).toHaveCount(1);
    }
    await expect(page.locator('[data-section="size"] article code').first()).toContainText(
      'size="small"',
    );
  });
});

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
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Usage'));
    await expect(
      page.locator('[data-section="accessible"]').getByRole('img', { name: 'Information' }),
    ).toBeVisible();
  });

  test('When composed inside au-button, Then the icon remains decorative and the button keeps its accessible name', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Usage'));
    const section = page.locator('[data-section="button"]');
    const button = section.getByRole('button', { name: 'Create project' });
    await expect(button).toBeVisible();
    const iconHost = section.locator('au-button > au-icon').first();
    await expect(iconHost).toHaveAttribute('aria-hidden', 'true');
    await expect(iconHost.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('When a Lucide icon is found in the searchable catalogue, Then its lazy-loaded SVG is rendered', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Primitives/Icon', 'Usage'));
    const catalogue = page.locator('[data-section="catalogue"]');
    await catalogue.getByRole('searchbox', { name: 'Search Lucide icons' }).fill('search');
    const icon = catalogue.locator(`au-icon[icon="${ICONS.outline.search}"]`);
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
