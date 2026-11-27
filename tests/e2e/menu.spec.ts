import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import { THEMES, applyTheme } from './helpers/navigation';
import { listStoryNames } from './helpers/storybook';
import {
  activeInfo,
  allZero,
  alphaOf,
  boxOf,
  collectWarnings,
  innerButton,
  openStory,
  probeColor,
  recordEvents,
  recorded,
  settle,
  styleOf,
} from './helpers/overlay';

const TITLE = 'Overlays/Menu';
/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'basic',
  'checkable',
  'radio',
  'disabled',
  'separators',
  'placements',
  'labelled',
  'in-dialog',
  'rtl',
  'theming',
] as const;
const EVENTS = ['au-open', 'au-close', 'au-menu-select', 'au-before-close'];
/** `--aurora-menu-offset` (0.25rem), the gap between the trigger and the menu. */
const OFFSET = 4;

type Request = Parameters<typeof openStory>[1];

/** The Playground: `#before`, `#trigger`, `#row-actions`, `#after` and a far `#outside` button. */
const playground = (page: Page, request: Request) =>
  openStory(page, request, TITLE, 'Playground', '#menu-playground');

/** The Usage page, ready once the named `data-section` is mounted. Ids inside a section are prefixed. */
const usage = (page: Page, request: Request, section: string) =>
  openStory(page, request, TITLE, 'Usage', `[data-section="${section}"]`);

const isOpen = (page: Page, selector = '#row-actions'): Promise<boolean> =>
  page.evaluate(
    (target) => document.querySelector(target)?.matches(':popover-open') ?? false,
    selector,
  );

const types = async (page: Page): Promise<string[]> =>
  (await recorded(page)).map((event) => event.type);

/** Focus the native button inside an `au-button`, so a key press acts on it. */
const focusInner = (page: Page, selector: string): Promise<void> =>
  page.evaluate((target) => {
    (document.querySelector(target) as HTMLElement).shadowRoot?.querySelector('button')?.focus();
  }, selector);

/** The `value` attribute of the focused item, or the tag of whatever else has focus. */
const focusedValue = (page: Page): Promise<string | null> =>
  page.evaluate(() => {
    const active = document.activeElement;
    return active?.localName === 'au-menu-item'
      ? active.getAttribute('value')
      : (active?.localName ?? null);
  });

/** Open the Playground menu from the keyboard and wait for the first item to hold focus. */
async function openByKeyboard(page: Page): Promise<void> {
  await focusInner(page, '#trigger');
  await page.keyboard.press('Enter');
  await expect(page.locator('#row-actions')).toBeVisible();
  await expect.poll(() => focusedValue(page)).toBe('rename');
}

function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (value.startsWith('color(srgb')) {
    const [r = 0, g = 0, b = 0, a = 1] = numbers;
    return [r * 255, g * 255, b * 255, a];
  }
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return [r, g, b, a];
}

/** `foreground` laid over an opaque `background`, as the pixel the user sees. */
function over(foreground: string, background: string): [number, number, number] {
  const [fr, fg, fb, alpha] = channels(foreground);
  const [br, bg, bb] = channels(background);
  return [
    fr * alpha + br * (1 - alpha),
    fg * alpha + bg * (1 - alpha),
    fb * alpha + bb * (1 - alpha),
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(
  foreground: [number, number, number],
  background: [number, number, number],
): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const itemStyle = (page: Page, value: string, property: string, scope = '#row-actions') =>
  page.evaluate(
    ([root, item, prop]) =>
      getComputedStyle(
        document.querySelector(`${root} au-menu-item[value="${item}"]`) as Element,
      ).getPropertyValue(prop as string),
    [scope, value, property] as const,
  );

test.describe('au-menu stories', () => {
  test('AC-7.MN18 When the Storybook catalogue is read, Then the menu has exactly the Playground, Variants and Usage stories and the item has none', async ({
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
    expect(await listStoryNames(request, 'Overlays/Menu Item')).toEqual([]);
  });

  test('AC-7.MN18 When the usage story is rendered, Then it documents each way to use a menu in its own section', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    await expect(page.locator('[data-section="basic"] article code').first()).toContainText(
      'au-menu-select',
    );
  });

  test('When the variants story is rendered, Then each treatment has its own trigger and menu', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Variants', '[data-variant] >> nth=0');

    const variants = await page
      .locator('[data-variant]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-variant')));
    expect(variants).toEqual(['items', 'checkable', 'radio', 'disabled']);

    await page.locator('#variant-radio-trigger').click();
    await expect(page.locator('#variant-radio-menu')).toBeVisible();
    await expect(page.locator('au-menu:popover-open')).toHaveCount(1);
  });
});

test.describe('au-menu opening and focus', () => {
  test('AC-7.MN9 When the trigger is clicked, Then the menu opens anchored below it with expanded and haspopup state, focus on the first item and one au-open', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    const inner = await innerButton(page, '#trigger');

    await page.locator('#trigger').click();

    await expect(page.locator('#row-actions')).toBeVisible();
    await expect.poll(async () => (await recorded(page, 'au-open')).length).toBe(1);
    const trigger = await boxOf(page.locator('#trigger'), true);
    const menu = await boxOf(page.locator('#row-actions'));
    expect(menu.top - trigger.bottom).toBeCloseTo(OFFSET, 0);
    expect(menu.left).toBeCloseTo(trigger.left, 0);
    const node = await axNode(page, inner);
    expect(node.expanded).toBe(true);
    expect(node.hasPopup).toBe('menu');
    await expect.poll(() => focusedValue(page)).toBe('rename');
  });

  test('AC-7.MN10 When ArrowDown, ArrowUp and Enter are pressed on the closed trigger, Then the menu opens with focus on the first, the last and the first item', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await focusInner(page, '#trigger');

    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#row-actions')).toBeVisible();
    await expect.poll(() => focusedValue(page)).toBe('rename');

    await page.keyboard.press('Escape');
    await expect(page.locator('#row-actions')).toBeHidden();
    // The closing `toggle` arrives a task later; an immediate re-open would coalesce with it.
    await settle(page);
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);

    await page.keyboard.press('ArrowUp');
    await expect(page.locator('#row-actions')).toBeVisible();
    await expect.poll(() => focusedValue(page)).toBe('delete');

    await page.keyboard.press('Escape');
    await expect(page.locator('#row-actions')).toBeHidden();
    await settle(page);
    await page.keyboard.press('Enter');
    await expect(page.locator('#row-actions')).toBeVisible();
    await expect.poll(() => focusedValue(page)).toBe('rename');
  });

  test('AC-7.MN10 When the menu was opened by ArrowDown, Then the trigger reports expanded', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    const inner = await innerButton(page, '#trigger');
    await focusInner(page, '#trigger');

    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#row-actions')).toBeVisible();

    expect((await axNode(page, inner)).expanded).toBe(true);
  });

  test('AC-7.MN7 When arrows, Home, End and letters are pressed in the open menu, Then focus moves over every item, including the disabled one', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await openByKeyboard(page);

    await page.keyboard.press('ArrowDown');
    expect(await focusedValue(page)).toBe('duplicate');
    await page.keyboard.press('ArrowDown');
    expect(await focusedValue(page)).toBe('pin');
    await page.keyboard.press('ArrowDown');
    expect(await focusedValue(page)).toBe('delete');
    await page.keyboard.press('ArrowDown');
    expect(await focusedValue(page)).toBe('rename');
    await page.keyboard.press('ArrowUp');
    expect(await focusedValue(page)).toBe('delete');
    await page.keyboard.press('Home');
    expect(await focusedValue(page)).toBe('rename');
    await page.keyboard.press('End');
    expect(await focusedValue(page)).toBe('delete');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    expect(await focusedValue(page)).toBe('delete');
  });

  test('AC-7.MN7 When d and e are typed quickly, Then Delete is focused, and a lone p focuses Pinned', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await openByKeyboard(page);

    await page.keyboard.press('d');
    expect(await focusedValue(page)).toBe('duplicate');
    await page.keyboard.press('e');
    expect(await focusedValue(page)).toBe('delete');

    await page.waitForTimeout(700);
    await page.keyboard.press('p');
    expect(await focusedValue(page)).toBe('pin');
  });

  test('AC-7.MN7 When the page is in the closed state, Then every item is outside the Tab sequence', async ({
    page,
    request,
  }) => {
    await playground(page, request);

    const tabindexes = await page
      .locator('#row-actions au-menu-item')
      .evaluateAll((items) => items.map((item) => item.getAttribute('tabindex')));
    expect(tabindexes).toEqual(['-1', '-1', '-1', '-1']);
  });
});

test.describe('au-menu activation and closing', () => {
  test('AC-7.MN11 When Escape is pressed, Then the menu closes with reason escape and focus is on the trigger inner button', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await openByKeyboard(page);

    await page.keyboard.press('Escape');

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => types(page)).toEqual(['au-open', 'au-close']);
    expect((await recorded(page, 'au-close'))[0]).toMatchObject({
      detail: { reason: 'escape' },
      cancelable: false,
      bubbles: true,
      composed: true,
      target: 'au-menu#row-actions',
    });
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
  });

  test('AC-7.MN11 When Enter is pressed on Duplicate, Then au-menu-select and then au-close select are recorded and focus is on the trigger', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await openByKeyboard(page);

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => types(page)).toEqual(['au-open', 'au-menu-select', 'au-close']);
    const [, select, close] = await recorded(page);
    expect(select).toMatchObject({
      detail: { value: 'duplicate', checked: null },
      cancelable: false,
      bubbles: true,
      composed: true,
      target: 'au-menu#row-actions',
    });
    expect(close?.detail).toEqual({ reason: 'select' });
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
    // The Enter key must not have reached the trigger and re-opened the menu.
    await settle(page);
    expect(await isOpen(page)).toBe(false);
  });

  test('AC-7.MN11 When Space is pressed on a plain item, Then the menu closes and is still closed after the key is released', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await openByKeyboard(page);

    await page.keyboard.down(' ');
    await expect(page.locator('#row-actions')).toBeHidden();
    await page.keyboard.up(' ');
    await settle(page);

    expect(await isOpen(page)).toBe(false);
    expect((await recorded(page, 'au-menu-select')).map((event) => event.detail)).toEqual([
      expect.objectContaining({ value: 'rename' }),
    ]);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'select' });
  });

  test('AC-7.MN11 When an item is clicked with the mouse, Then one au-menu-select is recorded and the menu closes', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await page.locator('#trigger').click();
    await expect(page.locator('#row-actions')).toBeVisible();

    await page.locator('au-menu-item[value="rename"]').click();

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-menu-select')).length).toBe(1);
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'select' });
  });

  test('AC-7.MN6 When Space is pressed on the checked checkbox item, Then it unchecks, the menu stays open and the page does not scroll', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await openByKeyboard(page);
    await page.keyboard.press('p');
    expect(await focusedValue(page)).toBe('pin');
    const scrollBefore = await page.evaluate(() => window.scrollY);

    await page.keyboard.press(' ');

    await expect(page.locator('au-menu-item[value="pin"]')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(await isOpen(page)).toBe(true);
    expect((await recorded(page, 'au-menu-select'))[0]?.detail).toMatchObject({
      value: 'pin',
      checked: false,
    });
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

    await page.keyboard.press('Enter');
    await expect(page.locator('#row-actions')).toBeHidden();
    expect((await recorded(page, 'au-menu-select'))[1]?.detail).toMatchObject({
      value: 'pin',
      checked: true,
    });
  });

  test('AC-7.MN4 When the disabled item is clicked or activated by key, Then nothing is selected and the menu stays open', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await openByKeyboard(page);

    // Playwright waits forever for an element with aria-disabled to become actionable.
    await page.locator('au-menu-item[value="delete"]').click({ force: true });
    await page.keyboard.press('End');
    expect(await focusedValue(page)).toBe('delete');
    await page.keyboard.press('Enter');
    await page.keyboard.press(' ');

    expect(await isOpen(page)).toBe(true);
    expect(await recorded(page, 'au-menu-select')).toEqual([]);
  });

  test('AC-7.MN6 When a consumer listens for click on an item, Then Enter on that item reaches it', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await openByKeyboard(page);
    await page.evaluate(() => {
      const w = window as unknown as { __itemClicks: number };
      w.__itemClicks = 0;
      document.querySelector('au-menu-item[value="rename"]')?.addEventListener('click', () => {
        w.__itemClicks += 1;
      });
    });

    await page.keyboard.press('Enter');

    await expect(page.locator('#row-actions')).toBeHidden();
    expect(
      await page.evaluate(() => (window as unknown as { __itemClicks: number }).__itemClicks),
    ).toBe(1);
  });

  test('AC-7.MN12 When the Playground menu is open, Then the menu is named by its trigger and the items have their roles', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.locator('#trigger').click();
    await expect(page.locator('#row-actions')).toBeVisible();

    const menu = (await page.locator('#row-actions').elementHandle())!;
    const node = await axNode(page, menu);
    expect(node.role).toBe('menu');
    expect(node.name).toBe('Actions');
    const roles: Record<string, string | undefined> = {};
    for (const value of ['rename', 'pin', 'delete']) {
      const handle = (await page.locator(`au-menu-item[value="${value}"]`).elementHandle())!;
      roles[value] = (await axNode(page, handle)).role;
    }
    expect(roles).toEqual({ rename: 'menuitem', pin: 'menuitemcheckbox', delete: 'menuitem' });
    const deleteItem = (await page.locator('au-menu-item[value="delete"]').elementHandle())!;
    expect((await axNode(page, deleteItem)).disabled).toBe(true);
  });

  test('AC-7.MN12 When the labelled section is open, Then the menu is named by its aria-label', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'labelled');
    await page.locator('#labelled-trigger').click();
    await expect(page.locator('#labelled-menu')).toBeVisible();

    const menu = (await page.locator('#labelled-menu').elementHandle())!;
    expect((await axNode(page, menu)).name).toBe('Row actions');
  });

  test('AC-7.MN12 When a menu has neither aria-labelledby nor aria-label, Then one warning names au-menu and missing-label', async ({
    page,
  }) => {
    const warnings = collectWarnings(page);
    await openModuleFixture(
      page,
      ['au-button', 'au-menu', 'au-menu-item'],
      '<au-button id="t" popovertarget="m" aria-haspopup="menu">Actions</au-button>' +
        '<au-menu id="m"><au-menu-item>One</au-menu-item></au-menu>',
    );
    await settle(page);

    const mine = warnings.filter(
      (text) => text.includes('au-menu') && text.includes('missing-label'),
    );
    expect(mine).toHaveLength(1);
  });
});

test.describe('au-menu Tab and dismissal', () => {
  test('AC-7.MN13 When Tab is pressed in the open menu, Then it closes with reason tab and focus is on #after, and Shift+Tab leaves to #before', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await openByKeyboard(page);

    await page.keyboard.press('Tab');

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'tab' });
    expect((await activeInfo(page)).chain).toEqual(['button#after']);

    await openByKeyboard(page);
    await page.keyboard.press('Shift+Tab');

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(2);
    expect((await recorded(page, 'au-close'))[1]?.detail).toEqual({ reason: 'tab' });
    expect((await activeInfo(page)).chain).toEqual(['button#before']);
  });

  test('AC-7.MN14 When the page outside the menu is clicked, Then it light-dismisses and focus is where the click landed', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await page.locator('#trigger').click();
    await expect(page.locator('#row-actions')).toBeVisible();

    await page.locator('#outside').click();

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'light-dismiss' });
    expect((await activeInfo(page)).chain).toEqual(['button#outside']);
  });

  test('AC-7.MN14 When the trigger is clicked while the menu is open, Then it closes with reason trigger', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await page.locator('#trigger').click();
    await expect(page.locator('#row-actions')).toBeVisible();

    await page.locator('#trigger').click();

    await expect(page.locator('#row-actions')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'trigger' });
  });

  test('AC-7.MN15 When Escape is pressed in a menu inside a modal dialog, Then only the menu closes, and a second Escape closes the dialog', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'in-dialog');
    await page.locator('#in-dialog-open').click();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    await page.locator('#in-dialog-trigger').click();
    await expect(page.locator('#in-dialog-menu')).toBeVisible();
    await expect.poll(() => focusedValue(page)).toBe('rename');

    await page.keyboard.press('Escape');

    await expect(page.locator('#in-dialog-menu')).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
  });

  test('When a radio item is activated in the radio section, Then it is checked and the other items of its group are not', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'radio');
    await page.locator('#radio-trigger').click();
    await expect(page.locator('#radio-menu')).toBeVisible();

    await page.locator('#radio-menu au-menu-item[value="desc"]').click();
    await expect(page.locator('#radio-menu')).toBeHidden();

    const state = await page
      .locator('#radio-menu au-menu-item')
      .evaluateAll((items) => items.map((item) => item.getAttribute('aria-checked')));
    expect(state).toEqual(['false', 'true', 'false', 'true']);
  });
});

test.describe('au-menu accessibility and theming', () => {
  const seriousOrCritical = async (page: Page, section?: string) => {
    const builder = new AxeBuilder({ page });
    if (section) builder.include(section);
    const results = await builder.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    return results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );
  };

  test('AC-7.MN16 When the Variants menus are open one by one, Then axe reports no serious or critical violation, every item is at least 24px high and the check part follows the checked state', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, request, TITLE, 'Variants', '[data-variant] >> nth=0');

    for (const name of ['items', 'checkable', 'radio', 'disabled']) {
      await page.locator(`#variant-${name}-trigger`).click();
      await expect(page.locator(`#variant-${name}-menu`)).toBeVisible();
      expect(await seriousOrCritical(page), name).toEqual([]);
      const heights = await page
        .locator(`#variant-${name}-menu au-menu-item`)
        .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
      for (const height of heights) expect(height).toBeGreaterThanOrEqual(24);
    }

    await page.locator('#variant-checkable-trigger').click();
    await expect(page.locator('#variant-checkable-menu')).toBeVisible();
    const visibility = await page
      .locator('#variant-checkable-menu au-menu-item')
      .evaluateAll((items) =>
        items.map(
          (item) =>
            getComputedStyle(item.shadowRoot?.querySelector('[part=check]') as Element).visibility,
        ),
      );
    expect(visibility).toEqual(['visible', 'hidden', 'visible']);
  });

  test('AC-7.MN16 When forced colors are active, Then the focused item is Highlight and a disabled item is GrayText', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await openStory(page, request, TITLE, 'Variants', '[data-variant] >> nth=0');
    await page.locator('#variant-disabled-trigger').click();
    await expect(page.locator('#variant-disabled-menu')).toBeVisible();
    await expect.poll(() => focusedValue(page)).toBe('open');

    const highlight = await probeColor(page, 'color', 'Highlight');
    const grayText = await probeColor(page, 'color', 'GrayText');
    const scope = '#variant-disabled-menu';
    await expect.poll(() => itemStyle(page, 'open', 'background-color', scope)).toBe(highlight);
    expect(await itemStyle(page, 'archive', 'color', scope)).toBe(grayText);
    expect(await styleOf(page, scope, 'border-top-color')).toBe(
      await probeColor(page, 'border', 'CanvasText'),
    );
  });

  for (const theme of THEMES) {
    test(`AC-7.MN17 When the ${theme.name} theme is active, Then the menu is opaque and its item text reaches 4.5:1 on the surface and on the focus background`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await playground(page, request);
      await applyTheme(page, theme.theme, theme.scheme);
      await page.locator('#trigger').click();
      await expect(page.locator('#row-actions')).toBeVisible();
      await expect.poll(() => focusedValue(page)).toBe('rename');

      await expect
        .poll(async () => alphaOf(await styleOf(page, '#row-actions', 'background-color')))
        .toBe(1);
      const surface = await styleOf(page, '#row-actions', 'background-color');
      const surfacePixel = channels(surface).slice(0, 3) as [number, number, number];

      // Poll: colors can still settle for a frame after the theme switch.
      await expect
        .poll(async () =>
          contrast(
            channels(await itemStyle(page, 'duplicate', 'color')).slice(0, 3) as [
              number,
              number,
              number,
            ],
            surfacePixel,
          ),
        )
        .toBeGreaterThanOrEqual(4.5);
      const focusBackground = over(await itemStyle(page, 'rename', 'background-color'), surface);
      expect(
        contrast(
          channels(await itemStyle(page, 'rename', 'color')).slice(0, 3) as [
            number,
            number,
            number,
          ],
          focusBackground,
        ),
      ).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('AC-7.MN17 When reduced motion is requested, Then every transition of the host and of an item is 0s', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    expect(allZero(await styleOf(page, '#row-actions', 'transition-duration'))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#trigger').click();
    await expect(page.locator('#row-actions')).toBeVisible();

    const host = await styleOf(page, '#row-actions', 'transition-duration');
    expect(allZero(host), host).toBe(true);
    const item = await itemStyle(page, 'rename', 'transition-duration');
    expect(allZero(item), item).toBe(true);
  });

  test('AC-7.MN17 When a consumer sets the radius and focus background tokens, Then the menu uses them', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'theming');
    await page.locator('#theming-trigger').click();
    await expect(page.locator('#theming-menu')).toBeVisible();

    expect(await styleOf(page, '#theming-menu', 'border-top-left-radius')).toBe('0px');
    await expect
      .poll(() => itemStyle(page, 'rename', 'background-color', '#theming-menu'))
      .toBe('rgb(253, 230, 138)');
  });

  test('When the menu is used under dir="rtl", Then bottom-start aligns to the right edge of the trigger', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'rtl');
    await page.locator('#rtl-trigger').click();
    await expect(page.locator('#rtl-menu')).toBeVisible();

    const trigger = await boxOf(page.locator('#rtl-trigger'), true);
    const menu = await boxOf(page.locator('#rtl-menu'));
    expect(menu.right).toBeCloseTo(trigger.right, 0);
  });
});
