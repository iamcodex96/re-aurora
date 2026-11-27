import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations, openStoryAt } from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = ['collapsible', 'open', 'non-collapsible', 'nested'] as const;

test.describe('Given the Navigation/Nav Group stories', () => {
  test('When the Storybook catalogue is read, Then au-nav-group has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Navigation/Nav Group')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-nav-group in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Nav Group', 'Usage'));
    await waitForStoryContent(page, `[data-section="${USAGE_SECTIONS[0]}"]`);

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    for (const section of USAGE_SECTIONS) {
      await expect(page.locator(`[data-section="${section}"] code`).first()).toBeVisible();
    }
  });
});

test.describe('Given the Navigation/Nav Group Playground and Variants', () => {
  test('When the Playground is rendered, Then one closed disclosure group sits in a named sidebar and toggles by its label', async ({
    page,
    request,
  }) => {
    await openStoryAt(page, request, 'Navigation/Nav Group', 'Playground', '#playground-group');

    await expect(page.getByRole('navigation', { name: 'Nav group playground' })).toHaveCount(1);
    await expect(page.locator('#playground-group')).not.toHaveAttribute('open', '');
    await page.getByText('Guides', { exact: true }).click();
    await expect(page.locator('#playground-group')).toHaveAttribute('open', '');
    await expectNoSeriousViolations(page);
  });

  test('When the Variants story is rendered, Then the closed, open and static groups show their state and axe is clean', async ({
    page,
    request,
  }) => {
    await openStoryAt(page, request, 'Navigation/Nav Group', 'Variants', '#open-group');

    await expect(page.locator('#closed-group')).not.toHaveAttribute('open', '');
    await expect(page.locator('#open-group')).toHaveAttribute('open', '');
    await expect(page.getByRole('group', { name: 'Static' })).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Open link' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Static link' })).toBeVisible();
    await expectNoSeriousViolations(page);
  });
});

test.describe('Given the Navigation/Nav Group Usage story', () => {
  test('When it is rendered, Then ids are unique, nested groups open around the current link and axe is clean', async ({
    page,
    request,
  }) => {
    await openStoryAt(
      page,
      request,
      'Navigation/Nav Group',
      'Usage',
      '[data-section="collapsible"] au-nav-group',
    );

    const ids = await page.locator('[id]').evaluateAll((elements) => elements.map((e) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
    await expect(page.locator('#open-group')).toHaveAttribute('open', '');
    await expect(page.locator('#collapsible-group')).not.toHaveAttribute('open', '');
    await expect(page.locator('#nested-outer')).toHaveAttribute('open', '');
    await expect(page.locator('#nested-inner')).toHaveAttribute('open', '');
    await expect(page.locator('#non-collapsible-group')).toHaveAttribute('non-collapsible', '');
    await expectNoSeriousViolations(page);
  });
});
