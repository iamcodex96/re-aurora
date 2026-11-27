import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Textarea';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;

// AC-4.17 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type TextareaHost = HTMLElement & { value: string; setFocus: () => Promise<void> };

declare global {
  interface Window {
    __textareaEvents?: Array<{ type: string; entries: string[][] }>;
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector: string,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
}

/** Open Form Associated and record each submit (with its entries) and reset at the document. */
async function openFormStory(page: Page, request: APIRequestContext): Promise<void> {
  await openStory(page, request, 'Usage', '#textarea-form');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
  await page.evaluate(() => {
    window.__textareaEvents = [];
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const entries: string[][] = [];
        if (type === 'submit') {
          new FormData(event.target as HTMLFormElement).forEach((value, key) =>
            entries.push([key, String(value)]),
          );
        }
        window.__textareaEvents?.push({ type, entries });
      });
    }
  });
}

const events = (page: Page, type: string): Promise<Array<{ entries: string[][] }>> =>
  page.evaluate(
    (eventType) => (window.__textareaEvents ?? []).filter((event) => event.type === eventType),
    type,
  );

/** The visible label may carry a trailing required marker, so match the label text exactly around it. */
const control = (page: Page, label: string) =>
  page.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\*?$`));

/** Computed border color of a probe styled with the same expression, under the current page state. */
async function probeBorderColor(page: Page, borderColor: string): Promise<string> {
  return page.evaluate((value) => {
    const probe = document.createElement('div');
    probe.style.border = `1px solid ${value}`;
    document.body.append(probe);
    const color = getComputedStyle(probe).borderTopColor;
    probe.remove();
    return color;
  }, borderColor);
}

const controlStyle = (page: Page, label: string, property: string): Promise<string> =>
  control(page, label).evaluate(
    (element, prop) => getComputedStyle(element).getPropertyValue(prop),
    property,
  );

test.describe('Given au-textarea', () => {
  test('AC-4.10 When the user types, Then the labelled textarea has the text, the host value matches and the native input event reaches the host composed', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', 'au-textarea >> nth=0');
    const textarea = control(page, 'Message');
    const host = page.locator('au-textarea').first();
    await expect(textarea).toBeVisible();

    await host.evaluate((element) => {
      const hostElement = element as HTMLElement & { __inputs?: boolean[] };
      hostElement.__inputs = [];
      hostElement.addEventListener('input', (event) => {
        hostElement.__inputs?.push(event.composed && event.target === hostElement);
      });
    });

    await textarea.fill('Hello textarea');
    await expect(textarea).toHaveValue('Hello textarea');
    await expect
      .poll(() => host.evaluate((element) => (element as TextareaHost).value))
      .toBe('Hello textarea');
    const inputs = await host.evaluate(
      (element) => (element as HTMLElement & { __inputs?: boolean[] }).__inputs,
    );
    expect(inputs?.length).toBeGreaterThan(0);
    expect(inputs?.every(Boolean)).toBe(true);
  });

  test('AC-4.11 When submitted through au-button, Then FormData has the textarea values with newlines and the readonly value, but not disabled ones', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await control(page, 'Message').fill('line one\nline two');
    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    expect(submit?.entries).toEqual([
      ['message', 'line one\nline two'],
      ['readonly-note', 'Keep me'],
    ]);
  });

  test('AC-4.12 When au-button type=reset is clicked after editing, Then the value returns to default-value', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const textarea = control(page, 'Message');
    await expect(textarea).toHaveValue('Hello');
    await textarea.fill('changed');
    await expect(textarea).toHaveValue('changed');

    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(textarea).toHaveValue('Hello');
    expect(await events(page, 'reset')).toHaveLength(1);
  });

  test('AC-4.13 When a required textarea is empty, Then form.checkValidity() is false and, after interaction, aria-invalid is true', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const textarea = control(page, 'Message');
    await expect(textarea).not.toHaveAttribute('aria-invalid', 'true');

    await textarea.fill('');
    await expect(textarea).toHaveAttribute('aria-invalid', 'true');
    const valid = await page
      .locator('#textarea-form')
      .evaluate((form) => (form as HTMLFormElement).checkValidity());
    expect(valid).toBe(false);
  });

  test('AC-4.14 When 8 characters are typed into maxlength=5, Then the value length is 5', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', 'au-textarea >> nth=0');
    await page.evaluate(() => {
      const host = document.createElement('au-textarea');
      host.id = 'limited';
      host.setAttribute('label', 'Limited');
      host.setAttribute('maxlength', '5');
      document.body.append(host);
    });
    const textarea = control(page, 'Limited');
    await textarea.click();
    await textarea.pressSequentially('abcdefgh');

    await expect
      .poll(() => page.locator('#limited').evaluate((element) => (element as TextareaHost).value))
      .toBe('abcde');
    await expect(textarea).toHaveValue('abcde');
  });

  test('AC-4.15 When Tab reaches it or setFocus() runs, Then the native textarea is focused, and Enter inserts a newline without submitting', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await page.evaluate(() => {
      const before = document.createElement('button');
      before.id = 'before';
      before.textContent = 'Before';
      document.querySelector('#textarea-form')?.before(before);
    });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    const message = page.locator('au-textarea[name="message"]');
    const focusState = () =>
      message.evaluate((host) => ({
        hostIsActive: document.activeElement === host,
        innerIsActive: host.shadowRoot?.activeElement?.tagName === 'TEXTAREA',
      }));
    expect(await focusState()).toEqual({ hostIsActive: true, innerIsActive: true });

    await page.locator('#before').focus();
    expect(await focusState()).toEqual({ hostIsActive: false, innerIsActive: false });
    await message.evaluate((host) => (host as TextareaHost).setFocus());
    expect(await focusState()).toEqual({ hostIsActive: true, innerIsActive: true });

    await control(page, 'Message').fill('a');
    await page.keyboard.press('Enter');
    await page.keyboard.type('b');
    await expect(control(page, 'Message')).toHaveValue('a\nb');
    expect(await events(page, 'submit')).toHaveLength(0);
  });

  test('AC-4.16 When resize is none, Then the control computes resize none; by default it computes vertical', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#textarea-resize');
    expect(await controlStyle(page, 'Resize none', 'resize')).toBe('none');
    expect(await controlStyle(page, 'Resize vertical (default)', 'resize')).toBe('vertical');
    expect(await controlStyle(page, 'Resize horizontal', 'resize')).toBe('horizontal');
    expect(await controlStyle(page, 'Resize both', 'resize')).toBe('both');
  });

  test('AC-4.17 When the page is left and revisited through history, Then the edited value is restored', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls (Q8).
    await openRestoreFixture(
      page,
      'au-textarea',
      '<au-textarea name="message" label="Message" default-value="Hello"></au-textarea>',
    );
    const textarea = control(page, 'Message');
    await expect(textarea).toHaveValue('Hello');
    await textarea.fill('restore me\nsecond line');

    await leaveAndReturnThroughHistory(page, 'au-textarea');

    await expect(control(page, 'Message')).toHaveValue('restore me\nsecond line');
  });
});

test.describe('Given au-textarea theming and accessibility', () => {
  for (const theme of THEMES) {
    test(`AC-4.T1 When the ${theme} theme is active, Then the control border equals the semantic border token`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground', 'au-textarea >> nth=0');
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);

      // Poll: the border color transitions after a theme switch.
      await expect
        .poll(
          async () =>
            (await controlStyle(page, 'Message', 'border-top-color')) ===
            (await probeBorderColor(page, 'var(--aurora-color-border)')),
        )
        .toBe(true);
    });
  }

  test('AC-4.T2 When a consumer sets --aurora-textarea-border on the host, Then the native control uses it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', 'au-textarea >> nth=0');
    await page
      .locator('au-textarea')
      .first()
      .evaluate((host) => host.style.setProperty('--aurora-textarea-border', 'rgb(1, 2, 3)'));

    await expect.poll(() => controlStyle(page, 'Message', 'border-top-color')).toBe('rgb(1, 2, 3)');
  });

  test('AC-4.T3 When forced colors are active, Then an invalid textarea uses a system color and a thicker border', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants', 'au-textarea >> nth=0');

    const invalidColor = () => controlStyle(page, 'Invalid', 'border-top-color');
    await expect.poll(invalidColor).toBe(await probeBorderColor(page, 'Mark'));
    expect(await invalidColor()).not.toBe(await controlStyle(page, 'Default', 'border-top-color'));

    const invalidWidth = parseFloat(await controlStyle(page, 'Invalid', 'border-top-width'));
    const defaultWidth = parseFloat(await controlStyle(page, 'Default', 'border-top-width'));
    expect(invalidWidth).toBeGreaterThan(defaultWidth);
  });

  test('AC-4.T4 When reduced motion is requested, Then every transition duration of the control is 0s', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', 'au-textarea >> nth=0');
    expect(await controlStyle(page, 'Message', 'transition-duration')).not.toMatch(/^(0s(, )?)+$/);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const durations = await controlStyle(page, 'Message', 'transition-duration');
    const list = durations.split(',').map((value) => value.trim());
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((value) => value === '0s')).toBe(true);
  });

  for (const story of ['Playground', 'Variants', 'Usage']) {
    test(`AC-4.T5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, story, 'au-textarea >> nth=0');
      await expect(page.locator('au-textarea').first()).toBeVisible();
      await expect(page.locator('au-textarea').first().locator('textarea')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      expect(
        results.violations.filter((violation) =>
          ['critical', 'serious'].includes(violation.impact ?? ''),
        ),
      ).toEqual([]);
    });
  }

  test('AC-4.T6 When the disabled fieldset is enabled again, Then the textarea becomes enabled', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const textarea = control(page, 'Fieldset-disabled note');
    await expect(textarea).toBeDisabled();

    await page.locator('#textarea-disabled-fieldset').evaluate((fieldset) => {
      (fieldset as HTMLFieldSetElement).disabled = false;
    });
    await expect(textarea).toBeEnabled();
  });
});

test.describe('Given the au-textarea stories', () => {
  test('When the Storybook catalogue is read, Then au-textarea has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Textarea')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-textarea in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Textarea', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['size', 'rows', 'resize', 'states', 'form']);
    for (const section of ['size', 'rows', 'resize', 'states', 'form']) {
      await expect(page.locator(`[data-section="${section}"] au-textarea`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();
  });
});
