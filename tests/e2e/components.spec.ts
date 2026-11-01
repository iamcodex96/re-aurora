import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectStoryIndexed, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

test.describe('Given the Storybook catalogue', () => {
  test('When Storybook starts, Then the foundational component stories are indexed', async ({ request }) => {
    await expectStoryIndexed(request, [
      { title: 'Actions/Button', name: 'Playground' },
      { title: 'Forms/Label', name: 'Associated Control' },
      { title: 'Forms/Input', name: 'Playground' },
      { title: 'Primitives/Icon', name: 'Playground' },
      { title: 'Foundations/Design tokens', name: 'Color Tokens' },
    ]);
  });
});

test.describe('Given au-button', () => {
  test('When rendered, Then it exposes a native accessible button with a safe default type', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));

    const button = page.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('type', 'button');
    await expect(button).toBeEnabled();
    expect(await button.evaluate((element) => (element as HTMLButtonElement).disabled)).toBe(false);
  });

  test('When loading is active, Then the button is unavailable and keeps its accessible name', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'States'));

    const button = page.getByRole('button', { name: 'Saving changes' });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
  });

  test('When a project overrides a component token, Then the native button consumes it inside Shadow DOM', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));
    await waitForStoryContent(page, 'au-button');
    const button = page.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();

    await page.locator('html').evaluate((element) => {
      element.style.setProperty('--aurora-button-primary-background', 'rgb(1, 2, 3)');
    });

    await expect.poll(() => button.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(1, 2, 3)');
  });

  test('When the default story is rendered, Then axe reports no serious accessibility violations', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));
    await expect(page.locator('au-button')).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? '')))
      .toEqual([]);
  });
});

test.describe('Given au-label', () => {
  test('When for references a native control in the same tree scope, Then the control receives its accessible name', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Associated Control'));

    await expect(page.getByLabel('Email address')).toBeVisible();
  });

  test('When the associated-control story is rendered, Then axe reports no serious accessibility violations', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Associated Control'));
    await expect(page.locator('au-label')).toHaveCount(1);
    await expect(page.locator('input#storybook-email')).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(results.violations.filter((violation) => ['critical', 'serious'].includes(violation.impact ?? '')))
      .toEqual([]);
  });
});

test.describe('Given au-button native events', () => {
  test('When activated, Then the native click event bubbles across Shadow DOM to the host', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));

    const host = page.locator('au-button').filter({ hasText: 'Save changes' }).first();
    await expect(host.getByRole('button', { name: 'Save changes' })).toBeVisible();

    await host.evaluate((element) => {
      type ClickObservation = {
        type: string;
        bubbles: boolean;
        composed: boolean;
        targetIsHost: boolean;
      };

      const hostElement = element as HTMLElement & {
        __auroraClickObservations?: ClickObservation[];
      };
      hostElement.__auroraClickObservations = [];

      document.addEventListener('click', (event) => {
        hostElement.__auroraClickObservations?.push({
          type: event.type,
          bubbles: event.bubbles,
          composed: event.composed,
          targetIsHost: event.target === hostElement,
        });
      });
    });

    await host.getByRole('button', { name: 'Save changes' }).click();

    const observations = await host.evaluate((element) => {
      return (element as HTMLElement & { __auroraClickObservations?: unknown[] }).__auroraClickObservations;
    });

    expect(observations).toEqual([
      {
        type: 'click',
        bubbles: true,
        composed: true,
        targetIsHost: true,
      },
    ]);
  });

  test('When activated with the keyboard, Then the native click event is dispatched once', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));

    const host = page.locator('au-button').filter({ hasText: 'Save changes' }).first();
    const button = host.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();

    await host.evaluate((element) => {
      const hostElement = element as HTMLElement & { __auroraKeyboardClickCount?: number };
      hostElement.__auroraKeyboardClickCount = 0;
      hostElement.addEventListener('click', () => {
        hostElement.__auroraKeyboardClickCount = (hostElement.__auroraKeyboardClickCount ?? 0) + 1;
      });
    });

    await button.focus();
    await button.press('Space');

    const clickCount = await host.evaluate((element) => {
      return (element as HTMLElement & { __auroraKeyboardClickCount?: number }).__auroraKeyboardClickCount;
    });

    expect(clickCount).toBe(1);
  });

  test('When disabled or loading, Then the native button does not dispatch click', async ({ page, request }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'States'));

    for (const label of ['Disabled', 'Saving changes']) {
      const host = page.locator('au-button').filter({ hasText: label }).first();
      const nativeButton = host.getByRole('button');
      await expect(nativeButton).toBeDisabled();
      expect(await nativeButton.evaluate((element) => (element as HTMLButtonElement).disabled)).toBe(true);

      await host.evaluate((element) => {
        const hostElement = element as HTMLElement & { __auroraClickCount?: number };
        hostElement.__auroraClickCount = 0;
        hostElement.addEventListener('click', () => {
          hostElement.__auroraClickCount = (hostElement.__auroraClickCount ?? 0) + 1;
        });
        hostElement.shadowRoot?.querySelector('button')?.click();
      });

      const clickCount = await host.evaluate((element) => {
        return (element as HTMLElement & { __auroraClickCount?: number }).__auroraClickCount;
      });

      expect(clickCount, `${label} button should not emit click`).toBe(0);
    }
  });
});
