import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Select';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;

// AC-2.S16 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type SelectHost = HTMLElement & {
  value: string;
  required: boolean;
  setFocus: () => Promise<void>;
};

interface RecordedEvent {
  type: string;
  select: string;
  composed: boolean;
  entries: string[][];
}

declare global {
  interface Window {
    __selectEvents?: RecordedEvent[];
  }
}

// The ready selectors are story wrappers, not `au-select`, so a missing component fails on the
// behavioral assertions of each test instead of in this helper.
async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector: string,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
}

/** Record `input`/`change` from au-select hosts, and form submit/reset, at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__selectEvents = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === 'AU-SELECT') {
          window.__selectEvents?.push({
            type,
            select: target.getAttribute('name') ?? target.getAttribute('label') ?? '',
            composed: event.composed,
            entries: [],
          });
        }
      });
    }
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const entries: string[][] = [];
        if (type === 'submit') {
          new FormData(event.target as HTMLFormElement).forEach((value, key) =>
            entries.push([key, String(value)]),
          );
        }
        window.__selectEvents?.push({ type, select: '', composed: false, entries });
      });
    }
  });
}

async function openFormStory(page: Page, request: APIRequestContext): Promise<void> {
  await openStory(page, request, 'Usage', '#select-form');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
  await recordEvents(page);
}

const events = (page: Page, ...types: string[]): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__selectEvents ?? []).filter((event) => wanted.includes(event.type)),
    types,
  );

/** The visible label may carry a trailing required marker, so match the label text exactly around it. */
const control = (page: Page, label: string): Locator =>
  page.getByLabel(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\*?$`));

const host = (page: Page, label: string): Locator => page.locator(`au-select[label="${label}"]`);
const hostValue = (locator: Locator): Promise<string> =>
  locator.evaluate((element) => (element as SelectHost).value);

/** Insert a focusable button before the first au-select. */
async function addNeighbour(page: Page): Promise<void> {
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.id = 'before';
    button.textContent = 'before';
    document.querySelector('au-select')?.before(button);
  });
}

/** Computed color of a probe styled with the same expression, under the current page state. */
async function probeColor(
  page: Page,
  property: 'border' | 'color',
  color: string,
): Promise<string> {
  return page.evaluate(
    ([prop, value]) => {
      const probe = document.createElement('div');
      if (prop === 'border') probe.style.border = `1px solid ${value}`;
      else probe.style.color = value as string;
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const computed = prop === 'border' ? style.borderTopColor : style.color;
      probe.remove();
      return computed;
    },
    [property, color] as const,
  );
}

const controlStyle = (page: Page, label: string, property: string): Promise<string> =>
  control(page, label).evaluate(
    (element, prop) => getComputedStyle(element).getPropertyValue(prop),
    property,
  );

/** Computed style of a part inside the shadow root of the au-select with this label. */
const partStyle = (page: Page, label: string, part: string, property: string): Promise<string> =>
  host(page, label).evaluate(
    (element, [partName, prop]) => {
      const target = element.shadowRoot?.querySelector(`[part="${partName}"]`);
      if (!target) throw new Error(`part "${partName}" not found`);
      return getComputedStyle(target).getPropertyValue(prop as string);
    },
    [part, property] as const,
  );

test.describe('Given au-select', () => {
  test('AC-2.S9 When the user selects Germany, Then the host value is de, the composed input and one host change reach the document', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', '#select-playground');
    const select = control(page, 'Country');
    await expect(select).toBeVisible();
    await recordEvents(page);

    await select.selectOption('de');

    expect(await hostValue(host(page, 'Country'))).toBe('de');
    await expect(select).toHaveValue('de');
    const inputs = await events(page, 'input');
    expect(inputs.length).toBeGreaterThan(0);
    expect(inputs.every((event) => event.composed)).toBe(true);
    expect(await events(page, 'change')).toHaveLength(1);
  });

  test('AC-2.S10 When an option is disabled, Then it is reported disabled and selecting it fails without changing the value', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', '#select-playground');
    await expect(control(page, 'Country')).toBeVisible();
    await expect(page.getByRole('option', { name: 'France' })).toBeDisabled();

    await expect(control(page, 'Country').selectOption('fr', { timeout: 1_000 })).rejects.toThrow();

    expect(await hostValue(host(page, 'Country'))).toBe('');
  });

  test('AC-2.S11 When the form is submitted, Then FormData has the selection, but not the disabled select or the one in a disabled fieldset', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await expect(control(page, 'Country')).toBeVisible();
    await control(page, 'Country').selectOption('Italy');
    await control(page, 'Country').selectOption('de');

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    expect(submit?.entries).toEqual([
      ['country', 'de'],
      ['region', ''],
    ]);
  });

  test('AC-2.S12 When the form resets after choosing Italy, Then the selected option de returns and no change fires', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const country = control(page, 'Country');
    await expect(country).toHaveValue('de');
    await country.selectOption('Italy');
    await expect(country).toHaveValue('Italy');
    const changesBefore = (await events(page, 'change')).length;

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect(country).toHaveValue('de');
    expect(await hostValue(host(page, 'Country'))).toBe('de');
    expect(await events(page, 'reset')).toHaveLength(1);
    expect(await events(page, 'change')).toHaveLength(changesBefore);
  });

  test('AC-2.S13 When a required select shows the placeholder, Then the form is invalid until an option is chosen and a failed submit marks it invalid', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const form = page.locator('#select-form');
    const valid = () => form.evaluate((element) => (element as HTMLFormElement).checkValidity());
    await expect(control(page, 'Region')).toBeVisible();
    expect(await valid()).toBe(true);

    await host(page, 'Region').evaluate((element) => {
      (element as SelectHost).required = true;
    });
    await expect.poll(valid).toBe(false);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    expect(await events(page, 'submit')).toHaveLength(0);
    await expect(control(page, 'Region')).toHaveAttribute('aria-invalid', 'true');

    await control(page, 'Region').selectOption('north');
    await expect.poll(valid).toBe(true);
    await expect(control(page, 'Region')).not.toHaveAttribute('aria-invalid');
  });

  test('AC-2.S14 When Tab reaches it or setFocus() runs, Then the native select is focused and the host is the active element', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', '#select-playground');
    await expect(control(page, 'Country')).toBeVisible();
    await addNeighbour(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    const country = host(page, 'Country');
    const focusState = () =>
      country.evaluate((element) => ({
        hostIsActive: document.activeElement === element,
        innerIsActive: element.shadowRoot?.activeElement?.tagName === 'SELECT',
      }));
    expect(await focusState()).toEqual({ hostIsActive: true, innerIsActive: true });

    await page.locator('#before').focus();
    expect(await focusState()).toEqual({ hostIsActive: false, innerIsActive: false });
    await country.evaluate((element) => (element as SelectHost).setFocus());
    expect(await focusState()).toEqual({ hostIsActive: true, innerIsActive: true });
  });

  test('AC-2.S15 When the options are grouped, Then the combobox exposes the group options once and the light-DOM options are not exposed again', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#select-groups');
    const combobox = page.getByRole('combobox', { name: 'Destination' });
    await expect(combobox).toHaveCount(1);
    await expect(combobox.getByRole('option')).toHaveText([
      'Choose…',
      'Germany',
      'France',
      'Japan',
      'South Korea',
    ]);
    await expect(page.getByRole('option', { name: 'Japan' })).toHaveCount(1);

    // The browser's own accessibility tree must hold each option once as well.
    const client = await page.context().newCDPSession(page);
    await client.send('Accessibility.enable');
    const { nodes } = await client.send('Accessibility.getFullAXTree');
    const exposed = nodes.filter(
      (node) => !node.ignored && node.role?.value === 'option' && node.name?.value === 'Japan',
    );
    expect(exposed).toHaveLength(1);
  });

  test('AC-2.S16 When the page is left and revisited through history, Then the chosen option is restored', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls (Q8).
    await openRestoreFixture(
      page,
      'au-select',
      '<au-select name="country" label="Country"><option value="">Choose…</option><option value="de">Germany</option><optgroup label="Other"><option>Italy</option></optgroup></au-select>',
    );
    const select = control(page, 'Country');
    await expect(select).toHaveValue('');
    await select.selectOption('Italy');
    await expect(select).toHaveValue('Italy');

    await leaveAndReturnThroughHistory(page, 'au-select');

    await expect(control(page, 'Country')).toHaveValue('Italy');
  });

  test('AC-2.S17 When the layout is right-to-left, Then the chevron sits in the left half of the control; left-to-right it sits in the right half', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants', '#select-variants');
    await expect(control(page, 'Right to left')).toBeVisible();

    const boxes = (label: string) =>
      host(page, label).evaluate((element) => {
        const rect = (name: string) => {
          const part = element.shadowRoot?.querySelector(`[part="${name}"]`);
          if (!part) throw new Error(`part "${name}" not found`);
          const { left, right, width } = part.getBoundingClientRect();
          return { left, right, width };
        };
        return { control: rect('control'), chevron: rect('chevron') };
      });

    const rtl = await boxes('Right to left');
    expect(rtl.chevron.width).toBeGreaterThan(0);
    expect(rtl.chevron.left).toBeGreaterThanOrEqual(rtl.control.left);
    expect(rtl.chevron.right).toBeLessThanOrEqual(rtl.control.left + rtl.control.width / 2);

    const ltr = await boxes('Left to right');
    expect(ltr.chevron.width).toBeGreaterThan(0);
    expect(ltr.chevron.left).toBeGreaterThanOrEqual(ltr.control.left + ltr.control.width / 2);
    expect(ltr.chevron.right).toBeLessThanOrEqual(ltr.control.right);
  });

  test('Extra check without an AC ID: When an option is appended after render, Then the user can select it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', '#select-playground');
    await expect(control(page, 'Country')).toBeVisible();

    await host(page, 'Country').evaluate((element) => {
      const option = document.createElement('option');
      option.value = 'es';
      option.textContent = 'Spain';
      element.append(option);
    });

    await control(page, 'Country').selectOption('es');
    expect(await hostValue(host(page, 'Country'))).toBe('es');
  });
});

test.describe('Given au-select theming and accessibility', () => {
  for (const theme of THEMES) {
    test(`AC-2.ST1 When the ${theme} theme is active, Then the control border equals the semantic border token`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground', '#select-playground');
      await expect(control(page, 'Country')).toBeVisible();
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);

      // Poll: the border color transitions after a theme switch.
      await expect
        .poll(
          async () =>
            (await controlStyle(page, 'Country', 'border-top-color')) ===
            (await probeColor(page, 'border', 'var(--aurora-color-border)')),
        )
        .toBe(true);
    });
  }

  test('AC-2.ST2 When a consumer sets --aurora-select-border on the host, Then the native control uses it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', '#select-playground');
    await expect(control(page, 'Country')).toBeVisible();
    await host(page, 'Country').evaluate((element) =>
      element.style.setProperty('--aurora-select-border', 'rgb(1, 2, 3)'),
    );

    await expect.poll(() => controlStyle(page, 'Country', 'border-top-color')).toBe('rgb(1, 2, 3)');
  });

  test('AC-2.ST3 When forced colors are active, Then the border uses FieldText, invalid uses Mark with a thicker border and the chevron uses ButtonText', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants', '#select-variants');
    await expect(control(page, 'Default')).toBeVisible();

    await expect
      .poll(() => controlStyle(page, 'Default', 'border-top-color'))
      .toBe(await probeColor(page, 'border', 'FieldText'));
    await expect
      .poll(() => controlStyle(page, 'Invalid', 'border-top-color'))
      .toBe(await probeColor(page, 'border', 'Mark'));
    expect(await controlStyle(page, 'Invalid', 'border-top-color')).not.toBe(
      await controlStyle(page, 'Default', 'border-top-color'),
    );

    const invalidWidth = parseFloat(await controlStyle(page, 'Invalid', 'border-top-width'));
    const defaultWidth = parseFloat(await controlStyle(page, 'Default', 'border-top-width'));
    expect(invalidWidth).toBeGreaterThan(defaultWidth);

    expect(await partStyle(page, 'Default', 'chevron', 'color')).toBe(
      await probeColor(page, 'color', 'ButtonText'),
    );
  });

  test('AC-2.ST4 When reduced motion is requested, Then every transition duration of the control is 0s', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground', '#select-playground');
    await expect(control(page, 'Country')).toBeVisible();
    expect(await controlStyle(page, 'Country', 'transition-duration')).not.toMatch(/^(0s(, )?)+$/);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const durations = await controlStyle(page, 'Country', 'transition-duration');
    const list = durations.split(',').map((value) => value.trim());
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((value) => value === '0s')).toBe(true);
  });

  const AXE_STORIES = [
    ['Playground', '#select-playground'],
    ['Variants', '#select-variants'],
    ['Usage', '#select-form'],
  ] as const;
  for (const [story, readySelector] of AXE_STORIES) {
    test(`AC-2.ST5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, story, readySelector);
      await expect(page.getByRole('combobox').first()).toBeVisible();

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

  test('AC-2.ST6 When the disabled fieldset is enabled again, Then the select becomes enabled', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const select = control(page, 'Fieldset country');
    await expect(select).toBeDisabled();

    await page.locator('#select-disabled-fieldset').evaluate((fieldset) => {
      (fieldset as HTMLFieldSetElement).disabled = false;
    });
    await expect(select).toBeEnabled();
  });
});

test.describe('Given the au-select stories', () => {
  test('When the Storybook catalogue is read, Then au-select has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Select')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-select in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Select', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['size', 'states', 'groups', 'direction', 'form']);
    for (const section of ['size', 'states', 'groups', 'direction', 'form']) {
      await expect(page.locator(`[data-section="${section}"] au-select`).first()).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();
  });
});
