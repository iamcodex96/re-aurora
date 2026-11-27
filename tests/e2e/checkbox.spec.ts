import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Checkbox';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;

// AC-5.17 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type CheckboxHost = HTMLElement & { checked: boolean; indeterminate: boolean };

declare global {
  interface Window {
    __checkboxEvents?: Array<{ type: string; entries: string[][] }>;
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-checkbox >> nth=0',
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
}

/** Record host `change` events (target is an au-checkbox) and form submit/reset at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__checkboxEvents = [];
    document.addEventListener('change', (event) => {
      if ((event.target as HTMLElement).tagName === 'AU-CHECKBOX') {
        window.__checkboxEvents?.push({ type: 'change', entries: [] });
      }
    });
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const entries: string[][] = [];
        if (type === 'submit') {
          new FormData(event.target as HTMLFormElement).forEach((value, key) =>
            entries.push([key, String(value)]),
          );
        }
        window.__checkboxEvents?.push({ type, entries });
      });
    }
  });
}

/** Open Form Associated and start recording. */
async function openFormStory(page: Page, request: APIRequestContext): Promise<void> {
  await openStory(page, request, 'Usage', '#checkbox-form');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
  await recordEvents(page);
}

const events = (page: Page, type: string): Promise<Array<{ entries: string[][] }>> =>
  page.evaluate(
    (eventType) => (window.__checkboxEvents ?? []).filter((event) => event.type === eventType),
    type,
  );

const box = (page: Page, name: string) => page.getByRole('checkbox', { name });
const host = (page: Page, name: string) => page.locator(`au-checkbox[name="${name}"]`);

/** Computed color of a probe styled with the same expression, under the current page state. */
async function probeColor(page: Page, property: 'border' | 'background', color: string) {
  return page.evaluate(
    ([prop, value]) => {
      const probe = document.createElement('div');
      probe.style.cssText =
        prop === 'border' ? `border: 1px solid ${value}` : `background: ${value}`;
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const computed = prop === 'border' ? style.borderTopColor : style.backgroundColor;
      probe.remove();
      return computed;
    },
    [property, color] as const,
  );
}

/** Computed style of the indicator (or its pseudo-element) of the checkbox with the given label. */
const indicatorStyle = (
  page: Page,
  label: string,
  property: string,
  pseudo: string | null = null,
): Promise<string> =>
  page
    .locator('au-checkbox')
    .filter({ has: page.getByText(label, { exact: true }) })
    .first()
    .evaluate(
      (element, [prop, pseudoElement]) => {
        const indicator = element.shadowRoot?.querySelector('[part="indicator"]');
        if (!indicator) throw new Error('indicator part not found');
        return getComputedStyle(indicator, pseudoElement).getPropertyValue(prop as string);
      },
      [property, pseudo] as const,
    );

test.describe('Given au-checkbox', () => {
  test('AC-5.9 When the checkbox is focused and Space is pressed, Then it toggles with one host change each time', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const checkbox = box(page, 'Subscribe to updates');
    await expect(checkbox).not.toBeChecked();

    await checkbox.focus();
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked();
    expect(await events(page, 'change')).toHaveLength(1);

    await page.keyboard.press('Space');
    await expect(checkbox).not.toBeChecked();
    expect(await events(page, 'change')).toHaveLength(2);
    expect(
      await page
        .locator('au-checkbox')
        .first()
        .evaluate((el) => (el as CheckboxHost).checked),
    ).toBe(false);
  });

  test('AC-5.10 When the label text is clicked, Then it is checked and exactly one host change fires', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);

    await page.getByText('Subscribe to updates', { exact: true }).click();

    await expect(box(page, 'Subscribe to updates')).toBeChecked();
    expect(await events(page, 'change')).toHaveLength(1);
  });

  test('AC-5.11 When submitted through au-button, Then FormData has the checked values only and "on" by default', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    // `news` is unchecked, `disabled-box` is disabled and `fieldset-box` is in a disabled fieldset.
    expect(submit?.entries).toEqual([
      ['terms', 'yes'],
      ['plain', 'on'],
    ]);
  });

  test('AC-5.12 When the form resets, Then each checkbox returns to its initial state', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await box(page, 'Newsletter').check();
    await box(page, 'Accept terms').uncheck();
    await expect(box(page, 'Newsletter')).toBeChecked();
    await expect(box(page, 'Accept terms')).not.toBeChecked();

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect(box(page, 'Newsletter')).not.toBeChecked();
    await expect(box(page, 'Accept terms')).toBeChecked();
    expect(await events(page, 'reset')).toHaveLength(1);
    // The host property follows, not only the native input.
    expect(await host(page, 'terms').evaluate((el) => (el as CheckboxHost).checked)).toBe(true);
    expect(await host(page, 'news').evaluate((el) => (el as CheckboxHost).checked)).toBe(false);
  });

  test('AC-5.13 When indeterminate, Then the role reports mixed and a click checks it and clears indeterminate', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    const checkbox = box(page, 'Indeterminate');
    const indeterminateHost = page.locator('au-checkbox[label="Indeterminate"]');

    // The accessibility tree reports the mixed state of the native control.
    await expect(checkbox).toMatchAriaSnapshot('- checkbox "Indeterminate" [checked=mixed]');
    await expect(indeterminateHost).toHaveAttribute('indeterminate', '');

    await checkbox.click();

    await expect(checkbox).toMatchAriaSnapshot('- checkbox "Indeterminate" [checked]');
    expect(await indeterminateHost.evaluate((el) => (el as CheckboxHost).indeterminate)).toBe(
      false,
    );
    await expect(indeterminateHost).not.toHaveAttribute('indeterminate');
  });

  test('AC-5.14 When a required checkbox is unchecked, Then form.checkValidity() is false; when checked, true', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const valid = () =>
      page.locator('#checkbox-form').evaluate((form) => (form as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(true);

    await box(page, 'Accept terms').uncheck();
    expect(await valid()).toBe(false);

    await box(page, 'Accept terms').check();
    expect(await valid()).toBe(true);
  });

  test('AC-5.15 When disabled, Then clicks and Space leave it unchanged, fire no change and exclude it from FormData', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const disabledBox = box(page, 'Disabled box');
    const fieldsetBox = box(page, 'Fieldset box');
    await expect(disabledBox).toBeDisabled();
    await expect(fieldsetBox).toBeDisabled();

    await page.getByText('Disabled box', { exact: true }).click({ force: true });
    await page.getByText('Fieldset box', { exact: true }).click({ force: true });
    await disabledBox.press('Space', { timeout: 500 }).catch(() => undefined);
    await page.keyboard.press('Space');

    await expect(disabledBox).toBeChecked();
    await expect(fieldsetBox).toBeChecked();
    expect(await events(page, 'change')).toHaveLength(0);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    const names = submit?.entries.map(([key]) => key);
    expect(names).not.toContain('disabled-box');
    expect(names).not.toContain('fieldset-box');
  });

  test('AC-5.16 When Tab reaches the checkbox, Then it is focused and the indicator shows a focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.evaluate(() => {
      const before = document.createElement('button');
      before.id = 'before';
      before.textContent = 'Before';
      document.querySelector('au-checkbox')?.before(before);
    });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    await expect(box(page, 'Subscribe to updates')).toBeFocused();
    const outline = await indicatorStyle(page, 'Subscribe to updates', 'outline-style');
    const shadow = await indicatorStyle(page, 'Subscribe to updates', 'box-shadow');
    expect(outline !== 'none' || shadow !== 'none').toBe(true);
  });

  test('AC-5.17 When the page is left and revisited through history, Then the checked states are restored', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls (Q8).
    await openRestoreFixture(
      page,
      'au-checkbox',
      '<au-checkbox name="off" label="Starts off"></au-checkbox><au-checkbox name="on" label="Starts on" checked></au-checkbox>',
    );
    await box(page, 'Starts off').check();
    await box(page, 'Starts on').uncheck();

    await leaveAndReturnThroughHistory(page, 'au-checkbox');

    await expect(box(page, 'Starts off')).toBeChecked();
    await expect(box(page, 'Starts on')).not.toBeChecked();
  });
});

test.describe('Given au-checkbox theming and accessibility', () => {
  for (const theme of THEMES) {
    test(`AC-5.T1 When the ${theme} theme is active, Then the indicator border equals the semantic border token`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);

      // Poll: the border color transitions after a theme switch.
      await expect
        .poll(
          async () =>
            (await indicatorStyle(page, 'Subscribe to updates', 'border-top-color')) ===
            (await probeColor(page, 'border', 'var(--aurora-color-border)')),
        )
        .toBe(true);
    });
  }

  test('AC-5.T2 When a consumer sets --aurora-checkbox-border on the host, Then the indicator uses it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page
      .locator('au-checkbox')
      .first()
      .evaluate((el) => el.style.setProperty('--aurora-checkbox-border', 'rgb(1, 2, 3)'));

    await expect
      .poll(() => indicatorStyle(page, 'Subscribe to updates', 'border-top-color'))
      .toBe('rgb(1, 2, 3)');
  });

  test('AC-5.T3 When forced colors are active, Then checked uses Highlight with a visible glyph and indeterminate differs by shape', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');

    await expect
      .poll(() => indicatorStyle(page, 'Checked', 'background-color'))
      .toBe(await probeColor(page, 'background', 'Highlight'));
    expect(await indicatorStyle(page, 'Default', 'background-color')).not.toBe(
      await indicatorStyle(page, 'Checked', 'background-color'),
    );
    expect(await indicatorStyle(page, 'Checked', 'border-top-color')).toBe(
      await probeColor(page, 'border', 'Highlight'),
    );

    // A glyph is the non-color cue: unchecked has none, checked has a tick, indeterminate a dash.
    expect(await indicatorStyle(page, 'Default', 'opacity', '::after')).toBe('0');
    expect(await indicatorStyle(page, 'Checked', 'opacity', '::after')).toBe('1');
    expect(await indicatorStyle(page, 'Indeterminate', 'opacity', '::after')).toBe('1');
    expect(await indicatorStyle(page, 'Checked', 'border-bottom-color', '::after')).toBe(
      await probeColor(page, 'border', 'HighlightText'),
    );
    expect(await indicatorStyle(page, 'Checked', 'transform', '::after')).not.toBe(
      await indicatorStyle(page, 'Indeterminate', 'transform', '::after'),
    );
  });

  test('AC-5.T4 When reduced motion is requested, Then every transition duration of the indicator is 0s', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    expect(await indicatorStyle(page, 'Subscribe to updates', 'transition-duration')).not.toMatch(
      /^(0s(, )?)+$/,
    );

    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const pseudo of [null, '::after']) {
      const durations = await indicatorStyle(
        page,
        'Subscribe to updates',
        'transition-duration',
        pseudo,
      );
      const list = durations.split(',').map((value) => value.trim());
      expect(
        list.every((value) => value === '0s'),
        `${pseudo ?? 'indicator'}: ${durations}`,
      ).toBe(true);
    }
  });

  for (const story of ['Playground', 'Variants', 'Usage']) {
    test(`AC-5.T5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, story);
      await expect(page.locator('au-checkbox').first()).toBeVisible();
      await expect(
        page.locator('au-checkbox').first().locator('input[type="checkbox"]'),
      ).toBeAttached();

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

  test('AC-5.T6 When the disabled fieldset is enabled again, Then the checkbox becomes enabled', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const checkbox = box(page, 'Fieldset box');
    await expect(checkbox).toBeDisabled();

    await page.locator('#checkbox-disabled-fieldset').evaluate((fieldset) => {
      (fieldset as HTMLFieldSetElement).disabled = false;
    });
    await expect(checkbox).toBeEnabled();
  });
});

test.describe('Given the au-checkbox stories', () => {
  test('When the Storybook catalogue is read, Then au-checkbox has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Checkbox')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-checkbox in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Checkbox', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['states', 'content', 'validation', 'form']);
    for (const section of ['states', 'content', 'validation', 'form']) {
      await expect(page.locator(`[data-section="${section}"] au-checkbox`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();
  });
});
