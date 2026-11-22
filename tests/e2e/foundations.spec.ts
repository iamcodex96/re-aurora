import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

async function waitForFoundationTokens(page: import('@playwright/test').Page): Promise<void> {
  await expect
    .poll(
      async () =>
        page
          .locator('html')
          .evaluate((element) =>
            getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
          ),
      {
        message:
          'Aurora public styles.css must load semantic tokens into the Storybook preview document.',
      },
    )
    .not.toBe('');
}

async function expectDescriptionsBelowHeadings(
  page: import('@playwright/test').Page,
  headingSelector: string,
  descriptionSelector: string,
): Promise<void> {
  const headings = page.locator(headingSelector);
  const descriptions = page.locator(descriptionSelector);
  const headingCount = await headings.count();

  expect(headingCount).toBeGreaterThan(0);
  await expect(descriptions).toHaveCount(headingCount);

  for (let index = 0; index < headingCount; index += 1) {
    const heading = await headings.nth(index).boundingBox();
    const description = await descriptions.nth(index).boundingBox();

    expect(heading, `Expected a visible heading at index ${index}`).not.toBeNull();
    expect(description, `Expected a visible description at index ${index}`).not.toBeNull();
    expect(description!.y).toBeGreaterThanOrEqual(heading!.y + heading!.height - 1);
  }
}

test.describe('Given the Aurora foundations Storybook story', () => {
  test('When the default theme loads, Then semantic tokens are available to consumers', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);

    const surface = await page
      .locator('html')
      .evaluate((element) =>
        getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
      );

    expect(surface).not.toBe('');
  });

  test('When a theme override is applied, Then inherited tokens change without component code', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);

    const defaultSurface = await page
      .locator('html')
      .evaluate((element) =>
        getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
      );
    expect(defaultSurface).not.toBe('');

    await page.locator('html').evaluate((element) => {
      element.setAttribute('data-aurora-theme', 'glass');
    });

    await expect
      .poll(() =>
        page
          .locator('html')
          .evaluate((element) =>
            getComputedStyle(element).getPropertyValue('--aurora-color-surface').trim(),
          ),
      )
      .not.toBe(defaultSurface);
  });

  test('When reduced motion is requested, Then motion duration tokens resolve to zero', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect
      .poll(() =>
        page
          .locator('html')
          .evaluate((element) =>
            getComputedStyle(element).getPropertyValue('--aurora-motion-duration-long').trim(),
          ),
      )
      .toBe('0ms');
  });

  test('When forced colors are active, Then semantic surface and text tokens use system colors', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Design tokens', 'Color Tokens'));
    await waitForStoryContent(page, '.storybook-foundation');
    await waitForFoundationTokens(page);
    await page.emulateMedia({ forcedColors: 'active' });

    await expect
      .poll(() =>
        page.locator('html').evaluate((element) => {
          const styles = getComputedStyle(element);
          return {
            surface: styles.getPropertyValue('--aurora-color-surface').trim(),
            text: styles.getPropertyValue('--aurora-color-text').trim(),
          };
        }),
      )
      .toEqual({ surface: 'Canvas', text: 'CanvasText' });
  });

  test('When the foundations story is rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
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

test.describe('Given the shared constants catalogue', () => {
  test('When core scales are opened, Then size and spacing families are represented', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Constants', 'Core Scales'));
    await waitForStoryContent(page, '.constant-page');
    await expect(
      page.getByRole('heading', { name: 'One vocabulary. Consistent interfaces.' }),
    ).toBeVisible();
    await expect(page.locator('.constant-size-comparison au-button')).toHaveCount(3);
    await expect(page.locator('.constant-size-comparison au-badge')).toHaveCount(2);
    await expect(page.locator('.constant-spacing-reference-item')).toHaveCount(6);
    await expect(page.locator('.constant-spacing-preview--padding')).toHaveCount(1);
    await expect(page.locator('.constant-spacing-preview--margin')).toHaveCount(1);
    await expect(page.locator('.constant-spacing-preview--gap')).toHaveCount(1);

    for (const selector of ['.constant-spacing-reference-grid', '.constant-spacing-demos']) {
      const columnCount = await page
        .locator(selector)
        .evaluate(
          (element) =>
            getComputedStyle(element).gridTemplateColumns.split(' ').filter(Boolean).length,
        );
      expect(columnCount).toBeLessThanOrEqual(3);
    }
    await expect(page.locator('.constant-three-grid au-card')).toHaveCount(3);
    await expect(
      page.locator('.constant-three-grid > au-card > .constant-preset-list au-badge'),
    ).toHaveCount(7 + 8 + 7);
    await expect(page.locator('.constant-three-grid au-badge[color="primary"]')).toHaveCount(3);
    await expect(page.locator('.constant-preset-list')).toHaveCount(3);
  });

  test('When layout constants are opened, Then alignment, justification, orientation and placement are visible', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Constants', 'Layout'));
    await waitForStoryContent(page, '.constant-page');
    await expect(page.locator('.constant-align-demo')).toHaveCount(5);
    await expect(page.locator('.constant-justify-demo')).toHaveCount(6);
    await expect(page.locator('.constant-orientation-demo')).toHaveCount(2);
    await expect(page.locator('.constant-placement-stage')).toHaveCount(4);
    await expectDescriptionsBelowHeadings(
      page,
      '.constant-section__heading h2',
      '.constant-section__heading p',
    );
  });

  test('When appearance constants are opened, Then colors, radius and elevation are represented', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Constants', 'Appearance'));
    await waitForStoryContent(page, '.constant-page');
    await expect(page.locator('.constant-color-item')).toHaveCount(12);
    await expect(page.locator('.constant-shape-item')).toHaveCount(6);
    await expect(page.locator('.constant-elevation-item')).toHaveCount(4);
    await expect(page.locator('au-badge[color="secondary"]')).toBeVisible();

    const primaryColor = page.locator('.constant-color-item').filter({ hasText: 'COLORS.primary' });
    await expect(primaryColor.locator('au-badge[color="primary"]')).toContainText('Badge primary');
    await expect(primaryColor).toContainText('Component intent: COLOR.primary');
  });
});

test.describe('Given the typography foundations catalogue', () => {
  test('When a typography section is opened, Then its title and description precede the specimens', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Typography', 'Typography Scale'));
    await waitForStoryContent(page, '.storybook-typography');
    await expectDescriptionsBelowHeadings(
      page,
      '.type-section__heading h2',
      '.type-section__heading p',
    );
    await expect(page.locator('.type-role-grid')).toBeVisible();
  });
});

test.describe('Given the responsive foundations catalogue', () => {
  test('When the viewport crosses Bootstrap breakpoints, Then mobile-first utilities update the layout', async ({
    page,
    request,
  }) => {
    await page.goto(
      await resolveStoryUrl(request, 'Foundations/Responsive', 'Breakpoint Catalogue'),
    );
    await waitForStoryContent(page, '.responsive-story');
    await expectDescriptionsBelowHeadings(
      page,
      '.responsive-story__section-heading h2',
      '.responsive-story__section-heading > p',
    );
    await expect(page.locator('.responsive-story__utility-card')).toHaveCount(10);
    await expect(page.locator('.responsive-story__spacing-object.p-6')).toBeVisible();
    await expect(page.locator('.responsive-story__spacing-object.pl-2')).toBeVisible();
    await expect(page.locator('.responsive-story__spacing-object.px-10')).toBeVisible();
    await expect(page.locator('.responsive-story__spacing-object.mx-auto')).toBeVisible();
    await expect(page.locator('.responsive-story__gap-preview.gap-3')).toBeVisible();

    const utilityGridColumns = async () =>
      Promise.all(
        (await page.locator('.responsive-story__utility-grid').all()).map((grid) =>
          grid.evaluate(
            (element) =>
              getComputedStyle(element).gridTemplateColumns.split(' ').filter(Boolean).length,
          ),
        ),
      );
    expect(await utilityGridColumns()).toEqual([3, 3]);

    const paddingAll = await page
      .locator('.responsive-story__spacing-object.p-6')
      .evaluate((element) => getComputedStyle(element).paddingTop);
    expect(paddingAll).toBe('56px');
    const paddingLeft = await page
      .locator('.responsive-story__spacing-object.pl-2')
      .evaluate((element) => getComputedStyle(element).paddingLeft);
    expect(paddingLeft).toBe('8px');
    const paddingInline = await page
      .locator('.responsive-story__spacing-object.px-10')
      .evaluate((element) => getComputedStyle(element).paddingInlineStart);
    expect(paddingInline).toBe('88px');
    const gapSize = await page
      .locator('.responsive-story__gap-preview.gap-3')
      .evaluate((element) => getComputedStyle(element).gap);
    expect(gapSize).toBe('16px');

    await page.setViewportSize({ width: 390, height: 844 });
    expect(await utilityGridColumns()).toEqual([1, 1]);
    await expect(page.locator('.responsive-story__position-demo')).toHaveCSS('position', 'static');
    await expect(page.locator('.responsive-story__position-marker')).toHaveCSS(
      'position',
      'static',
    );
    await expect(page.locator('[data-responsive="compact"]')).toBeVisible();
    await expect(page.locator('[data-responsive="medium"]')).toBeHidden();
    await expect(page.locator('[data-responsive="wide"]')).toBeHidden();

    const mobileWidth = await page
      .locator('[data-responsive-grid-cell]')
      .first()
      .evaluate((element) => element.getBoundingClientRect().width);
    const mobileRowWidth = await page.locator('.responsive-story__section .row').boundingBox();
    expect(mobileRowWidth).not.toBeNull();
    expect(mobileWidth / mobileRowWidth!.width).toBeCloseTo(1, 1);

    await page.setViewportSize({ width: 800, height: 844 });
    await expect(page.locator('[data-responsive="compact"]')).toBeHidden();
    await expect(page.locator('[data-responsive="medium"]')).toBeVisible();
    await expect(page.locator('[data-responsive="wide"]')).toBeHidden();
    expect(await utilityGridColumns()).toEqual([2, 2]);
    const mediumResponsiveWidth = await page
      .locator('.responsive-story__responsive-block')
      .evaluate((element) => {
        const parent = element.parentElement;
        if (!parent) return 0;
        const parentStyle = getComputedStyle(parent);
        const parentBox = parent.getBoundingClientRect();
        const horizontalInsets = [
          parentStyle.paddingLeft,
          parentStyle.paddingRight,
          parentStyle.borderLeftWidth,
          parentStyle.borderRightWidth,
        ].reduce((total, value) => total + Number.parseFloat(value), 0);
        return element.getBoundingClientRect().width / (parentBox.width - horizontalInsets);
      });
    expect(mediumResponsiveWidth).toBeCloseTo(0.5, 1);
    await expect(page.locator('.responsive-story__responsive-text')).toHaveCSS(
      'text-align',
      'start',
    );
    await expect(page.locator('.responsive-story__flex-preview span').first()).toHaveCSS(
      'flex-grow',
      '1',
    );

    const mediumPadding = await page
      .locator('.responsive-story__spacing-demo')
      .evaluate((element) => getComputedStyle(element).paddingInlineStart);
    expect(mediumPadding).toBe('56px');

    await page.setViewportSize({ width: 1100, height: 844 });
    await expect(page.locator('[data-responsive="medium"]')).toBeHidden();
    await expect(page.locator('[data-responsive="wide"]')).toBeVisible();
    expect(await utilityGridColumns()).toEqual([3, 3]);
    await expect(page.locator('.responsive-story__responsive-text')).toHaveCSS(
      'text-align',
      'center',
    );
    await expect(page.locator('.responsive-story__position-demo')).toHaveCSS(
      'position',
      'relative',
    );
    await expect(page.locator('.responsive-story__position-marker')).toHaveCSS(
      'position',
      'absolute',
    );

    const widePadding = await page
      .locator('.responsive-story__spacing-demo')
      .evaluate((element) => getComputedStyle(element).paddingInlineStart);
    expect(widePadding).toBe('88px');

    const wideCell = await page
      .locator('[data-responsive-grid-cell]')
      .first()
      .evaluate((element) => element.getBoundingClientRect().width);
    const wideRowWidth = await page.locator('.responsive-story__section .row').boundingBox();
    expect(wideRowWidth).not.toBeNull();
    expect(wideCell / wideRowWidth!.width).toBeCloseTo(1 / 3, 1);
  });

  test('When responsive foundations are rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
    await page.goto(
      await resolveStoryUrl(request, 'Foundations/Responsive', 'Breakpoint Catalogue'),
    );
    await waitForStoryContent(page, '.responsive-story');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const seriousViolations = results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );

    expect(seriousViolations).toEqual([]);
  });
});
