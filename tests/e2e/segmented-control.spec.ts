import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { axSubtreeFlat } from './helpers/navigation';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import {
  THEMES,
  applyTheme,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Segmented Control';
const POLL = { timeout: 5000 };

// AC-7.SG15 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type ControlHost = HTMLElement & {
  value: string | undefined;
  values: string[];
  required: boolean;
};

interface RecordedEvent {
  type: string;
  /** The `id` of the event target, or its tag when it has none. */
  target: string;
  /** True when the event target is the control host itself. */
  onHost: boolean;
  entries: string[][];
}

declare global {
  interface Window {
    __segmentedEvents?: RecordedEvent[];
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-segmented-control >> nth=0',
): Promise<void> {
  await openStoryAt(page, request, TITLE, name, readySelector);
  // The options are upgraded and the group has written their roles and tab stop.
  await expect(page.locator('au-segmented-option[role]').first()).toBeVisible();
}

/** Record `input`/`change` from au-segmented-control hosts, and form submit/reset, at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__segmentedEvents = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === 'AU-SEGMENTED-CONTROL') {
          window.__segmentedEvents?.push({
            type,
            target: target.id || target.tagName,
            onHost: true,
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
        window.__segmentedEvents?.push({ type, target: '', onHost: false, entries });
      });
    }
  });
}

const events = (page: Page, ...types: string[]): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__segmentedEvents ?? []).filter((event) => wanted.includes(event.type)),
    types,
  );
const eventTypes = async (page: Page, ...types: string[]): Promise<string[]> =>
  (await events(page, ...types)).map((event) => event.type);

// The options are light-DOM children of the host, not descendants of the group element in its shadow
// root, so they are scoped through the host.
const control = (page: Page, selector: string): Locator => page.locator(selector);
const option = (host: Locator, name: string): Locator =>
  host.locator(`au-segmented-option[role]`).filter({ hasText: name }).first();
const optionByValue = (host: Locator, value: string): Locator =>
  host.locator(`au-segmented-option[value="${value}"]`);
const groupValue = (locator: Locator): Promise<string | undefined> =>
  locator.evaluate((element) => (element as ControlHost).value);
const groupValues = (locator: Locator): Promise<string[]> =>
  locator.evaluate((element) => (element as ControlHost).values);
const pressedValues = (locator: Locator): Promise<string[]> =>
  locator.evaluate((element) =>
    Array.from(element.querySelectorAll('au-segmented-option[aria-pressed="true"]')).map(
      (item) => item.getAttribute('value') ?? '',
    ),
  );

/** Insert a focusable button before and after the first group. */
async function addNeighbours(page: Page, selector = 'au-segmented-control'): Promise<void> {
  await page.evaluate((target) => {
    const first = document.querySelector(target);
    for (const [id, place] of [
      ['before', 'before'],
      ['after', 'after'],
    ] as const) {
      const button = document.createElement('button');
      button.id = id;
      button.textContent = id;
      first?.[place](button);
    }
  }, selector);
}

/** A computed style of an option host. */
const hostStyle = (locator: Locator, property: string): Promise<string> =>
  locator.evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

/** A computed style of the shadow `[part=group]` of a control. */
const groupStyle = (host: Locator, property: string): Promise<string> =>
  host.evaluate((element, prop) => {
    const group = element.shadowRoot?.querySelector('[part="group"]');
    if (!group) throw new Error('group part not found');
    return getComputedStyle(group).getPropertyValue(prop);
  }, property);

function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (value.startsWith('color(srgb')) {
    const [r = 0, g = 0, b = 0, a = 1] = numbers;
    return [r * 255, g * 255, b * 255, a];
  }
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return [r, g, b, a];
}

function luminance([r, g, b]: [number, number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(channels(foreground));
  const b = luminance(channels(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test.describe('Given au-segmented-control single-mode keyboard and pointer behavior', () => {
  test('AC-7.SG11 When Tab enters the group and arrows are pressed, Then focus and selection move and one input then one change reach the document with the host as target', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await addNeighbours(page);
    await recordEvents(page);
    const host = control(page, 'au-segmented-control');

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(option(host, 'List')).toBeFocused();
    await expect(option(host, 'List')).not.toBeChecked();

    await page.keyboard.press('ArrowRight');
    await expect(option(host, 'Grid')).toBeFocused();
    await expect(option(host, 'Grid')).toBeChecked();
    expect(await eventTypes(page, 'input', 'change')).toEqual(['input', 'change']);
    expect((await events(page, 'input', 'change')).every((event) => event.onHost)).toBe(true);
    expect(await groupValue(host)).toBe('grid');

    await page.keyboard.press('ArrowDown');
    await expect(option(host, 'Board')).toBeFocused();
    await expect(option(host, 'Board')).toBeChecked();
    expect(await eventTypes(page, 'input', 'change')).toHaveLength(4);

    // Wrap: ArrowRight from the last goes to the first, and ArrowLeft from the first to the last.
    await page.keyboard.press('ArrowRight');
    await expect(option(host, 'List')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(option(host, 'Board')).toBeFocused();
    await expect(option(host, 'Board')).toBeChecked();

    // Only one tab stop for the whole group.
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('AC-7.SG11 When Ctrl, Alt or Meta is held with an arrow key, Then nothing changes', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = control(page, 'au-segmented-control');
    await option(host, 'List').focus();

    for (const combo of ['Control+ArrowRight', 'Alt+ArrowRight', 'Meta+ArrowRight']) {
      await page.keyboard.press(combo);
    }

    await expect(option(host, 'List')).toBeFocused();
    for (const name of ['List', 'Grid', 'Board']) {
      await expect(option(host, name)).not.toBeChecked();
    }
    expect(await eventTypes(page, 'input', 'change')).toEqual([]);
  });

  test('AC-7.SG11 When Space or a click selects an unselected option, Then it is checked with one change; the checked option does nothing', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = control(page, 'au-segmented-control');
    await page.evaluate(() => {
      document.body.style.minHeight = '300vh';
    });
    await option(host, 'List').focus();

    await page.keyboard.press('Space');
    await expect(option(host, 'List')).toBeChecked();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    expect(await eventTypes(page, 'change')).toHaveLength(1);

    await option(host, 'Board').click();
    await expect(option(host, 'Board')).toBeChecked();
    await expect(option(host, 'Board')).toBeFocused();
    await option(host, 'Board').click();
    expect(await eventTypes(page, 'input', 'change')).toEqual([
      'input',
      'change',
      'input',
      'change',
    ]);
  });
});

test.describe('Given au-segmented-control in multiple mode', () => {
  test('AC-7.SG12 When arrows, Space, Enter, Home and End are pressed, Then focus moves without pressing and Space and Enter toggle with one input and one change each', async ({
    page,
    request,
  }) => {
    await openStory(
      page,
      request,
      'Usage',
      '[data-section="multiple"] au-segmented-control >> nth=0',
    );
    await recordEvents(page);
    await page.evaluate(() => {
      document.body.style.minHeight = '300vh';
    });
    const host = page.locator('[data-section="multiple"] au-segmented-control').first();
    const items = host.locator('au-segmented-option');
    await items.nth(0).focus();
    const scrollBefore = await page.evaluate(() => window.scrollY);

    await page.keyboard.press('ArrowRight');
    await expect(items.nth(1)).toBeFocused();
    expect(await pressedValues(host)).toEqual([]);
    expect(await eventTypes(page, 'input', 'change')).toEqual([]);

    await page.keyboard.press('Space');
    await expect(items.nth(1)).toHaveAttribute('aria-pressed', 'true');
    const handle = await items.nth(1).elementHandle();
    expect((await axNode(page, handle!)).pressed).toBe('true');
    expect(await eventTypes(page, 'input', 'change')).toEqual(['input', 'change']);
    // Space does not scroll the page (its default action is prevented).
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    expect(await groupValues(host)).toHaveLength(1);

    await page.keyboard.press('Enter');
    await expect(items.nth(1)).toHaveAttribute('aria-pressed', 'false');
    expect(await eventTypes(page, 'input', 'change')).toEqual([
      'input',
      'change',
      'input',
      'change',
    ]);
    expect(await groupValues(host)).toEqual([]);

    await page.keyboard.press('End');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Home');
    await expect(items.first()).toBeFocused();
    expect(await eventTypes(page, 'input', 'change')).toHaveLength(4);
  });

  test('AC-7.SG12 When focus is on the third option, Then Tab leaves the group and Shift+Tab returns to the third option', async ({
    page,
    request,
  }) => {
    await openStory(
      page,
      request,
      'Usage',
      '[data-section="multiple"] au-segmented-control >> nth=0',
    );
    const host = page.locator('[data-section="multiple"] au-segmented-control').first();
    const items = host.locator('au-segmented-option');

    // Initially the tab stop is the first enabled option.
    await expect(items.nth(0)).toHaveAttribute('tabindex', '0');
    await items.nth(0).focus();
    await page.keyboard.press('End');
    await expect(items.nth(2)).toBeFocused();
    await expect(items.nth(2)).toHaveAttribute('tabindex', '0');
    await expect(items.nth(0)).toHaveAttribute('tabindex', '-1');

    await page.keyboard.press('Tab');
    expect(await host.evaluate((element) => element.contains(document.activeElement))).toBe(false);
    await page.keyboard.press('Shift+Tab');
    await expect(items.nth(2)).toBeFocused();
  });

  test('AC-7.SG12 When an option is clicked in multiple mode, Then it toggles and is focused', async ({
    page,
    request,
  }) => {
    await openStory(
      page,
      request,
      'Usage',
      '[data-section="multiple"] au-segmented-control >> nth=0',
    );
    await recordEvents(page);
    const host = page.locator('[data-section="multiple"] au-segmented-control').first();
    const items = host.locator('au-segmented-option');

    await items.nth(0).click();
    await items.nth(2).click();
    expect(await pressedValues(host)).toHaveLength(2);
    await items.nth(0).click();
    expect(await pressedValues(host)).toHaveLength(1);
    expect(await eventTypes(page, 'change')).toHaveLength(3);
  });

  test('AC-7.SG19 When a chip-set style filter group is used, Then the group is named Languages, holds toggle buttons and Tab enters it exactly once', async ({
    page,
    request,
  }) => {
    await openStory(
      page,
      request,
      'Usage',
      '[data-section="chip-set"] au-segmented-control >> nth=0',
    );
    const host = page.locator('[data-section="chip-set"] au-segmented-control >> nth=0');
    await expect(host).toHaveAttribute('aria-label', 'Languages');
    await addNeighbours(page, '[data-section="chip-set"] au-segmented-control');

    const tree = await axSubtreeFlat(page, 'group', 'Languages');
    expect(tree, 'a group named Languages must be in the accessibility tree').not.toBeNull();
    const buttons = (tree?.nodes ?? []).filter((node) => node.role === 'button');
    expect(buttons.length).toBeGreaterThanOrEqual(3);
    await expect(page.getByRole('group', { name: 'Languages' })).toHaveCount(1);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await host.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Tab');
    expect(await host.evaluate((element) => element.contains(document.activeElement))).toBe(false);
    await expect(page.locator('#after')).toBeFocused();
  });
});

test.describe('Given au-segmented-control in right-to-left layouts', () => {
  test('AC-7.SG13 When the layout is rtl, Then ArrowLeft selects the second option in single mode and only moves focus in multiple mode', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="rtl"] au-segmented-control >> nth=0');
    await recordEvents(page);
    const single = page.locator('#seg-rtl-single');
    const multiple = page.locator('#seg-rtl-multiple');

    await single.locator('au-segmented-option').nth(0).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(single.locator('au-segmented-option').nth(1)).toBeFocused();
    await expect(single.locator('au-segmented-option').nth(1)).toBeChecked();

    await multiple.locator('au-segmented-option').nth(0).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(multiple.locator('au-segmented-option').nth(1)).toBeFocused();
    expect(await pressedValues(multiple)).toEqual([]);
  });
});

test.describe('Given au-segmented-control in a form', () => {
  async function openFormStory(page: Page, request: APIRequestContext): Promise<void> {
    await openStory(page, request, 'Usage', '#seg-form');
    await expect(page.getByRole('button', { name: 'Submit', exact: true })).toBeVisible();
    await recordEvents(page);
  }

  test('AC-7.SG14 When submitted, Then FormData has the single and multiple selections; disabled and fieldset-disabled groups add nothing', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const view = control(page, 'au-segmented-control[name="view"]');
    const tags = control(page, 'au-segmented-control[name="tags"]');

    await optionByValue(view, 'grid').click();
    await optionByValue(tags, 'a').click();
    await optionByValue(tags, 'b').click();
    await optionByValue(tags, 'c').click();
    await expect(optionByValue(view, 'grid')).toBeChecked();
    expect(await pressedValues(tags)).toEqual(['a', 'c']);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length, POLL).toBe(1);
    const [submit] = await events(page, 'submit');
    const entries = submit?.entries ?? [];
    expect(entries.filter(([key]) => key === 'view')).toEqual([['view', 'grid']]);
    expect(entries.filter(([key]) => key === 'tags').map(([, value]) => value)).toEqual(['a', 'c']);
    const keys = entries.map(([key]) => key);
    expect(keys).not.toContain('disabled-view');
    expect(keys).not.toContain('disabled-tags');
    expect(keys).not.toContain('fieldset-view');
    expect(keys).not.toContain('fieldset-tags');
  });

  test('AC-7.SG15 When the form resets, Then each group returns to its initial selection and no change fires', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const view = control(page, 'au-segmented-control[name="view"]');
    const tags = control(page, 'au-segmented-control[name="tags"]');
    await optionByValue(view, 'board').click();
    await optionByValue(tags, 'a').click();
    await optionByValue(tags, 'b').click();
    expect(await groupValue(view)).toBe('board');
    expect(await groupValues(tags)).toEqual(['a']);
    const changesBefore = (await events(page, 'change')).length;

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect(optionByValue(view, 'list')).toBeChecked();
    expect(await groupValue(view)).toBe('list');
    expect(await groupValues(tags)).toEqual(['b']);
    expect(await pressedValues(tags)).toEqual(['b']);
    expect(await events(page, 'reset')).toHaveLength(1);
    expect(await events(page, 'change')).toHaveLength(changesBefore);
  });

  test('AC-7.SG15 When the page is left and revisited through history, Then a pressed option of a multiple group is pressed again', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls.
    const modules = ['au-segmented-control', 'au-segmented-option'];
    await openRestoreFixture(
      page,
      modules,
      '<au-segmented-control name="tags" label="Tags" multiple><au-segmented-option value="a" label="A"></au-segmented-option><au-segmented-option value="b" label="B"></au-segmented-option><au-segmented-option value="c" label="C"></au-segmented-option></au-segmented-control>',
    );
    const host = page.locator('au-segmented-control');
    await expect(host.locator('au-segmented-option').first()).toHaveAttribute('tabindex', '0');
    await option(host, 'B').click();
    await expect(option(host, 'B')).toHaveAttribute('aria-pressed', 'true');

    await leaveAndReturnThroughHistory(page, modules);

    await expect(option(host, 'B')).toHaveAttribute('aria-pressed', 'true');
    await expect(option(host, 'A')).toHaveAttribute('aria-pressed', 'false');
    expect(await groupValues(host)).toEqual(['b']);
  });

  test('AC-7.SG15 When the page is left and revisited through history, Then the selected option of a single group is selected again', async ({
    page,
  }) => {
    const modules = ['au-segmented-control', 'au-segmented-option'];
    await openRestoreFixture(
      page,
      modules,
      '<au-segmented-control name="view" label="View"><au-segmented-option value="a" label="A"></au-segmented-option><au-segmented-option value="b" label="B"></au-segmented-option></au-segmented-control>',
    );
    const host = page.locator('au-segmented-control');
    await option(host, 'B').click();
    await expect(option(host, 'B')).toBeChecked();

    await leaveAndReturnThroughHistory(page, modules);

    await expect(option(host, 'B')).toBeChecked();
    await expect(option(host, 'A')).not.toBeChecked();
  });

  test('AC-7.SG16 When a required single group has no selection, Then the form is invalid, reportValidity focuses its first option and a failed submit marks it invalid', async ({
    page,
    request,
  }) => {
    await openFormStory(page, request);
    const form = page.locator('#seg-form');
    const size = control(page, 'au-segmented-control[name="size"]');
    const valid = () => form.evaluate((element) => (element as HTMLFormElement).checkValidity());
    expect(await valid()).toBe(true);

    await size.evaluate((element) => {
      (element as ControlHost).required = true;
    });
    expect(await valid()).toBe(false);

    await form.evaluate((element) => (element as HTMLFormElement).reportValidity());
    await expect(size.locator('au-segmented-option').first()).toBeFocused();

    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    expect(await events(page, 'submit')).toHaveLength(0);
    await expect(page.getByRole('radiogroup', { name: /^Size/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    await size.locator('au-segmented-option').nth(1).click();
    expect(await valid()).toBe(true);
  });
});

test.describe('Given au-segmented-control accessibility semantics', () => {
  test('AC-7.SG17 When the Variants story is read through the accessibility tree, Then single options are radios named by their label in a set of 3, multiple options are pressed buttons and the icon-only option is named by its aria-label', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    const single = page.locator('[data-variant="single"]');
    const radios = single.locator('au-segmented-option');
    expect(await radios.count()).toBe(3);
    const names = ['List', 'Grid', 'Board'];
    for (let index = 0; index < 3; index += 1) {
      const handle = await radios.nth(index).elementHandle();
      const node = await axNode(page, handle!);
      expect(node.role).toBe('radio');
      expect(node.name).toBe(names[index]);
    }

    // Deviation from the spec text of AC-7.SG17 (probed in Chromium): the CDP accessibility tree does
    // not report `posinset` or `setsize` for a radio (a radio node lists only `focusable` and
    // `checked`; see AC-2.R26). What CDP does expose is the structure the browser computes them
    // from: the three radios are the radiogroup's children, in order, so the second is 2 of 3.
    const tree = await axSubtreeFlat(page, 'radiogroup', 'Single');
    const radiosInTree = (tree?.nodes ?? []).filter((node) => node.role === 'radio');
    expect(radiosInTree.map((node) => node.name)).toEqual(names);

    const toggles = page.locator('[data-variant="multiple"] au-segmented-option');
    expect(await toggles.count()).toBe(3);
    for (let index = 0; index < 3; index += 1) {
      const handle = await toggles.nth(index).elementHandle();
      const node = await axNode(page, handle!);
      expect(node.role).toBe('button');
      expect(node.pressed, `toggle ${index} must report a pressed state`).toBeDefined();
    }

    const iconOnly = page.locator('[data-variant="icon-only"] au-segmented-option').nth(1);
    const iconHandle = await iconOnly.elementHandle();
    expect((await axNode(page, iconHandle!)).name).toBe('Grid');

    await expectNoSeriousViolations(page);
  });

  test('AC-7.SG18 When size is small, Then every segment is at least 24 by 24 CSS px', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="sizes"] au-segmented-control >> nth=0');
    const small = page.locator('[data-section="sizes"] au-segmented-control[size="small"]');
    const boxes = await small.locator('au-segmented-option').evaluateAll((items) =>
      items.map((item) => {
        const { width, height } = item.getBoundingClientRect();
        return { width, height };
      }),
    );
    expect(boxes.length).toBeGreaterThanOrEqual(2);
    for (const { width, height } of boxes) {
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    }
  });
});

test.describe('Given au-segmented-control in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-7.SGT1 and AC-7.SGT2 When the Variants story is shown in the ${name} theme, Then axe is clean and text reaches 4.5:1 and the selected border and group border 3:1`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await frames(page, 4);
      await expectNoSeriousViolations(page);
      await expectNoContrastViolations(page);

      const host = page.locator('[data-variant="single"]');
      const selected = optionByValue(host, 'grid');
      const plain = optionByValue(host, 'list');
      await expect(selected).toHaveAttribute('aria-checked', 'true');
      await expect.poll(async () => hostStyle(selected, 'transition-property'), POLL).not.toBe('');
      await page.waitForTimeout(250);

      const groupBackground = await groupStyle(host, 'background-color');
      expect(channels(groupBackground)[3], 'group background must be opaque').toBe(1);
      const selectedBackground = await hostStyle(selected, 'background-color');
      expect(
        contrast(await hostStyle(selected, 'color'), selectedBackground),
        'selected text',
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(await hostStyle(plain, 'color'), groupBackground),
        'unselected text',
      ).toBeGreaterThanOrEqual(4.5);
      // The selected segment is told apart by a 2px border that reaches 3:1 against the group.
      expect(
        contrast(await hostStyle(selected, 'border-top-color'), groupBackground),
        'selected border against the group',
      ).toBeGreaterThanOrEqual(3);
      expect(await hostStyle(selected, 'border-top-width')).toBe('2px');
      expect(parseInt(await hostStyle(selected, 'font-weight'), 10)).toBeGreaterThan(
        parseInt(await hostStyle(plain, 'font-weight'), 10),
      );
    });
  }

  test('AC-7.SGT3 When forced colors are active, Then a selected segment is SelectedItem, a disabled one GrayText and the focus outline Highlight', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');
    const host = page.locator('[data-variant="single"]');
    const selected = optionByValue(host, 'grid');
    const plain = optionByValue(host, 'list');
    const disabled = page.locator('[data-variant="disabled-option"] au-segmented-option[disabled]');

    await expect
      .poll(() => hostStyle(selected, 'background-color'), POLL)
      .toBe(await probe(page, 'background', 'SelectedItem'));
    expect(await hostStyle(selected, 'color')).toBe(await probe(page, 'color', 'SelectedItemText'));
    expect(await hostStyle(plain, 'color')).toBe(await probe(page, 'color', 'ButtonText'));
    expect(await hostStyle(plain, 'background-color')).toBe(
      await probe(page, 'background', 'ButtonFace'),
    );
    await expect
      .poll(() => hostStyle(disabled.first(), 'color'), POLL)
      .toBe(await probe(page, 'color', 'GrayText'));
    expect(await groupStyle(host, 'border-top-color')).toBe(
      await probe(page, 'color', 'ButtonText'),
    );

    await page.keyboard.press('Tab');
    await expect(selected).toBeFocused();
    await expect
      .poll(() => hostStyle(selected, 'outline-color'), POLL)
      .toBe(await probe(page, 'color', 'Highlight'));
  });

  test('AC-7.SGT4 When reduced motion is requested, Then every transition duration of a segment is 0s, and it is greater than 0s otherwise', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    const item = optionByValue(page.locator('[data-variant="single"]'), 'grid');
    const durations = async () =>
      (await hostStyle(item, 'transition-duration')).split(',').map((value) => value.trim());
    expect((await durations()).some((value) => value !== '0s')).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(async () => (await durations()).every((value) => value === '0s'), POLL)
      .toBe(true);
  });

  test('AC-7.SGT5 When a segment is focused by keyboard, Then it shows a visible focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await addNeighbours(page);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    const host = control(page, 'au-segmented-control');
    await expect(option(host, 'List')).toBeFocused();

    expect(await hostStyle(option(host, 'List'), 'outline-style')).not.toBe('none');
    expect(parseFloat(await hostStyle(option(host, 'List'), 'outline-width'))).toBeGreaterThan(0);
  });

  test('AC-7.SGT6 When an ancestor fieldset is disabled, Then no option is focusable and clicking selects nothing; when it is enabled again, Then the tab stop returns and arrows work', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#seg-form');
    const fieldset = page.locator('#seg-disabled-fieldset');
    const single = fieldset.locator('au-segmented-control[name="fieldset-view"]');
    const multiple = fieldset.locator('au-segmented-control[name="fieldset-tags"]');
    for (const host of [single, multiple]) {
      for (const item of await host.locator('au-segmented-option').all()) {
        await expect(item).toHaveAttribute('aria-disabled', 'true');
        await expect(item).not.toHaveAttribute('tabindex');
      }
    }
    await single.locator('au-segmented-option').nth(1).click({ force: true });
    await expect(single.locator('au-segmented-option').nth(1)).not.toBeFocused();
    await multiple.locator('au-segmented-option').nth(0).click({ force: true });
    // Only the initially selected option stays pressed: the click did not toggle `a`.
    expect(await pressedValues(multiple)).toEqual(['b']);

    await fieldset.evaluate((element) => {
      (element as HTMLFieldSetElement).disabled = false;
    });

    // The selected option (grid) is the tab stop again and the arrows work.
    const grid = optionByValue(single, 'grid');
    await expect(grid).toHaveAttribute('tabindex', '0');
    await expect(grid).not.toHaveAttribute('aria-disabled');
    await grid.focus();
    await page.keyboard.press('ArrowRight');
    await expect(optionByValue(single, 'board')).toBeChecked();
  });

  test('AC-7.SGT1 When the Playground and Usage stories are shown in the default theme, Then axe is clean', async ({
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

test.describe('Given the au-segmented-control stories', () => {
  test('AC-7.SG20 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section in order with its controls disabled', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
    expect(await listStoryNames(request, 'Forms/Segmented Option')).toEqual([]);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="single"]');
    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([
      'single',
      'multiple',
      'icons',
      'sizes',
      'orientation',
      'states',
      'rtl',
      'form',
      'chip-set',
      'theme-switcher',
      'theming',
    ]);
    for (const section of sections.filter((name) => name !== 'theme-switcher')) {
      await expect(
        page.locator(`[data-section="${section}"] au-segmented-control`).first(),
      ).toBeVisible();
    }
    await expect(page.locator('[data-section="theme-switcher"]')).toContainText('theme service');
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
});
