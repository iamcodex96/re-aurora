import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Radio Group';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;

// AC-2.R25 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type GroupHost = HTMLElement & { value: string | undefined; required: boolean };

interface RecordedEvent {
  type: string;
  group: string;
  entries: string[][];
}

declare global {
  interface Window {
    __radioEvents?: RecordedEvent[];
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-radio-group >> nth=0',
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
  // The radios are upgraded and the group has written their roles and tab stop.
  await expect(page.getByRole('radio').first()).toBeVisible();
}

/** Record `input`/`change` from au-radio-group hosts, and form submit/reset, at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__radioEvents = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === 'AU-RADIO-GROUP') {
          window.__radioEvents?.push({
            type,
            group: target.getAttribute('name') ?? target.getAttribute('label') ?? '',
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
        window.__radioEvents?.push({ type, group: '', entries });
      });
    }
  });
}

async function openFormStory(page: Page, request: APIRequestContext): Promise<void> {
  await openStory(page, request, 'Usage', '#radio-form');
  await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
  await recordEvents(page);
}

const events = (page: Page, ...types: string[]): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__radioEvents ?? []).filter((event) => wanted.includes(event.type)),
    types,
  );
const eventTypes = async (page: Page, ...types: string[]): Promise<string[]> =>
  (await events(page, ...types)).map((event) => event.type);

const group = (page: Page, name: string): Locator => page.getByRole('radiogroup', { name });
// The radios are light-DOM children of the group host, not descendants of the radiogroup element
// in its shadow root, so they are scoped through the host's label.
const radio = (page: Page, groupName: string, name: string): Locator =>
  page.locator(`au-radio-group[label="${groupName}"]`).getByRole('radio', { name, exact: true });
const host = (page: Page, name: string): Locator => page.locator(`au-radio-group[name="${name}"]`);
const groupValue = (locator: Locator): Promise<string | undefined> =>
  locator.evaluate((element) => (element as GroupHost).value);

/** Insert a focusable button before and after the first group. */
async function addNeighbours(page: Page): Promise<void> {
  await page.evaluate(() => {
    const first = document.querySelector('au-radio-group');
    for (const [id, place] of [
      ['before', 'before'],
      ['after', 'after'],
    ] as const) {
      const button = document.createElement('button');
      button.id = id;
      button.textContent = id;
      first?.[place](button);
    }
  });
}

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

/** Computed style of a radio's indicator (or its pseudo-element), in the given group. */
const indicatorStyle = (
  radioLocator: Locator,
  property: string,
  pseudo: string | null = null,
): Promise<string> =>
  radioLocator.evaluate(
    (element, [prop, pseudoElement]) => {
      const indicator = element.shadowRoot?.querySelector('[part="indicator"]');
      if (!indicator) throw new Error('indicator part not found');
      return getComputedStyle(indicator, pseudoElement).getPropertyValue(prop as string);
    },
    [property, pseudo] as const,
  );

test.describe('Given au-radio-group keyboard and pointer behavior', () => {
  test('AC-2.R14 When Tab enters the group, Then there is one tab stop: the first radio, or the checked one', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await addNeighbours(page);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(radio(page, 'Plan', 'Basic')).toBeFocused();
    await expect(radio(page, 'Plan', 'Basic')).not.toBeChecked();

    // Only one tab stop for the whole group.
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();

    // With Pro checked, Tab lands on it, and so does Shift+Tab from the next control.
    await host(page, 'plan').evaluate((element) => {
      (element as GroupHost).value = 'b';
    });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(radio(page, 'Plan', 'Pro')).toBeFocused();
    await page.locator('#after').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(radio(page, 'Plan', 'Pro')).toBeFocused();
  });

  test('AC-2.R15 When an arrow key is pressed, Then focus and selection move and one input then one change fire', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    await radio(page, 'Plan', 'Basic').focus();

    await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Plan', 'Pro')).toBeFocused();
    await expect(radio(page, 'Plan', 'Pro')).toBeChecked();
    expect(await eventTypes(page, 'input', 'change')).toEqual(['input', 'change']);
    expect(await groupValue(host(page, 'plan'))).toBe('b');

    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Plan', 'Team')).toBeFocused();
    await expect(radio(page, 'Plan', 'Team')).toBeChecked();
    await expect(radio(page, 'Plan', 'Pro')).not.toBeChecked();
    expect(await eventTypes(page, 'input', 'change')).toEqual([
      'input',
      'change',
      'input',
      'change',
    ]);

    await page.keyboard.press('ArrowUp');
    await expect(radio(page, 'Plan', 'Pro')).toBeFocused();
    await expect(radio(page, 'Plan', 'Pro')).toBeChecked();
    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, 'Plan', 'Basic')).toBeFocused();
    await expect(radio(page, 'Plan', 'Basic')).toBeChecked();
    expect(await eventTypes(page, 'change')).toHaveLength(4);
  });

  test('AC-2.R16 When an arrow key passes either end, Then focus and selection wrap', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await radio(page, 'Plan', 'Team').focus();

    await page.keyboard.press('ArrowDown');
    await expect(radio(page, 'Plan', 'Basic')).toBeFocused();
    await expect(radio(page, 'Plan', 'Basic')).toBeChecked();

    await page.keyboard.press('ArrowUp');
    await expect(radio(page, 'Plan', 'Team')).toBeFocused();
    await expect(radio(page, 'Plan', 'Team')).toBeChecked();
  });

  test('AC-2.R17 When the middle radio is disabled, Then arrows skip it and clicking it does nothing', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    await recordEvents(page);
    const name = 'Disabled radio';
    await radio(page, name, 'Basic').focus();

    await page.keyboard.press('ArrowDown');
    await expect(radio(page, name, 'Team')).toBeFocused();
    await expect(radio(page, name, 'Team')).toBeChecked();
    expect(await eventTypes(page, 'input', 'change')).toEqual(['input', 'change']);

    await expect(radio(page, name, 'Pro')).toHaveAttribute('aria-disabled', 'true');
    await expect(radio(page, name, 'Pro')).not.toHaveAttribute('tabindex');
    // The radio reports itself disabled, so Playwright's actionability check needs force.
    await radio(page, name, 'Pro').click({ force: true });

    await expect(radio(page, name, 'Pro')).not.toBeFocused();
    await expect(radio(page, name, 'Pro')).not.toBeChecked();
    await expect(radio(page, name, 'Team')).toBeChecked();
    expect(await eventTypes(page, 'input', 'change')).toEqual(['input', 'change']);
  });

  test('AC-2.R18 When the layout is right-to-left, Then ArrowLeft selects the next radio and ArrowRight goes back', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#radio-rtl au-radio-group');
    const name = 'Right to left';
    await radio(page, name, 'Basic').focus();

    await page.keyboard.press('ArrowLeft');
    await expect(radio(page, name, 'Pro')).toBeFocused();
    await expect(radio(page, name, 'Pro')).toBeChecked();

    await page.keyboard.press('ArrowRight');
    await expect(radio(page, name, 'Basic')).toBeFocused();
    await expect(radio(page, name, 'Basic')).toBeChecked();

    // Left to right is the mirror image.
    await radio(page, 'Horizontal', 'Basic').focus();
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Horizontal', 'Pro')).toBeFocused();
  });

  test('AC-2.R19 When Space or a click selects an unchecked radio, Then it is checked with one change; the checked radio does nothing', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    // Make the page scrollable so a default Space scroll would be observable.
    await page.evaluate(() => {
      document.body.style.minHeight = '300vh';
    });
    await addNeighbours(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(radio(page, 'Plan', 'Basic')).toBeFocused();
    await expect(radio(page, 'Plan', 'Basic')).not.toBeChecked();

    await page.keyboard.press('Space');
    await expect(radio(page, 'Plan', 'Basic')).toBeChecked();
    expect(await eventTypes(page, 'change')).toHaveLength(1);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Space on the checked radio does nothing.
    await page.keyboard.press('Space');
    expect(await eventTypes(page, 'change')).toHaveLength(1);

    // Clicking the label text of an unchecked radio.
    await page.locator('au-radio-group[label="Plan"]').getByText('Pro', { exact: true }).click();
    await expect(radio(page, 'Plan', 'Pro')).toBeChecked();
    await expect(radio(page, 'Plan', 'Pro')).toBeFocused();
    expect(await eventTypes(page, 'change')).toHaveLength(2);

    // Clicking the checked radio fires nothing.
    await page.locator('au-radio-group[label="Plan"]').getByText('Pro', { exact: true }).click();
    expect(await eventTypes(page, 'input', 'change')).toEqual([
      'input',
      'change',
      'input',
      'change',
    ]);
  });

  test('AC-2.R20 When Ctrl, Alt or Meta is held with an arrow key, Then the selection does not change', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    await radio(page, 'Plan', 'Basic').focus();

    for (const combo of ['Control+ArrowDown', 'Alt+ArrowDown', 'Meta+ArrowDown']) {
      await page.keyboard.press(combo);
    }

    await expect(radio(page, 'Plan', 'Basic')).toBeFocused();
    for (const name of ['Basic', 'Pro', 'Team']) {
      await expect(radio(page, 'Plan', name)).not.toBeChecked();
    }
    expect(await eventTypes(page, 'input', 'change')).toEqual([]);
  });

  test('AC-2.R27 When the last radio of one group gets ArrowDown, Then focus wraps inside it and the next group is untouched', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    await radio(page, 'Default', 'Team').focus();

    await page.keyboard.press('ArrowDown');

    await expect(radio(page, 'Default', 'Basic')).toBeFocused();
    await expect(radio(page, 'Default', 'Basic')).toBeChecked();
    const neighbour = group(page, 'With hint');
    expect(await neighbour.evaluate((element) => element.getRootNode() instanceof ShadowRoot)).toBe(
      true,
    );
    for (const name of ['Basic', 'Pro', 'Team']) {
      await expect(radio(page, 'With hint', name)).not.toBeChecked();
    }
    await expect(radio(page, 'With hint', 'Basic')).toHaveAttribute('tabindex', '0');
    await expect(radio(page, 'With hint', 'Pro')).toHaveAttribute('tabindex', '-1');
    expect(await groupValue(page.locator('au-radio-group[label="With hint"]'))).toBeUndefined();
  });
});

test.describe('Given au-radio-group in a form', () => {
  test('AC-2.R21 When submitted, Then FormData has the selection only; empty, disabled and fieldset-disabled groups add nothing', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await radio(page, 'Plan', 'Pro').click();
    await expect(radio(page, 'Plan', 'Pro')).toBeChecked();

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    expect(submit?.entries).toEqual([['plan', 'b']]);
  });

  test('AC-2.R22 When the form resets, Then each group returns to its initial value and no change fires', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    await radio(page, 'Plan', 'Team').click();
    await radio(page, 'Size', 'Medium').click();
    await expect(radio(page, 'Plan', 'Team')).toBeChecked();
    await expect(radio(page, 'Size', 'Medium')).toBeChecked();
    const changesBefore = (await events(page, 'change')).length;

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect(radio(page, 'Plan', 'Basic')).toBeChecked();
    await expect(radio(page, 'Plan', 'Team')).not.toBeChecked();
    await expect(radio(page, 'Plan', 'Basic')).toHaveAttribute('tabindex', '0');
    // A group that started empty is cleared again, and its first radio is the tab stop.
    await expect(radio(page, 'Size', 'Medium')).not.toBeChecked();
    await expect(radio(page, 'Size', 'Small')).toHaveAttribute('tabindex', '0');
    expect(await groupValue(host(page, 'plan'))).toBe('a');
    expect(await groupValue(host(page, 'size'))).toBeUndefined();
    expect(await events(page, 'reset')).toHaveLength(1);
    expect(await events(page, 'change')).toHaveLength(changesBefore);
  });

  test('AC-2.R23 When a required group has no selection, Then the form is invalid, reportValidity focuses its first radio and a failed submit marks it invalid', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const form = page.locator('#radio-form');
    const valid = () => form.evaluate((element) => (element as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(true);

    await host(page, 'size').evaluate((element) => {
      (element as GroupHost).required = true;
    });
    expect(await valid()).toBe(false);

    await form.evaluate((element) => (element as HTMLFormElement).reportValidity());
    await expect(radio(page, 'Size', 'Small')).toBeFocused();

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    expect(await events(page, 'submit')).toHaveLength(0);
    await expect(group(page, 'Size')).toHaveAttribute('aria-invalid', 'true');

    await radio(page, 'Size', 'Large').click();
    expect(await valid()).toBe(true);
    await expect(group(page, 'Size')).not.toHaveAttribute('aria-invalid');
  });

  test('AC-2.R24 and AC-2.RT6 When the fieldset is disabled, Then no radio is focusable; when re-enabled, Then the tab stop returns and arrows work', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const name = 'Fieldset group';
    for (const label of ['Basic', 'Pro', 'Team']) {
      await expect(radio(page, name, label)).toHaveAttribute('aria-disabled', 'true');
      await expect(radio(page, name, label)).not.toHaveAttribute('tabindex');
    }

    // Tab from the last enabled radio skips both disabled groups.
    await radio(page, 'Size', 'Small').focus();
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() =>
        document.querySelector('#radio-disabled-fieldset')?.contains(document.activeElement),
      ),
    ).toBe(false);
    await radio(page, name, 'Pro').click({ force: true });
    await expect(radio(page, name, 'Pro')).not.toBeFocused();
    await expect(radio(page, name, 'Pro')).toBeChecked();

    await page.locator('#radio-disabled-fieldset').evaluate((fieldset) => {
      (fieldset as HTMLFieldSetElement).disabled = false;
    });

    await expect(radio(page, name, 'Pro')).toHaveAttribute('tabindex', '0');
    await expect(radio(page, name, 'Pro')).not.toHaveAttribute('aria-disabled');
    await radio(page, name, 'Pro').focus();
    await page.keyboard.press('ArrowDown');
    await expect(radio(page, name, 'Team')).toBeFocused();
    await expect(radio(page, name, 'Team')).toBeChecked();
  });

  test('AC-2.R21 When a group is disabled, Then its radios cannot be selected and it adds no FormData entry', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const name = 'Disabled group';
    await radio(page, name, 'Team').click({ force: true });
    await expect(radio(page, name, 'Team')).not.toBeChecked();
    await expect(radio(page, name, 'Pro')).toBeChecked();
    expect(await events(page, 'change')).toHaveLength(0);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect.poll(async () => (await events(page, 'submit')).length).toBe(1);
    const [submit] = await events(page, 'submit');
    expect(submit?.entries.map(([key]) => key)).not.toContain('disabled-group');
    expect(submit?.entries.map(([key]) => key)).not.toContain('fieldset-group');
  });

  test('AC-2.R25 When the page is left and revisited through history, Then the selection is restored', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls (Q8).
    const modules = ['au-radio-group', 'au-radio'];
    await openRestoreFixture(
      page,
      modules,
      '<au-radio-group name="plan" label="Plan"><au-radio value="a" label="Basic"></au-radio><au-radio value="b" label="Pro"></au-radio><au-radio value="c" label="Team"></au-radio></au-radio-group>',
    );
    await expect(radio(page, 'Plan', 'Basic')).toHaveAttribute('tabindex', '0');
    await radio(page, 'Plan', 'Team').click();
    await expect(radio(page, 'Plan', 'Team')).toBeChecked();

    await leaveAndReturnThroughHistory(page, modules);

    await expect(radio(page, 'Plan', 'Team')).toBeChecked();
    await expect(radio(page, 'Plan', 'Basic')).not.toBeChecked();
    await expect(radio(page, 'Plan', 'Team')).toHaveAttribute('tabindex', '0');
  });
});

test.describe('Given au-radio-group accessibility semantics', () => {
  test('AC-2.R26 When the group is read through the accessibility tree, Then its AX children are the three named radios and no position or size is authored', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await expect(page.getByRole('radio')).toHaveCount(3);
    await expect(group(page, 'Plan')).toMatchAriaSnapshot(`
      - radiogroup "Plan":
        - radio "Basic"
        - radio "Pro"
        - radio "Team"
    `);

    // Position ("2 of 3") is computed by the browser from this tree, not authored on the radios.
    await expect(page.locator('au-radio[aria-posinset], au-radio[aria-setsize]')).toHaveCount(0);

    // Chromium's CDP does not report the computed posinset/setsize as AX node properties (probed:
    // a radio node only lists `focusable` and `checked`). What CDP does expose is the structure the
    // browser derives them from: the three radios are the radiogroup's children, in order.
    const client = await page.context().newCDPSession(page);
    await client.send('Accessibility.enable');
    const { nodes } = await client.send('Accessibility.getFullAXTree');
    const radiogroup = nodes.find(
      (node) => node.role?.value === 'radiogroup' && node.name?.value === 'Plan' && !node.ignored,
    );
    expect(radiogroup, 'the Plan radiogroup must be in the accessibility tree').toBeDefined();
    const children = (radiogroup?.childIds ?? []).map((id) =>
      nodes.find((node) => node.nodeId === id),
    );
    expect(children.map((node) => [node?.role?.value, node?.name?.value])).toEqual([
      ['radio', 'Basic'],
      ['radio', 'Pro'],
      ['radio', 'Team'],
    ]);
  });
});

test.describe('Given au-radio-group theming and accessibility', () => {
  for (const theme of THEMES) {
    test(`AC-2.RT1 When the ${theme} theme is active, Then the indicator border equals the semantic border token`, async ({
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
            (await indicatorStyle(radio(page, 'Plan', 'Basic'), 'border-top-color')) ===
            (await probeColor(page, 'border', 'var(--aurora-color-border)')),
        )
        .toBe(true);
    });
  }

  test('AC-2.RT2 When a consumer sets --aurora-radio-border on a radio, Then its indicator uses it', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await radio(page, 'Plan', 'Basic').evaluate((element) =>
      element.style.setProperty('--aurora-radio-border', 'rgb(1, 2, 3)'),
    );

    await expect
      .poll(() => indicatorStyle(radio(page, 'Plan', 'Basic'), 'border-top-color'))
      .toBe('rgb(1, 2, 3)');
  });

  test('AC-2.RT3 When forced colors are active, Then checked uses Highlight with a visible inner dot and disabled uses GrayText', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');
    const checked = radio(page, 'Disabled radio', 'Basic');
    const unchecked = radio(page, 'Disabled radio', 'Team');
    const disabled = radio(page, 'Disabled radio', 'Pro');
    const disabledChecked = radio(page, 'Disabled group', 'Pro');

    await expect
      .poll(() => indicatorStyle(checked, 'background-color'))
      .toBe(await probeColor(page, 'background', 'Highlight'));
    expect(await indicatorStyle(unchecked, 'background-color')).not.toBe(
      await indicatorStyle(checked, 'background-color'),
    );
    expect(await indicatorStyle(checked, 'border-top-color')).toBe(
      await probeColor(page, 'border', 'Highlight'),
    );

    // The inner dot is the non-color cue: absent when unchecked, HighlightText when checked.
    expect(await indicatorStyle(unchecked, 'opacity', '::after')).toBe('0');
    expect(await indicatorStyle(checked, 'opacity', '::after')).toBe('1');
    expect(await indicatorStyle(checked, 'background-color', '::after')).toBe(
      await probeColor(page, 'background', 'HighlightText'),
    );

    // Invalid: Mark, with a thicker border as the non-color cue.
    const invalid = radio(page, 'Invalid', 'Basic');
    expect(await indicatorStyle(invalid, 'border-top-color')).toBe(
      await probeColor(page, 'border', 'Mark'),
    );
    expect(await indicatorStyle(invalid, 'border-top-width')).toBe('3px');
    expect(await indicatorStyle(unchecked, 'border-top-width')).toBe('1px');

    expect(await indicatorStyle(disabled, 'border-top-color')).toBe(
      await probeColor(page, 'border', 'GrayText'),
    );
    expect(await indicatorStyle(disabledChecked, 'background-color')).toBe(
      await probeColor(page, 'background', 'GrayText'),
    );
  });

  test('AC-2.RT4 When reduced motion is requested, Then every transition duration of the indicator is 0s', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const basic = radio(page, 'Plan', 'Basic');
    expect(await indicatorStyle(basic, 'transition-duration')).not.toMatch(/^(0s(, )?)+$/);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const pseudo of [null, '::after']) {
      const durations = await indicatorStyle(basic, 'transition-duration', pseudo);
      const list = durations.split(',').map((value) => value.trim());
      expect(
        list.every((value) => value === '0s'),
        `${pseudo ?? 'indicator'}: ${durations}`,
      ).toBe(true);
    }
  });

  test('Extra check without an AC ID: When a radio is focused by keyboard, Then the indicator shows a focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await addNeighbours(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(radio(page, 'Plan', 'Basic')).toBeFocused();

    const basic = radio(page, 'Plan', 'Basic');
    const outline = await indicatorStyle(basic, 'outline-style');
    const shadow = await indicatorStyle(basic, 'box-shadow');
    expect(outline !== 'none' || shadow !== 'none').toBe(true);
  });

  test('AC-2.RT5 When axe runs on Forms/Radio Usage, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Radio', 'Usage'));
    await waitForStoryContent(page, 'au-radio-group >> nth=0');
    await expect(page.getByRole('radio').first()).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });

  for (const story of ['Playground', 'Variants', 'Usage']) {
    test(`AC-2.RT5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, story);
      await expect(page.locator('au-radio-group').first()).toBeVisible();
      await expect(page.getByRole('radiogroup').first()).toBeVisible();
      await expect(page.getByRole('radio').first()).toBeVisible();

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
});

test.describe('Given the au-radio-group stories', () => {
  test('When the Storybook catalogue is read, Then au-radio-group has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Radio Group')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-radio-group in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Radio Group', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['orientation', 'states', 'rtl', 'form']);
    for (const section of ['orientation', 'states', 'rtl', 'form']) {
      await expect(
        page.locator(`[data-section="${section}"] au-radio-group`).first(),
      ).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();
  });
});

test.describe('Given the au-radio stories', () => {
  test('When the Storybook catalogue is read, Then au-radio has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Radio')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the radio playground is rendered, Then the radios sit in a group and are driven by the controls', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Radio', 'Playground'));
    await waitForStoryContent(page, 'au-radio-group >> nth=0');

    await expect(page.getByRole('radio')).toHaveCount(3);
    await expect(page.getByRole('radio', { name: 'Standard post' })).toBeChecked();
  });

  test('When the usage story is rendered, Then it documents the label property, the slot and the disabled radio', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Radio', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['label', 'slot', 'states']);
    await expect(page.locator('[data-section="slot"] au-radio strong').first()).toBeVisible();
    await expect(page.locator('[data-section="states"] au-radio[disabled]')).toHaveCount(1);
  });

  test('When the variants story is rendered, Then checked, unchecked and disabled radios are shown', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Radio', 'Variants'));
    await waitForStoryContent(page, 'au-radio-group >> nth=0');

    await expect(page.getByRole('radio', { checked: true })).toHaveCount(2);
    await expect(page.locator('au-radio[disabled]')).toHaveCount(2);
  });
});
