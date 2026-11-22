import { expect, test } from '@playwright/test';
import { resolveStoryUrl } from './helpers/storybook';

test.describe('Given au-input with invalid-message', () => {
  test('AC-3.7 When form.checkValidity() runs, Then it is false while invalid is set and true once removed', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Playground'));
    await expect(page.locator('au-input')).toHaveCount(1);

    const results = await page.evaluate(async () => {
      const form = document.createElement('form');
      const input = document.createElement('au-input');
      input.setAttribute('name', 'custom');
      input.setAttribute('invalid', '');
      input.setAttribute('invalid-message', 'Bitte prüfen.');
      form.append(input);
      document.body.append(form);
      await customElements.whenDefined('au-input');
      await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

      const whileInvalid = form.checkValidity();
      input.removeAttribute('invalid');
      await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
      const afterRemoval = form.checkValidity();
      form.remove();
      return { whileInvalid, afterRemoval };
    });

    expect(results).toEqual({ whileInvalid: false, afterRemoval: true });
  });
});
