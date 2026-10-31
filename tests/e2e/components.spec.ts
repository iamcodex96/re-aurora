
test.describe('Given the Storybook catalogue', () => {
  test('When Storybook starts, Then both component stories are indexed', async ({ request }) => {
    const response = await request.get('/index.json');
    expect(response.ok()).toBeTruthy();

    const index = (await response.json()) as {
      entries?: Record<string, { title?: string; name?: string }>;
    };
    const storyIds = Object.keys(index.entries ?? {});

    expect(storyIds).toContain('actions-button-playground');
    expect(storyIds).toContain('forms-label-associated-control');
  });
});

import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const buttonStory = '/iframe.html?id=actions-button-playground&viewMode=story';
const buttonStatesStory = '/iframe.html?id=actions-button-states&viewMode=story';
const labelStory = '/iframe.html?id=forms-label-associated-control&viewMode=story';

test.describe('Given au-button', () => {
  test('When rendered, Then it exposes a native accessible button with a safe default type', async ({ page }) => {
    await page.goto(buttonStory);

    const button = page.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('type', 'button');
  });

  test('When loading is active, Then the button is unavailable and keeps its accessible name', async ({ page }) => {
    await page.goto(buttonStatesStory);

    const button = page.getByRole('button', { name: 'Saving changes' });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
  });

  test('When a project overrides a component token, Then the native button consumes it inside Shadow DOM', async ({ page }) => {
    await page.goto(buttonStory);
    await page.locator('html').evaluate((element) => {
      element.style.setProperty('--aurora-button-primary-background', 'rgb(1, 2, 3)');
    });

    const background = await page.getByRole('button', { name: 'Save changes' }).evaluate((element) =>
      getComputedStyle(element).backgroundColor,
    );

    expect(background).toBe('rgb(1, 2, 3)');
  });

  test('When the default story is rendered, Then axe reports no serious accessibility violations', async ({ page }) => {
    await page.goto(buttonStory);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? '')))
      .toEqual([]);
  });
});

test.describe('Given au-label', () => {
  test('When for references a native control in the same tree scope, Then the control receives its accessible name', async ({ page }) => {
    await page.goto(labelStory);

    await expect(page.getByLabel('Email address')).toBeVisible();
  });

  test('When the associated-control story is rendered, Then axe reports no serious accessibility violations', async ({ page }) => {
    await page.goto(labelStory);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? '')))
      .toEqual([]);
  });
});
