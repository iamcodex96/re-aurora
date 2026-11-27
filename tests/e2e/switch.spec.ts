import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Switch';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;

// AC-6.11 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type SwitchHost = HTMLElement & { checked: boolean };

declare global {
  interface Window {
    __switchEvents?: Array<{ type: string; entries: string[][] }>;
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-switch >> nth=0',
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
}

/** Record host `change` events (target is an au-switch) and form submit/reset at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__switchEvents = [];
    document.addEventListener('change', (event) => {
      if ((event.target as HTMLElement).tagName === 'AU-SWITCH') {
        window.__switchEvents?.push({ type: 'change', entries: [] });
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
        window.__switchEvents?.push({ type, entries });
      });
    }
  });
}

/** Open Form Associated and start recording. */
async function openFormStory(page: Page, request: APIRequestContext): Promise<void> {
  await openStory(page, request, 'Usage', '#switch-form');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
  await recordEvents(page);
}

const events = (page: Page, type: string): Promise<Array<{ entries: string[][] }>> =>
  page.evaluate(
    (eventType) => (window.__switchEvents ?? []).filter((event) => event.type === eventType),
    type,
  );

const control = (page: Page, name: string) => page.getByRole('switch', { name });
const host = (page: Page, name: string) => page.locator(`au-switch[name="${name}"]`);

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

const hostByLabel = (page: Page, label: string) =>
  page
    .locator('au-switch')
    .filter({ has: page.getByText(label, { exact: true }) })
    .first();

/** Computed style of a shadow part (track by default) of the switch with the given label. */
const partStyle = (
  page: Page,
  label: string,
  property: string,
  part = 'track',
  pseudo: string | null = null,
): Promise<string> =>
  hostByLabel(page, label).evaluate(
    (element, [prop, partName, pseudoElement]) => {
      const target = element.shadowRoot?.querySelector(`[part="${partName}"]`);
      if (!target) throw new Error(`${partName} part not found`);
      return getComputedStyle(target, pseudoElement).getPropertyValue(prop as string);
    },
    [property, part, pseudo] as const,
  );

/** Horizontal offset of the thumb centre from the track centre: positive means toward the right. */
const thumbOffset = (page: Page, label: string): Promise<number> =>
  hostByLabel(page, label).evaluate((element) => {
    const track = element.shadowRoot?.querySelector('[part="track"]')?.getBoundingClientRect();
    const thumb = element.shadowRoot?.querySelector('[part="thumb"]')?.getBoundingClientRect();
    if (!track || !thumb) throw new Error('track or thumb part not found');
    return thumb.x + thumb.width / 2 - (track.x + track.width / 2);
  });

test.describe('Given au-switch', () => {
  test('AC-6.6 When the switch is focused and Space is pressed, Then it turns on with one host change', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const toggle = control(page, 'Enable notifications');
    await expect(toggle).not.toBeChecked();
    await expect(
      page.getByRole('switch', { name: 'Enable notifications', checked: false }),
    ).toBeVisible();

    await toggle.focus();
    await page.keyboard.press('Space');

    await expect(page.getByRole('switch', { checked: true })).toBeVisible();
    expect(await events(page, 'change')).toHaveLength(1);
    expect(
      await page
        .locator('au-switch')
        .first()
        .evaluate((el) => (el as SwitchHost).checked),
    ).toBe(true);
  });

  test('AC-6.7 When the label text is clicked, Then it toggles once with one host change', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);

    await page.getByText('Enable notifications', { exact: true }).click();

    await expect(control(page, 'Enable notifications')).toBeChecked();
    expect(await events(page, 'change')).toHaveLength(1);
  });

  test('AC-6.8 When submitted through au-button, Then FormData has the on switches only and "on" by default', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    // `digest` is off, `disabled-switch` is disabled and `fieldset-switch` is in a disabled fieldset.
    expect(submit?.entries).toEqual([
      ['alerts', 'yes'],
      ['plain', 'on'],
    ]);
  });

  test('AC-6.8 When the form resets, Then each switch returns to its initial state', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await control(page, 'Weekly digest').check();
    await control(page, 'Enable alerts').uncheck();
    await expect(control(page, 'Weekly digest')).toBeChecked();
    await expect(control(page, 'Enable alerts')).not.toBeChecked();

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect(control(page, 'Weekly digest')).not.toBeChecked();
    await expect(control(page, 'Enable alerts')).toBeChecked();
    expect(await events(page, 'reset')).toHaveLength(1);
    expect(await host(page, 'alerts').evaluate((el) => (el as SwitchHost).checked)).toBe(true);
    expect(await host(page, 'digest').evaluate((el) => (el as SwitchHost).checked)).toBe(false);
  });

  test('AC-6.8 When a required switch is off, Then form.checkValidity() is false; when on, true', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const valid = () =>
      page.locator('#switch-form').evaluate((form) => (form as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(true);

    await control(page, 'Enable alerts').uncheck();
    expect(await valid()).toBe(false);

    await control(page, 'Enable alerts').check();
    expect(await valid()).toBe(true);
  });

  test('AC-6.8 When disabled, Then clicks and Space leave it unchanged, fire no change and exclude it from FormData', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const disabledSwitch = control(page, 'Disabled switch');
    const fieldsetSwitch = control(page, 'Fieldset switch');
    await expect(disabledSwitch).toBeDisabled();
    await expect(fieldsetSwitch).toBeDisabled();

    await page.getByText('Disabled switch', { exact: true }).click({ force: true });
    await page.getByText('Fieldset switch', { exact: true }).click({ force: true });
    await disabledSwitch.press('Space', { timeout: 500 }).catch(() => undefined);
    await page.keyboard.press('Space');

    await expect(disabledSwitch).toBeChecked();
    await expect(fieldsetSwitch).toBeChecked();
    expect(await events(page, 'change')).toHaveLength(0);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    const names = submit?.entries.map(([key]) => key);
    expect(names).not.toContain('disabled-switch');
    expect(names).not.toContain('fieldset-switch');
  });

  test('AC-6.9 When on, Then the thumb sits at the inline-end, and dir=rtl mirrors it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#switch-rtl');

    const ltrOff = await thumbOffset(page, 'LTR off');
    const ltrOn = await thumbOffset(page, 'LTR on');
    const rtlOff = await thumbOffset(page, 'RTL off');
    const rtlOn = await thumbOffset(page, 'RTL on');

    expect(ltrOn).toBeGreaterThan(ltrOff);
    expect(ltrOff).toBeLessThan(0);
    expect(ltrOn).toBeGreaterThan(0);
    expect(rtlOn).toBeLessThan(rtlOff);
    expect(rtlOn).toBeLessThan(0);
    expect(rtlOff).toBeGreaterThan(0);
    expect(rtlOn).toBeCloseTo(-ltrOn, 0);
  });

  test('AC-6.10 When Tab reaches the switch, Then it is focused and the track shows a focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.evaluate(() => {
      const before = document.createElement('button');
      before.id = 'before';
      before.textContent = 'Before';
      document.querySelector('au-switch')?.before(before);
    });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    await expect(control(page, 'Enable notifications')).toBeFocused();
    const outline = await partStyle(page, 'Enable notifications', 'outline-style');
    const shadow = await partStyle(page, 'Enable notifications', 'box-shadow');
    expect(outline !== 'none' || shadow !== 'none').toBe(true);
  });

  test('AC-6.11 When the page is left and revisited through history, Then the on/off states are restored', async ({
    page,
  }) => {
    // Not an AC of the spec: the switch shares the checkbox restore path, so it gets the same check.
    await openRestoreFixture(
      page,
      'au-switch',
      '<au-switch name="off" label="Starts off"></au-switch><au-switch name="on" label="Starts on" checked></au-switch>',
    );
    await control(page, 'Starts off').check();
    await control(page, 'Starts on').uncheck();

    await leaveAndReturnThroughHistory(page, 'au-switch');

    await expect(control(page, 'Starts off')).toBeChecked();
    await expect(control(page, 'Starts on')).not.toBeChecked();
  });
});

test.describe('Given au-switch theming and accessibility', () => {
  for (const theme of THEMES) {
    test(`AC-6.T1 When the ${theme} theme is active, Then the track border equals the semantic border token`, async ({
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
            (await partStyle(page, 'Enable notifications', 'border-top-color')) ===
            (await probeColor(page, 'border', 'var(--aurora-color-border)')),
        )
        .toBe(true);
    });
  }

  test('AC-6.T2 When a consumer sets --aurora-switch-track-border on the host, Then the track uses it', async ({
    page,
    request,
  }) => {
    // The switch token list names the track border `--aurora-switch-track-border` (no plain `-border`).
    await openStory(page, request, 'Playground');
    await page
      .locator('au-switch')
      .first()
      .evaluate((el) => el.style.setProperty('--aurora-switch-track-border', 'rgb(1, 2, 3)'));

    await expect
      .poll(() => partStyle(page, 'Enable notifications', 'border-top-color'))
      .toBe('rgb(1, 2, 3)');
  });

  test('AC-6.T3 When forced colors are active, Then an on switch uses Highlight and the thumb position differs from off', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');

    await expect
      .poll(() => partStyle(page, 'On', 'background-color'))
      .toBe(await probeColor(page, 'background', 'Highlight'));
    expect(await partStyle(page, 'Default', 'background-color')).not.toBe(
      await partStyle(page, 'On', 'background-color'),
    );
    expect(await partStyle(page, 'On', 'border-top-color')).toBe(
      await probeColor(page, 'border', 'Highlight'),
    );
    expect(await partStyle(page, 'On', 'background-color', 'thumb')).toBe(
      await probeColor(page, 'background', 'HighlightText'),
    );

    // The thumb position is the non-color cue.
    expect(await thumbOffset(page, 'On')).toBeGreaterThan(await thumbOffset(page, 'Default'));
  });

  test('AC-6.T4 When reduced motion is requested, Then every transition duration of track and thumb is 0s', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    expect(await partStyle(page, 'Enable notifications', 'transition-duration')).not.toMatch(
      /^(0s(, )?)+$/,
    );

    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const part of ['track', 'thumb']) {
      const durations = await partStyle(page, 'Enable notifications', 'transition-duration', part);
      const list = durations.split(',').map((value) => value.trim());
      expect(
        list.every((value) => value === '0s'),
        `${part}: ${durations}`,
      ).toBe(true);
    }
  });

  for (const story of ['Playground', 'Variants', 'Usage']) {
    test(`AC-6.T5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, story);
      await expect(page.locator('au-switch').first()).toBeVisible();
      await expect(
        page.locator('au-switch').first().locator('input[type="checkbox"][role="switch"]'),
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

  test('AC-6.T6 When the disabled fieldset is enabled again, Then the switch becomes enabled', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const toggle = control(page, 'Fieldset switch');
    await expect(toggle).toBeDisabled();

    await page.locator('#switch-disabled-fieldset').evaluate((fieldset) => {
      (fieldset as HTMLFieldSetElement).disabled = false;
    });
    await expect(toggle).toBeEnabled();
  });
});

test.describe('Given the au-switch stories', () => {
  test('When the Storybook catalogue is read, Then au-switch has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Switch')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-switch in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Switch', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['states', 'content', 'rtl', 'form']);
    for (const section of ['states', 'content', 'rtl', 'form']) {
      await expect(page.locator(`[data-section="${section}"] au-switch`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();
  });
});
