import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Navigation/Tabs';

/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'basic',
  'disabled',
  'vertical',
  'rtl',
  'automatic',
  'install-snippets',
  'nested',
  'lazy',
  'custom-indicator',
  'overflow',
] as const;

/** The themes of AC-5.TBT1. The dark variants of glass and minimal set the color scheme. */
const THEMES = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
] as const;

type TabsHost = HTMLElement & { selected: string | undefined; setFocus(): Promise<void> };

interface RecordedEvent {
  targetTag: string;
  targetId: string;
  value: string;
  previousValue: string | null;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
}

declare global {
  interface Window {
    __tabEvents?: RecordedEvent[];
    __tabSync?: Array<{ selected: unknown; tabSelected: unknown; prevented: boolean }>;
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-tabs >> nth=0',
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
  // The tabs are upgraded and the parent has written their roles and tab stop.
  await expect(page.getByRole('tab').first()).toBeVisible();
}

/**
 * The Usage page, ready once the section's tab set is mounted. Tab sets are found by their unique
 * `aria-label`; ids inside a section are prefixed with it.
 */
async function openUsage(
  page: Page,
  request: APIRequestContext,
  section: (typeof USAGE_SECTIONS)[number],
  readySelector = `[data-section="${section}"] au-tabs >> nth=0`,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
  await waitForStoryContent(page, readySelector);
  await expect(page.locator(`[data-section="${section}"]`).getByRole('tab').first()).toBeVisible();
}

/** Record `au-tab-change` at the document, with the flags the criteria check. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__tabEvents = [];
    document.addEventListener('au-tab-change', (event) => {
      const target = event.target as HTMLElement;
      const detail = (event as CustomEvent<{ value: string; previousValue: string | null }>).detail;
      window.__tabEvents?.push({
        targetTag: target.tagName.toLowerCase(),
        targetId: target.id,
        value: detail.value,
        previousValue: detail.previousValue,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
      });
    });
  });
}

const events = (page: Page): Promise<RecordedEvent[]> =>
  page.evaluate(() => window.__tabEvents ?? []);
const eventPairs = async (page: Page): Promise<Array<[string | null, string]>> =>
  (await events(page)).map((event) => [event.previousValue, event.value]);

const tabsHost = (page: Page, label: string): Locator =>
  page.locator(`au-tabs[aria-label="${label}"]`);
const tab = (page: Page, label: string, value: string): Locator =>
  tabsHost(page, label).locator(`:scope > au-tab[value="${value}"]`);
const panel = (page: Page, label: string, value: string): Locator =>
  tabsHost(page, label).locator(`:scope > au-tab-panel[value="${value}"]`);

const PM = 'Package manager';
const NESTED = 'Nested package manager';

/** Select a tab programmatically (no event) and wait for it to render. */
async function selectProgrammatically(host: Locator, value: string): Promise<void> {
  await host.evaluate((element, next) => {
    (element as TabsHost).selected = next;
  }, value);
  await expect(host.locator(`:scope > au-tab[value="${value}"]`)).toHaveAttribute(
    'aria-selected',
    'true',
  );
}

/** Insert a focusable button before and after the first tab set. */
async function addNeighbours(page: Page): Promise<void> {
  await page.evaluate(() => {
    const first = document.querySelector('au-tabs');
    for (const id of ['before', 'after'] as const) {
      const button = document.createElement('button');
      button.id = id;
      button.textContent = id;
      first?.[id === 'before' ? 'before' : 'after'](button);
    }
  });
}

/** Make the page taller than the viewport so a stray Space key would scroll it. */
async function makePageScrollable(page: Page): Promise<void> {
  await page.evaluate(() => {
    const filler = document.createElement('div');
    filler.style.height = '4000px';
    document.body.append(filler);
  });
}

/** Without a transition, so geometry can be read right away. */
const withoutTransition = (host: Locator): Promise<void> =>
  host.evaluate((element) =>
    element.style.setProperty('--aurora-tabs-indicator-transition-duration', '0s'),
  );

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

const rectOf = (locator: Locator): Promise<Box> =>
  locator.evaluate((element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });

/** The default `[part=indicator]` (or a slotted one) of a tab set. */
const indicatorRect = (host: Locator, selector = '[part="indicator"]'): Promise<Box> =>
  host.evaluate((element, query) => {
    const root = element.shadowRoot;
    const found = query.startsWith('[part')
      ? root?.querySelector(query)
      : element.querySelector(query);
    if (!found) throw new Error(`indicator not found: ${query}`);
    const { left, right, top, bottom, width, height } = found.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  }, selector);

function expectClose(actual: number, expected: number, message?: string): void {
  expect(Math.abs(actual - expected), message ?? `${actual} vs ${expected}`).toBeLessThanOrEqual(1);
}

/** Computed color of a probe styled with the same expression, under the current page state. */
async function probe(page: Page, property: 'border' | 'background' | 'color', value: string) {
  return page.evaluate(
    ([prop, expression]) => {
      const element = document.createElement('div');
      element.style.cssText =
        prop === 'border'
          ? `border: 1px solid ${expression}`
          : prop === 'color'
            ? `color: ${expression}`
            : `background: ${expression}`;
      document.body.append(element);
      const style = getComputedStyle(element);
      const computed =
        prop === 'border'
          ? style.borderTopColor
          : prop === 'color'
            ? style.color
            : style.backgroundColor;
      element.remove();
      return computed;
    },
    [property, value] as const,
  );
}

const shadowStyle = (host: Locator, part: string, property: string): Promise<string> =>
  host.evaluate(
    (element, [selector, prop]) => {
      const found = element.shadowRoot?.querySelector(`[part="${selector}"]`);
      if (!found) throw new Error(`part not found: ${selector}`);
      return getComputedStyle(found).getPropertyValue(prop as string);
    },
    [part, property] as const,
  );

const computed = (locator: Locator, property: string): Promise<string> =>
  locator.evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

test.describe('Given au-tabs keyboard, focus and events', () => {
  test('AC-5.TB19 When Tab enters the tab list, Then it stops once on the selected tab, then the active panel, and Shift+Tab goes back', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await addNeighbours(page);
    await selectProgrammatically(tabsHost(page, PM), 'pnpm');
    await page.locator('#before').focus();

    await page.keyboard.press('Tab');
    await expect(tab(page, PM, 'pnpm')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(panel(page, PM, 'pnpm')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(tab(page, PM, 'pnpm')).toBeFocused();

    await expect(tabsHost(page, PM).locator(':scope > au-tab[tabindex="0"]')).toHaveCount(1);
    await expect(tabsHost(page, PM).locator(':scope > au-tab[tabindex="-1"]')).toHaveCount(2);
  });

  test('AC-5.TB20 When an arrow key moves focus in manual mode, Then nothing is selected until Enter, which fires one event', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    await tab(page, PM, 'npm').focus();

    await page.keyboard.press('ArrowRight');
    await expect(tab(page, PM, 'pnpm')).toBeFocused();
    await expect(tab(page, PM, 'npm')).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, PM, 'npm')).toBeVisible();
    expect(await events(page)).toEqual([]);

    await page.keyboard.press('Enter');
    await expect(tab(page, PM, 'pnpm')).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, PM, 'pnpm')).toBeVisible();
    expect(await events(page)).toEqual([
      {
        targetTag: 'au-tabs',
        targetId: '',
        value: 'pnpm',
        previousValue: 'npm',
        bubbles: true,
        composed: true,
        cancelable: false,
      },
    ]);
  });

  test('AC-5.TB21 When Space selects a focused tab in manual mode, Then one event fires and the page does not scroll', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await makePageScrollable(page);
    await recordEvents(page);
    await tab(page, PM, 'npm').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, PM, 'yarn')).toBeFocused();
    const scrollBefore = await page.evaluate(() => window.scrollY);

    await page.keyboard.press('Space');

    await expect(tab(page, PM, 'yarn')).toHaveAttribute('aria-selected', 'true');
    expect(await eventPairs(page)).toEqual([['npm', 'yarn']]);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);

    // Enter or Space on the already-selected tab records nothing.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    expect(await events(page)).toHaveLength(1);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  });

  test('AC-5.TB22 When arrows wrap and Home and End are pressed, Then focus moves between the first and last enabled tabs', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await tab(page, PM, 'yarn').focus();

    await page.keyboard.press('ArrowRight');
    await expect(tab(page, PM, 'npm')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(tab(page, PM, 'yarn')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tab(page, PM, 'npm')).toBeFocused();
    await page.keyboard.press('End');
    await expect(tab(page, PM, 'yarn')).toBeFocused();
  });

  test('AC-5.TB22 When the middle tab is disabled, Then ArrowRight from the first tab focuses the third', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'disabled');
    const label = 'Disabled middle tab';
    await tab(page, label, 'npm').focus();

    await page.keyboard.press('ArrowRight');

    await expect(tab(page, label, 'yarn')).toBeFocused();
  });

  test('AC-5.TB23 When arrows move through an automatic set, Then focus and selection move together with one chained event each', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'automatic');
    await recordEvents(page);
    await tab(page, 'Automatic', 'npm').focus();

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');

    await expect(tab(page, 'Automatic', 'yarn')).toBeFocused();
    await expect(tab(page, 'Automatic', 'yarn')).toHaveAttribute('aria-selected', 'true');
    await expect(panel(page, 'Automatic', 'yarn')).toBeVisible();
    expect(await eventPairs(page)).toEqual([
      ['npm', 'pnpm'],
      ['pnpm', 'yarn'],
    ]);
  });

  test('AC-5.TB23 When End is pressed in an automatic set, Then the last tab is selected with one event', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'automatic');
    await recordEvents(page);
    await tab(page, 'Automatic', 'npm').focus();

    await page.keyboard.press('End');

    await expect(tab(page, 'Automatic', 'yarn')).toBeFocused();
    await expect(tab(page, 'Automatic', 'yarn')).toHaveAttribute('aria-selected', 'true');
    expect(await eventPairs(page)).toEqual([['npm', 'yarn']]);
  });

  test('AC-5.TB24 When a set is vertical, Then ArrowDown and ArrowUp move focus and ArrowRight and ArrowLeft do not', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'vertical');
    await tab(page, 'Vertical', 'npm').focus();

    await page.keyboard.press('ArrowDown');
    await expect(tab(page, 'Vertical', 'pnpm')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(tab(page, 'Vertical', 'npm')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'Vertical', 'npm')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(tab(page, 'Vertical', 'npm')).toBeFocused();
  });

  test('AC-5.TB25 When a horizontal set is right-to-left, Then ArrowLeft focuses the next tab and ArrowRight goes back', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'rtl');
    await tab(page, 'Right to left', 'npm').focus();

    await page.keyboard.press('ArrowLeft');
    await expect(tab(page, 'Right to left', 'pnpm')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'Right to left', 'npm')).toBeFocused();
  });

  test('AC-5.TB26 When a tab is clicked, Then it is focused and selected with one event, and a second click records nothing', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);

    await tab(page, PM, 'yarn').click();

    await expect(tab(page, PM, 'yarn')).toBeFocused();
    await expect(tab(page, PM, 'yarn')).toHaveAttribute('aria-selected', 'true');
    expect(await eventPairs(page)).toEqual([['npm', 'yarn']]);

    await tab(page, PM, 'yarn').click();
    expect(await events(page)).toHaveLength(1);
  });

  test('AC-5.TB26 When a disabled tab is clicked, Then it is not focused or selected and nothing is recorded', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'disabled');
    await recordEvents(page);
    const label = 'Disabled middle tab';
    const disabled = tab(page, label, 'pnpm');
    await expect(disabled).toHaveAttribute('aria-disabled', 'true');

    // The tab reports itself disabled, so Playwright's actionability check needs force.
    await disabled.click({ force: true });

    await expect(disabled).not.toBeFocused();
    await expect(disabled).toHaveAttribute('aria-selected', 'false');
    await expect(tab(page, label, 'npm')).toHaveAttribute('aria-selected', 'true');
    expect(await events(page)).toEqual([]);
  });

  for (const [story, label] of [
    ['Playground', PM],
    ['Usage automatic section', 'Automatic'],
  ] as const) {
    test(`AC-5.TB27 When a modifier is held with ArrowRight in ${story}, Then focus and selection do not change and nothing is recorded`, async ({
      page,
      request,
    }) => {
      if (story === 'Playground') await openStory(page, request, story);
      else await openUsage(page, request, 'automatic');
      await recordEvents(page);
      await tab(page, label, 'npm').focus();

      for (const combo of ['Control+ArrowRight', 'Alt+ArrowRight', 'Meta+ArrowRight']) {
        await page.keyboard.press(combo);
        await expect(tab(page, label, 'npm')).toBeFocused();
        await expect(tab(page, label, 'npm')).toHaveAttribute('aria-selected', 'true');
      }
      expect(await events(page)).toEqual([]);
    });
  }

  test('AC-5.TB28 When focus leaves the selected tab by arrows in manual mode, Then Tab lands on the selected tab, not on a panel', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await selectProgrammatically(tabsHost(page, PM), 'yarn');
    await tab(page, PM, 'yarn').focus();

    await page.keyboard.press('ArrowRight');
    await expect(tab(page, PM, 'npm')).toBeFocused();
    await expect(tab(page, PM, 'npm')).toHaveAttribute('tabindex', '-1');

    await page.keyboard.press('Tab');

    await expect(tab(page, PM, 'yarn')).toBeFocused();
  });

  test('AC-5.TB29 When the user clicks a tab, Then the host and tab selected properties are set at dispatch time and the event cannot be canceled', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.evaluate(() => {
      window.__tabSync = [];
      document.addEventListener('au-tab-change', (event) => {
        const host = event.target as TabsHost;
        const { value } = (event as CustomEvent<{ value: string }>).detail;
        const next = host.querySelector(`:scope > au-tab[value="${value}"]`) as
          (HTMLElement & { selected: boolean }) | null;
        event.preventDefault();
        window.__tabSync?.push({
          selected: host.selected,
          tabSelected: next?.selected,
          prevented: event.defaultPrevented,
        });
      });
    });

    await tab(page, PM, 'pnpm').click();

    expect(await page.evaluate(() => window.__tabSync)).toEqual([
      { selected: 'pnpm', tabSelected: true, prevented: false },
    ]);
    await page.evaluate(
      () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    await expect(tab(page, PM, 'pnpm')).toHaveAttribute('aria-selected', 'true');
  });

  test('AC-5.TB30 When the inner set of a nested pair changes, Then only it reacts, the event comes from it, and an outer arrow moves outer focus only', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'nested', '#nested-outer-tabs');
    await tab(page, NESTED, 'pnpm').click();
    await expect(panel(page, NESTED, 'pnpm')).toBeVisible();
    await recordEvents(page);
    await tab(page, 'pnpm options', 'a').focus();

    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'pnpm options', 'b')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(tab(page, 'pnpm options', 'b')).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, NESTED, 'pnpm')).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, NESTED, 'pnpm')).toHaveAttribute('tabindex', '0');
    expect(await events(page)).toEqual([
      {
        targetTag: 'au-tabs',
        targetId: 'nested-inner-tabs',
        value: 'b',
        previousValue: 'a',
        bubbles: true,
        composed: true,
        cancelable: false,
      },
    ]);

    await tab(page, NESTED, 'pnpm').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, NESTED, 'yarn')).toBeFocused();
    await expect(tab(page, 'pnpm options', 'b')).toHaveAttribute('aria-selected', 'true');
    expect(await events(page)).toHaveLength(1);
  });

  test('AC-5.TB31 When the set is read through the accessibility tree, Then the named tablist holds three named tabs and one visible named panel', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await expect(page.getByRole('tablist', { name: PM })).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(3);
    await expect(page.getByRole('tab', { selected: true })).toHaveAccessibleName('npm');
    await expect(page.getByRole('tabpanel', { name: 'npm' })).toBeVisible();
    await expect(page.getByRole('tabpanel')).toHaveCount(1);

    const client = await page.context().newCDPSession(page);
    await client.send('Accessibility.enable');
    const { nodes } = await client.send('Accessibility.getFullAXTree');
    const tablist = nodes.find(
      (node) => node.role?.value === 'tablist' && node.name?.value === PM && !node.ignored,
    );
    expect(tablist, 'the tablist must be in the accessibility tree').toBeDefined();
    const children = (tablist?.childIds ?? []).map((id) =>
      nodes.find((node) => node.nodeId === id),
    );
    expect(children.map((node) => [node?.role?.value, node?.name?.value])).toEqual([
      ['tab', 'npm'],
      ['tab', 'pnpm'],
      ['tab', 'yarn'],
    ]);

    // Chromium's CDP does not report the computed posinset/setsize as AX properties (probed: a tab
    // node only lists `focusable` and `selected`), the same limit as for radios (AC-2.R26). What it
    // exposes is the structure the browser derives them from: pnpm is the second of exactly three
    // tab children of the tablist. The position is not authored either.
    const pnpm = children[1];
    expect(children.findIndex((node) => node === pnpm) + 1).toBe(2);
    expect(children).toHaveLength(3);
    await expect(page.locator('au-tab[aria-posinset], au-tab[aria-setsize]')).toHaveCount(0);
  });

  test('AC-5.TB32 When a consumer styles panels with display block, Then an activated but inactive panel is still hidden and its content is not reachable by Tab', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.addStyleTag({ content: 'au-tab-panel { display: block; }' });
    await page.evaluate(() => {
      const button = document.createElement('button');
      button.id = 'in-pnpm';
      button.textContent = 'inside pnpm';
      document.querySelector('au-tab-panel[value="pnpm"]')?.append(button);
    });
    await selectProgrammatically(tabsHost(page, PM), 'pnpm');
    await selectProgrammatically(tabsHost(page, PM), 'npm');
    await expect(panel(page, PM, 'pnpm')).toHaveAttribute('hidden', '');

    expect(await computed(panel(page, PM, 'pnpm'), 'display')).toBe('none');

    await panel(page, PM, 'npm').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('in-pnpm');
  });

  test('AC-5.TB33 When setFocus is called, Then the tab stop is focused, and with every tab disabled focus does not move', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await addNeighbours(page);
    await selectProgrammatically(tabsHost(page, PM), 'pnpm');

    await tabsHost(page, PM).evaluate((element) => (element as TabsHost).setFocus());
    await expect(tab(page, PM, 'pnpm')).toBeFocused();

    await page.evaluate(() => {
      for (const element of Array.from(document.querySelectorAll('au-tab')))
        element.setAttribute('disabled', '');
    });
    await expect(tab(page, PM, 'pnpm')).toHaveAttribute('aria-disabled', 'true');
    await page.locator('#before').focus();
    await tabsHost(page, PM).evaluate((element) => (element as TabsHost).setFocus());

    await expect(page.locator('#before')).toBeFocused();
  });
});

test.describe('Given au-tabs indicator geometry', () => {
  test('AC-5.TB34 When a tab is selected, Then the indicator sits on its block-end edge and follows a click', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = tabsHost(page, PM);
    await withoutTransition(host);

    await expect.poll(async () => (await indicatorRect(host)).width).toBeGreaterThan(0);
    const npm = await rectOf(tab(page, PM, 'npm'));
    const first = await indicatorRect(host);
    expectClose(first.left, npm.left, 'left');
    expectClose(first.width, npm.width, 'width');
    expectClose(first.bottom, npm.bottom, 'bottom');

    await tab(page, PM, 'yarn').click();
    const yarn = await rectOf(tab(page, PM, 'yarn'));
    await expect
      .poll(async () => Math.abs((await indicatorRect(host)).left - yarn.left))
      .toBeLessThanOrEqual(1);
    const moved = await indicatorRect(host);
    expectClose(moved.width, yarn.width, 'width');
    expectClose(moved.bottom, yarn.bottom, 'bottom');

    const size = await host.evaluate((element) =>
      getComputedStyle(element.shadowRoot?.querySelector('[part="nav"]') as Element)
        .getPropertyValue('--aurora-tabs-active-inline-size')
        .trim(),
    );
    expect(size.endsWith('px')).toBe(true);
    expectClose(Number.parseFloat(size), yarn.width, 'inline-size property');
  });

  test('AC-5.TB35 When a set is vertical or right-to-left, Then the indicator follows the logical edges of the selected tab', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'vertical');
    const vertical = tabsHost(page, 'Vertical');
    const rtl = tabsHost(page, 'Right to left');
    await withoutTransition(vertical);
    await withoutTransition(rtl);
    await selectProgrammatically(vertical, 'pnpm');
    await selectProgrammatically(rtl, 'pnpm');

    const verticalTab = await rectOf(tab(page, 'Vertical', 'pnpm'));
    await expect
      .poll(async () => Math.abs((await indicatorRect(vertical)).top - verticalTab.top))
      .toBeLessThanOrEqual(1);
    const bar = await indicatorRect(vertical);
    expectClose(bar.height, verticalTab.height, 'vertical height');
    expectClose(bar.left, verticalTab.left, 'vertical inline-start edge');

    const rtlTab = await rectOf(tab(page, 'Right to left', 'pnpm'));
    await expect
      .poll(async () => Math.abs((await indicatorRect(rtl)).right - rtlTab.right))
      .toBeLessThanOrEqual(1);
    expectClose((await indicatorRect(rtl)).width, rtlTab.width, 'rtl width');
  });

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`AC-5.TB36 When the overflowing nav is scrolled in ${direction}, Then the indicator scrolls with the selected tab`, async ({
      page,
      request,
    }) => {
      await openUsage(page, request, 'overflow');
      const host = tabsHost(page, 'Many sections');
      await withoutTransition(host);
      if (direction === 'rtl') {
        await page.evaluate(() => {
          const wrapper = document.querySelector('#overflow-tabs') as HTMLElement;
          wrapper.dir = 'rtl';
        });
        // A direction change is not observed; selecting another tab re-measures.
        await selectProgrammatically(host, 'tab-1');
      }
      await selectProgrammatically(host, 'tab-12');
      const last = tab(page, 'Many sections', 'tab-12');
      const scrollNav = (edge: 'start' | 'end'): Promise<void> =>
        host.evaluate(
          (element, [where, dir]) => {
            const nav = element.shadowRoot?.querySelector('[part="nav"]') as HTMLElement;
            const far = dir === 'rtl' ? -1e6 : 1e6;
            nav.scrollLeft = where === 'start' ? 0 : far;
          },
          [edge, direction] as const,
        );

      await scrollNav('start');
      await scrollNav('end');
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );

      const lastRect = await rectOf(last);
      const bar = await indicatorRect(host);
      expectClose(bar.left, lastRect.left, 'left edge');
      expectClose(bar.right, lastRect.right, 'right edge');
    });
  }

  test('AC-5.TB37 When the selected tab grows, Then the indicator width follows within two frames', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = tabsHost(page, PM);
    await withoutTransition(host);
    await expect.poll(async () => (await indicatorRect(host)).width).toBeGreaterThan(0);

    await tab(page, PM, 'npm').evaluate((element) => {
      element.textContent = 'npm with a considerably longer label';
    });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );

    const grown = await rectOf(tab(page, PM, 'npm'));
    expectClose((await indicatorRect(host)).width, grown.width);
  });

  test('AC-5.TB38 When a hidden nested set becomes visible, Then its indicator is already in place without a transition from zero', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'nested', '#nested-outer-tabs');
    const inner = tabsHost(page, 'pnpm options');
    await inner.evaluate((element) =>
      element.style.setProperty('--aurora-tabs-indicator-transition-duration', '10s'),
    );
    await expect(tab(page, NESTED, 'npm')).toHaveAttribute('aria-selected', 'true');

    await tabsHost(page, NESTED).evaluate((element) => {
      (element as TabsHost).selected = 'pnpm';
    });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );

    const innerTab = await rectOf(tab(page, 'pnpm options', 'a'));
    const bar = await indicatorRect(inner);
    expect(innerTab.width).toBeGreaterThan(0);
    expectClose(bar.left, innerTab.left, 'left');
    expectClose(bar.width, innerTab.width, 'width');
  });

  test('AC-5.TB39 When a custom indicator is slotted, Then the default one is not rendered, the slotted one follows the selected tab and axe is clean', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'custom-indicator');
    const label = 'Custom indicator';
    const host = tabsHost(page, label);
    const custom = '.custom-indicator';

    const defaultRendered = await host.evaluate(
      (element) =>
        (element.shadowRoot?.querySelector('[part="indicator"]')?.getClientRects().length ?? 0) > 0,
    );
    expect(defaultRendered).toBe(false);

    const npm = await rectOf(tab(page, label, 'npm'));
    await expect
      .poll(async () => Math.abs((await indicatorRect(host, custom)).left - npm.left))
      .toBeLessThanOrEqual(1);
    const first = await indicatorRect(host, custom);
    expectClose(first.width, npm.width, 'width');
    expectClose(first.top, npm.top, 'top');
    expectClose(first.height, npm.height, 'height');

    await tab(page, label, 'yarn').click();
    const yarn = await rectOf(tab(page, label, 'yarn'));
    await expect
      .poll(async () => Math.abs((await indicatorRect(host, custom)).left - yarn.left))
      .toBeLessThanOrEqual(1);

    const results = await new AxeBuilder({ page })
      .include('[data-section="custom-indicator"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) => violation.id === 'aria-required-children'),
    ).toEqual([]);
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given lazy au-tab-panel content in a browser', () => {
  test('AC-5.TB40 When panels have not been selected, Then their content is absent; after selection it is present and stays mounted', async ({
    page,
    request,
  }) => {
    await openUsage(page, request, 'lazy');
    const label = 'Lazy panels';
    const plain = page.locator('.probe-plain');
    const badges = (): Promise<number> =>
      page.evaluate(() => document.querySelectorAll('au-badge.probe-template').length);

    // Before first selection.
    expect(await plain.evaluate((element) => element.checkVisibility())).toBe(false);
    expect(await plain.evaluate((element) => element.assignedSlot)).toBeNull();
    const lazy = page.locator('[data-section="lazy"]');
    await expect(lazy.getByRole('tabpanel')).toHaveCount(1);
    await expect(lazy.getByRole('tabpanel', { name: 'yarn' })).toHaveCount(0);
    expect(await badges()).toBe(0);
    const client = await page.context().newCDPSession(page);
    await client.send('Accessibility.enable');
    const { nodes } = await client.send('Accessibility.getFullAXTree');
    const names = nodes
      .filter((node) => !node.ignored)
      .map((node) => String(node.name?.value ?? ''))
      .join('|');
    expect(names).not.toContain('Plain content for the third panel.');
    expect(names).not.toContain('Stamped on first selection');

    // After selecting yarn, then pnpm.
    await tab(page, label, 'yarn').click();
    await expect.poll(() => plain.evaluate((element) => element.checkVisibility())).toBe(true);
    await tab(page, label, 'pnpm').click();
    await expect.poll(badges).toBe(1);
    expect(
      await page.evaluate(() =>
        document.querySelector('au-badge.probe-template')?.matches(':defined'),
      ),
    ).toBe(true);

    // Back to npm: both probes stay in the DOM, and nothing is stamped again.
    await tab(page, label, 'npm').click();
    await expect(panel(page, label, 'npm')).toBeVisible();
    expect(await plain.count()).toBe(1);
    expect(await badges()).toBe(1);
    await expect(panel(page, label, 'pnpm')).toBeHidden();
  });
});

test.describe('Given au-tabs theming, forced colors, reduced motion and accessibility', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-5.TBT1 When the ${name} theme is active, Then the tablist border and the indicator use the semantic tokens`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await page.evaluate(
        ([themeName, colorScheme]) => {
          const root = document.documentElement;
          if (themeName) root.setAttribute('data-aurora-theme', themeName);
          else root.removeAttribute('data-aurora-theme');
          if (colorScheme) root.setAttribute('data-aurora-color-scheme', colorScheme);
          else root.removeAttribute('data-aurora-color-scheme');
        },
        [theme, scheme] as const,
      );
      const host = tabsHost(page, PM);

      await expect
        .poll(async () => {
          const border = await shadowStyle(host, 'tablist', 'border-bottom-color');
          return border === (await probe(page, 'border', 'var(--aurora-color-border)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const background = await shadowStyle(host, 'indicator', 'background-color');
          return background === (await probe(page, 'background', 'var(--aurora-color-primary)'));
        })
        .toBe(true);
    });
  }

  test('AC-5.TBT2 When the component tokens are set on the host, Then the indicator and the selected tab use them', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = tabsHost(page, PM);
    await host.evaluate((element) => {
      element.style.setProperty('--aurora-tabs-indicator-color', 'rgb(1, 2, 3)');
      element.style.setProperty('--aurora-tab-selected-color', 'rgb(4, 5, 6)');
    });

    await expect
      .poll(() => shadowStyle(host, 'indicator', 'background-color'))
      .toBe('rgb(1, 2, 3)');
    await expect.poll(() => computed(tab(page, PM, 'npm'), 'color')).toBe('rgb(4, 5, 6)');
  });

  test('AC-5.TBT3 When forced colors are active, Then the indicator uses Highlight with a size, disabled tabs GrayText, and a focused tab an outline', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openUsage(page, request, 'disabled');
    const label = 'Disabled middle tab';
    const host = tabsHost(page, label);
    await host.evaluate((element) => {
      const button = document.createElement('button');
      button.id = 'before';
      button.textContent = 'before';
      element.before(button);
    });

    await expect
      .poll(() => shadowStyle(host, 'indicator', 'background-color'))
      .toBe(await probe(page, 'background', 'Highlight'));
    await expect.poll(async () => (await indicatorRect(host)).width).toBeGreaterThan(0);
    const selected = await rectOf(tab(page, label, 'npm'));
    const bar = await indicatorRect(host);
    expect(bar.height).toBeGreaterThan(0);
    expectClose(bar.left, selected.left, 'under the selected tab');

    expect(await computed(tab(page, label, 'pnpm'), 'color')).toBe(
      await probe(page, 'color', 'GrayText'),
    );

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(host.locator(':scope > au-tab[tabindex="0"]')).toBeFocused();
    expect(await computed(host.locator(':scope > au-tab[tabindex="0"]'), 'outline-style')).not.toBe(
      'none',
    );
  });

  test('AC-5.TBT4 When reduced motion is requested, Then the indicator and the tabs have no transition duration', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = tabsHost(page, PM);
    await host.evaluate((element) =>
      element.style.setProperty('--aurora-tabs-indicator-transition-duration', '300ms'),
    );
    expect(await shadowStyle(host, 'indicator', 'transition-duration')).not.toMatch(/^(0s(, )?)+$/);
    expect(await computed(tab(page, PM, 'npm'), 'transition-duration')).not.toMatch(/^(0s(, )?)+$/);

    await page.emulateMedia({ reducedMotion: 'reduce' });

    const allZero = (value: string): boolean =>
      value.split(',').every((duration) => duration.trim() === '0s');
    const indicator = await shadowStyle(host, 'indicator', 'transition-duration');
    expect(allZero(indicator), `indicator: ${indicator}`).toBe(true);
    const own = await computed(tab(page, PM, 'npm'), 'transition-duration');
    expect(allZero(own), `tab: ${own}`).toBe(true);
  });

  const expectNoSeriousViolations = async (page: Page, scope?: string): Promise<void> => {
    const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
    const results = await (scope ? builder.include(scope) : builder).analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  };

  test('AC-5.TBT5 When axe runs on the Playground and Variants, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await expect(page.getByRole('tablist').first()).toBeVisible();
    await expectNoSeriousViolations(page);

    await openStory(page, request, 'Variants');
    await expect(page.getByRole('tablist')).toHaveCount(5);
    await expectNoSeriousViolations(page);
  });

  for (const section of USAGE_SECTIONS) {
    test(`AC-5.TBT5 When axe runs on the Usage ${section} section, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openUsage(page, request, section);
      await expectNoSeriousViolations(page, `[data-section="${section}"]`);
    });
  }
});

test.describe('Given the Navigation/Tabs stories', () => {
  test('When the Storybook catalogue is read, Then au-tabs has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Navigation/Tabs')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents each way to use au-tabs in its own section', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Navigation/Tabs', 'Usage'));
    await waitForStoryContent(page, `[data-section="${USAGE_SECTIONS[0]}"]`);

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    for (const section of USAGE_SECTIONS) {
      await expect(page.locator(`[data-section="${section}"] code`).first()).toBeVisible();
    }
  });
});
