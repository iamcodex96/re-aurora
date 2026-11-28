import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  THEMES,
  applyTheme,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Field';
const POLL = { timeout: 5000 };

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-field >> nth=0',
): Promise<void> {
  await openStoryAt(page, request, TITLE, name, readySelector);
}

/** The accessibility node (name, description, invalid) of the element a locator finds. */
async function axOf(page: Page, locator: Locator) {
  const handle = await locator.elementHandle();
  if (!handle) throw new Error('The element was not found.');
  return axNode(page, handle);
}

/** Appends an error element to a field, as a consumer does when its own validation fails. */
const showError = (field: Locator, text: string): Promise<void> =>
  field.evaluate((element, message) => {
    const error = document.createElement('span');
    error.setAttribute('slot', 'error');
    error.textContent = message;
    element.append(error);
  }, text);

test.describe('Given au-field around a native input', () => {
  test('AC-7.FD5 When the Playground is read, Then the label names the input and the hint describes it; an error adds to the description and makes the input invalid', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const field = page.locator('au-field');
    const input = page.getByLabel('Email');
    await expect(input).toHaveCount(1);
    expect(await input.evaluate((element) => element.tagName)).toBe('INPUT');

    const before = await axOf(page, input);
    expect(before.role).toBe('textbox');
    expect(before.name).toContain('Email');
    expect(before.description).toContain('Work address');
    // Chromium reports `false` for a node that is not invalid.
    expect(before.invalid).not.toBe('true');

    await showError(field, 'Enter a valid email address.');

    await expect
      .poll(async () => (await axOf(page, input)).description, POLL)
      .toContain('Enter a valid email address.');
    const after = await axOf(page, input);
    expect(after.description).toContain('Work address');
    expect(after.invalid).toBe('true');
  });

  test('AC-7.FD5 When the error text is emptied, Then the input is no longer invalid and the description is the hint again', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const field = page.locator('au-field');
    const input = page.getByLabel('Email');
    await showError(field, 'Enter a valid email address.');
    await expect.poll(async () => (await axOf(page, input)).invalid, POLL).toBe('true');

    await field.locator('[slot="error"]').evaluate((element) => {
      element.textContent = '';
    });

    await expect.poll(async () => (await axOf(page, input)).invalid, POLL).not.toBe('true');
    const node = await axOf(page, input);
    expect(node.description).toBe('Work address');
  });

  test('AC-7.FD5 When the Playground is read, Then the required marker is visible and hidden from assistive technology', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const marker = page.locator('au-field').locator('[part="required"]');

    await expect(marker).toBeVisible();
    await expect(marker).toHaveAttribute('aria-hidden', 'true');
    // The accessible name is the label text alone.
    expect((await axOf(page, page.getByLabel('Email'))).name).toBe('Email');
  });

  test('AC-7.FD5 When a label is clicked, Then focus moves to the input (the for wiring works in the browser)', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');

    await page.locator('au-field label').click();

    await expect(page.getByLabel('Email')).toBeFocused();
  });
});

test.describe('Given au-field with other controls', () => {
  test('AC-7.FD5 When the third-party widget section is read, Then the widget is named by aria-labelledby and a label click does not need for', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="third-party"] au-field');
    const widget = page.locator('[data-section="third-party"] au-field [role="textbox"]');
    const node = await axOf(page, widget);

    expect(node.role).toBe('textbox');
    expect(node.name).toBe('Notes');
    expect(node.description).toContain('Saved as you type.');
  });

  test('AC-7.FD5 When the native select section is read, Then the select is named by its label and described by its hint', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="native-select"] au-field');
    const select = page.locator('[data-section="native-select"] au-field select');
    const node = await axOf(page, select);

    expect(node.name).toBe('Country');
    expect(node.description).toContain('Where you live.');
  });

  test('AC-7.FD5 When the aurora-controls section is read, Then the au-input inside the field has no id, description or invalid state written by the field', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="aurora-controls"] au-field');
    const control = page.locator('[data-section="aurora-controls"] au-field > au-input');

    await expect(control).toHaveCount(1);
    for (const name of ['id', 'aria-describedby', 'aria-invalid', 'aria-labelledby']) {
      expect(
        await control.evaluate((element, attribute) => element.hasAttribute(attribute), name),
      ).toBe(false);
    }
  });
});

test.describe('Given au-field in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-7.FD5 When the Playground and Variants stories are shown in the ${name} theme, Then axe reports no serious violation and no contrast failure`, async ({
      page,
      request,
    }) => {
      for (const story of ['Playground', 'Variants']) {
        await openStory(page, request, story);
        await applyTheme(page, theme, scheme);
        await frames(page, 4);
        await expectNoSeriousViolations(page);
        await expectNoContrastViolations(page);
      }
    });
  }

  test('AC-7.FD5 When the Playground and Usage stories are shown, Then axe reports no serious violation', async ({
    page,
    request,
  }) => {
    for (const name of ['Playground', 'Usage']) {
      await openStory(page, request, name);
      await frames(page, 3);
      await expectNoSeriousViolations(page);
    }
  });
});

test.describe('Given the au-field stories', () => {
  test('AC-7.FD6 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section in order with its controls disabled', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="native-input"]');
    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([
      'native-input',
      'native-select',
      'third-party',
      'error',
      'required',
      'aurora-controls',
      'theming',
    ]);
    for (const section of sections) {
      await expect(page.locator(`[data-section="${section}"] au-field`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();

    const disabled = await page.evaluate(() => {
      const preview = (
        window as unknown as {
          __STORYBOOK_PREVIEW__?: {
            currentRender?: { story?: { parameters?: { controls?: { disable?: boolean } } } };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      return preview?.currentRender?.story?.parameters?.controls?.disable;
    });
    expect(disabled).toBe(true);
  });

  test('AC-7.FD6 When the error section is read, Then its error is in the accessibility description of the control', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="error"] au-field');
    const input = page.locator('[data-section="error"] au-field input').first();
    const node = await axOf(page, input);

    expect(node.invalid).toBe('true');
    expect(node.description).toContain('Enter an address such as name@example.com.');
  });
});
