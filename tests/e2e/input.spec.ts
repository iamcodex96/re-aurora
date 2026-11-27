import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

test.describe('Given au-input', () => {
  test('When the playground story is rendered, Then its visible label names the native input', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Playground'));

    const input = page.getByLabel('Email address');
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute('type', 'email');
    await expect(input).toHaveAttribute('required', '');
    await expect(input).toHaveAttribute('aria-describedby', /hint/);
  });

  test('When native input receives text, Then value updates and the native input event crosses Shadow DOM', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Playground'));
    const input = page.getByLabel('Email address');
    const host = page.locator('au-input').first();

    await host.evaluate((element) => {
      type InputObservation = { bubbles: boolean; composed: boolean; targetIsHost: boolean };
      const hostElement = element as HTMLElement & {
        __auroraInputObservations?: InputObservation[];
      };
      hostElement.__auroraInputObservations = [];
      hostElement.addEventListener('input', (event) => {
        hostElement.__auroraInputObservations?.push({
          bubbles: event.bubbles,
          composed: event.composed,
          targetIsHost: event.target === hostElement,
        });
      });
    });

    await input.fill('person@example.com');
    await expect
      .poll(() => host.evaluate((element) => (element as HTMLElement & { value: string }).value))
      .toBe('person@example.com');

    const observations = await host.evaluate((element) => {
      return (element as HTMLElement & { __auroraInputObservations?: unknown[] })
        .__auroraInputObservations;
    });
    expect(observations?.length).toBeGreaterThan(0);
    expect(
      observations?.every((item) => {
        const observation = item as { bubbles: boolean; composed: boolean; targetIsHost: boolean };
        return observation.bubbles && observation.composed && observation.targetIsHost;
      }),
    ).toBe(true);
  });

  test('When the native input commits a value, Then one change event is forwarded from the host', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Playground'));
    const input = page.getByLabel('Email address');
    const host = page.locator('au-input').first();

    await host.evaluate((element) => {
      const hostElement = element as HTMLElement & {
        __changeEvents?: Array<{ bubbles: boolean; composed: boolean; targetIsHost: boolean }>;
      };
      hostElement.__changeEvents = [];
      hostElement.addEventListener('change', (event) => {
        hostElement.__changeEvents?.push({
          bubbles: event.bubbles,
          composed: event.composed,
          targetIsHost: event.target === hostElement,
        });
      });
    });

    await input.fill('person@example.com');
    await input.blur();

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            (element as HTMLElement & { __changeEvents?: unknown[] }).__changeEvents?.length ?? 0,
        ),
      )
      .toBe(1);
    const observations = await host.evaluate(
      (element) => (element as HTMLElement & { __changeEvents?: unknown[] }).__changeEvents,
    );
    expect(observations).toEqual([{ bubbles: true, composed: true, targetIsHost: true }]);
  });

  test('When prefix and suffix content is slotted, Then both adornments remain visible', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Variants'));
    const inputHost = page.locator('au-input').filter({ has: page.getByLabel('Price') });

    await expect(page.getByLabel('Price')).toBeVisible();
    await expect(inputHost.locator('[part=prefix]')).toBeVisible();
    await expect(inputHost.locator('[part=suffix]')).toBeVisible();
  });

  test('When the field is invalid, Then its error is visible and programmatically described', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Variants'));
    const input = page.getByLabel('Invalid');

    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(input).toHaveAttribute('aria-describedby', /error/);
  });

  test('When an associated form is submitted, Then au-input contributes its named value to FormData', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Usage'));
    const input = page.getByLabel('Email address');
    await expect(input).toHaveValue('person@example.com');

    const formValues = await page.locator('#input-form').evaluate((form) => {
      const data = new FormData(form as HTMLFormElement);
      return {
        email: data.get('email'),
        readonlyValue: data.get('readonly-note'),
        directDisabledIncluded: data.has('disabled-note'),
        fieldsetDisabledIncluded: data.has('fieldset-note'),
      };
    });
    expect(formValues).toEqual({
      email: 'person@example.com',
      readonlyValue: 'Keep me',
      directDisabledIncluded: false,
      fieldsetDisabledIncluded: false,
    });
  });

  test('When a disabled fieldset is enabled again, Then au-input restores its native enabled state', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Usage'));
    const input = page.getByLabel('Fieldset-disabled value');

    await expect(input).toBeDisabled();
    await page.locator('#input-disabled-fieldset').evaluate((fieldset) => {
      (fieldset as HTMLFieldSetElement).disabled = false;
    });
    await expect(input).toBeEnabled();
  });

  test('When the associated form is reset, Then the input returns to its initial default value', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Usage'));
    const input = page.getByLabel('Email address');

    await input.fill('changed@example.com');
    await expect(input).toHaveValue('changed@example.com');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(input).toHaveValue('person@example.com');
  });

  test('When a required field is empty, Then the associated form participates in constraint validation', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Usage'));
    const input = page.getByLabel('Email address');
    await input.fill('');
    await expect(input).toHaveAttribute('aria-invalid', 'true');

    const isValid = await page
      .locator('#input-form')
      .evaluate((element) => (element as HTMLFormElement).checkValidity());
    expect(isValid).toBe(false);
  });

  test('When the input playground is rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Playground'));
    await expect(page.locator('au-input')).toHaveCount(1);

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

test.describe('Given the au-input stories', () => {
  test('When the Storybook catalogue is read, Then au-input has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Input')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-input in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Input', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['size', 'states', 'adornments', 'form']);
    for (const section of ['size', 'states', 'adornments', 'form']) {
      await expect(page.locator(`[data-section="${section}"] au-input`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();
  });
});
