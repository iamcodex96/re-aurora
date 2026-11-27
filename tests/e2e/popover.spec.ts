import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames } from './helpers/storybook';
import {
  FORCE,
  THEMES,
  activeInfo,
  alphaOf,
  allZero,
  boxOf,
  clicksOn,
  collectWarnings,
  countClicks,
  innerButton,
  openStory,
  probeColor,
  recordEvents,
  recorded,
  settle,
  styleOf,
} from './helpers/overlay';

const TITLE = 'Overlays/Popover';
/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'basic',
  'native-trigger',
  'autofocus',
  'nested',
  'placements',
  'in-dialog',
] as const;
const PLACEMENTS = [
  'top',
  'top-start',
  'top-end',
  'bottom',
  'bottom-start',
  'bottom-end',
  'start',
  'end',
] as const;
const EVENTS = ['au-open', 'au-close', 'au-before-close'];
const OFFSET = 8;

type PopoverElement = HTMLElement & {
  open: boolean;
  show(): Promise<void>;
  hide(): Promise<void>;
};

/** The Playground: `#before`, `#trigger`, `#filters`, `#after` and a far `#outside` button. */
const playground = (page: Page, request: Parameters<typeof openStory>[1]) =>
  openStory(page, request, TITLE, 'Playground', '#popover-playground');

/**
 * The Usage page, ready once the named `data-section` is mounted. Every id inside a section is
 * prefixed with the section, for example `#nested-trigger`, because all sections share one
 * document.
 */
const usage = (page: Page, request: Parameters<typeof openStory>[1], section: string) =>
  openStory(page, request, TITLE, 'Usage', `[data-section="${section}"]`);

const isOpen = (page: Page, selector = '#filters'): Promise<boolean> =>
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

test.describe('au-popover behavior', () => {
  test('When the Storybook catalogue is read, Then the popover has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
  });

  test('When the usage story is rendered, Then it documents each way to use a popover in its own section', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    await expect(page.locator('[data-section="basic"] article code').first()).toContainText(
      'popovertarget',
    );
  });

  test('When the usage Basic trigger is activated, Then its own popover opens and no other one does', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');

    await page.locator('#basic-trigger').click();

    await expect(page.locator('#basic-filters')).toBeVisible();
    await expect(page.locator('au-popover:popover-open')).toHaveCount(1);
  });

  test('When the variants story is rendered, Then each of the eight placements has its own trigger and popover', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Variants', '[data-placement] >> nth=0');

    const placements = await page
      .locator('[data-placement]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-placement')));
    expect(placements).toEqual([...PLACEMENTS]);
    await expect(page.locator('au-popover')).toHaveCount(8);

    await page.locator('#variant-top-end-trigger').click();

    await expect(page.locator('#variant-top-end-popover')).toBeVisible();
    await expect(page.locator('au-popover:popover-open')).toHaveCount(1);
    await expect(page.locator('#variant-top-end-popover')).toHaveAttribute('placement', 'top-end');
  });

  test('When the Playground trigger is activated, Then the popover opens with the control placement', async ({
    page,
    request,
  }) => {
    await playground(page, request);

    await page.locator('#trigger').click();

    await expect(page.locator('#filters')).toBeVisible();
    await expect(page.locator('#filters')).toHaveAttribute('placement', 'bottom-start');
  });

  test('AC-4.P17 When #trigger is clicked and then Escape is pressed, Then the popover opens anchored with expanded state and closes with typed events', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    const inner = await innerButton(page, '#trigger');
    await page.locator('#trigger').click();

    await expect(page.locator('#filters')).toBeVisible();
    await expect.poll(async () => (await recorded(page, 'au-open')).length).toBe(1);
    expect((await axNode(page, inner)).expanded).toBe(true);
    const trigger = await boxOf(page.locator('#trigger'), true);
    const popover = await boxOf(page.locator('#filters'));
    expect(popover.top - trigger.bottom).toBeCloseTo(OFFSET, 0);
    expect(popover.left).toBeCloseTo(trigger.left, 0);

    await page.keyboard.press('Escape');

    await expect(page.locator('#filters')).toBeHidden();
    await expect.poll(async () => types(page)).toEqual(['au-open', 'au-before-close', 'au-close']);
    const [, before, close] = await recorded(page);
    expect(before).toMatchObject({
      detail: { reason: 'escape' },
      cancelable: false,
      bubbles: true,
      composed: true,
      target: 'au-popover#filters',
    });
    expect(close).toMatchObject({ detail: { reason: 'escape' }, target: 'au-popover#filters' });
    expect((await axNode(page, inner)).expanded).toBe(false);
  });

  test('AC-4.P18 When the popover is used from the keyboard, Then focus stays on the trigger, Tab enters it, Escape returns to the trigger and Tab past the end reaches #after', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await focusInner(page, '#trigger');

    await page.keyboard.press('Enter');
    await expect(page.locator('#filters')).toBeVisible();
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);

    await page.keyboard.press('Tab');
    expect((await activeInfo(page)).chain).toEqual(['a#inside-link']);

    await page.keyboard.press('Escape');
    await expect(page.locator('#filters')).toBeHidden();
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);

    await page.keyboard.press('Enter');
    await expect(page.locator('#filters')).toBeVisible();
    for (let press = 0; press < 6; press += 1) {
      await page.keyboard.press('Tab');
      if (
        !(await page.evaluate(() =>
          document.querySelector('#filters')?.contains(document.activeElement),
        ))
      )
        break;
    }
    expect((await activeInfo(page)).chain).toEqual(['button#after']);
  });

  test('AC-4.P19 When #outside is clicked, Then it light-dismisses without stealing the click, and the trigger toggles it closed with focus on the trigger', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await countClicks(page, '#outside');
    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();

    await page.locator('#outside').click();

    await expect(page.locator('#filters')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'light-dismiss' });
    expect(await clicksOn(page, '#outside')).toBe(1);
    expect((await activeInfo(page)).chain).not.toContain('au-button#trigger');

    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();
    await page.locator('#trigger').click();

    await expect(page.locator('#filters')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(2);
    expect((await recorded(page, 'au-close'))[1]?.detail).toEqual({ reason: 'trigger' });
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
  });

  test('AC-4.P20 When a native button is the trigger, Then it opens with expanded state, and show() by script anchors below it', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'native-trigger');
    const trigger = page.locator('#native-trigger-trigger');
    // Keep the trigger near the top, so the popover has room to sit below it.
    await trigger.evaluate((element) => element.scrollIntoView({ block: 'start' }));
    const handle = (await trigger.elementHandle())!;
    await trigger.click();

    await expect(page.locator('#native-trigger-filters')).toBeVisible();
    expect((await axNode(page, handle)).expanded).toBe(true);

    await page.keyboard.press('Escape');
    await expect(page.locator('#native-trigger-filters')).toBeHidden();
    await page.evaluate(() =>
      (document.getElementById('native-trigger-filters') as PopoverElement).show(),
    );

    await expect(page.locator('#native-trigger-filters')).toBeVisible();
    const triggerBox = await boxOf(trigger);
    const popover = await boxOf(page.locator('#native-trigger-filters'));
    expect(popover.left).toBeCloseTo(triggerBox.left, 0);
    expect(popover.top).toBeGreaterThan(triggerBox.bottom);
  });

  test('AC-4.P21 When the Autofocus popover opens, Then #autofocus-name is focused, Escape and hide() return focus to the trigger', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'autofocus');
    await page.locator('#autofocus-trigger').click();
    await expect(page.locator('#autofocus-filters')).toBeVisible();
    expect((await activeInfo(page)).chain).toEqual(['input#autofocus-name']);

    await page.keyboard.press('Escape');
    await expect(page.locator('#autofocus-filters')).toBeHidden();
    expect((await activeInfo(page)).chain).toEqual(['au-button#autofocus-trigger', 'button']);

    await page.locator('#autofocus-trigger').click();
    await expect(page.locator('#autofocus-filters')).toBeVisible();
    expect((await activeInfo(page)).chain).toEqual(['input#autofocus-name']);
    await page.evaluate(() =>
      (document.getElementById('autofocus-filters') as PopoverElement).hide(),
    );

    await expect(page.locator('#autofocus-filters')).toBeHidden();
    expect((await activeInfo(page)).chain).toEqual(['au-button#autofocus-trigger', 'button']);
  });

  test('AC-4.P22 When popovers are nested, Then Escape closes only the inner one and an outside click closes the outer one as a light dismiss', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'nested');
    await recordEvents(page, EVENTS);
    await page.locator('#nested-trigger').click();
    await expect(page.locator('#nested-outer')).toBeVisible();
    await page.locator('#nested-inner-trigger').click();
    await expect(page.locator('#nested-inner')).toBeVisible();
    await expect(page.locator('#nested-outer')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.locator('#nested-inner')).toBeHidden();
    await expect(page.locator('#nested-outer')).toBeVisible();
    await expect
      .poll(async () => (await recorded(page, 'au-close')).map((event) => event.target))
      .toEqual(['au-popover#nested-inner']);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({ reason: 'escape' });

    await page.locator('#nested-outside').click();

    await expect(page.locator('#nested-outer')).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(2);
    const outerClose = (await recorded(page, 'au-close'))[1];
    expect(outerClose?.target).toBe('au-popover#nested-outer');
    expect(outerClose?.detail).toEqual({ reason: 'light-dismiss' });
  });

  test('AC-4.P23 When the trigger is near the viewport bottom, Then the popover flips above it', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.evaluate(() => {
      const trigger = document.getElementById('trigger') as HTMLElement;
      trigger.style.cssText = 'position: fixed; left: 40px; bottom: 10px;';
    });

    await page.locator('#trigger').click();

    await expect(page.locator('#filters')).toBeVisible();
    const trigger = await boxOf(page.locator('#trigger'), true);
    const popover = await boxOf(page.locator('#filters'));
    expect(popover.bottom).toBeLessThanOrEqual(trigger.top);
  });

  test('AC-4.P23 When CSS anchor positioning is forced off, Then the script positioning gives the same gap and left edge, flips near the bottom and follows a scroll', async ({
    page,
    request,
  }) => {
    await page.addInitScript(FORCE.noAnchorPositioning);
    await playground(page, request);
    await page.evaluate(() => {
      document.body.style.minHeight = '3000px';
    });
    await page.locator('#trigger').click();

    await expect(page.locator('#filters')).toBeVisible();
    await expect
      .poll(async () => {
        const trigger = await boxOf(page.locator('#trigger'), true);
        const popover = await boxOf(page.locator('#filters'));
        return [Math.round(popover.top - trigger.bottom), Math.round(popover.left - trigger.left)];
      })
      .toEqual([OFFSET, 0]);

    await page.evaluate(() => window.scrollBy(0, 100));
    await settle(page);
    const trigger = await boxOf(page.locator('#trigger'), true);
    const popover = await boxOf(page.locator('#filters'));
    expect(Math.round(popover.top - trigger.bottom)).toBe(OFFSET);
    expect(Math.round(popover.left - trigger.left)).toBe(0);

    await page.keyboard.press('Escape');
    await expect(page.locator('#filters')).toBeHidden();
    await page.evaluate(() => {
      (document.getElementById('trigger') as HTMLElement).style.cssText =
        'position: fixed; left: 40px; bottom: 10px;';
    });
    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();
    await expect
      .poll(async () => {
        const flippedTrigger = await boxOf(page.locator('#trigger'), true);
        const flipped = await boxOf(page.locator('#filters'));
        return flipped.bottom <= flippedTrigger.top;
      })
      .toBe(true);
  });

  test('AC-4.P24 When each placement is opened, Then the popover sits on the side and alignment of the placement table', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await usage(page, request, 'placements');
    await page.evaluate(() => {
      (document.getElementById('placements-trigger') as HTMLElement).style.cssText =
        'position: fixed; left: 480px; top: 340px;';
    });

    const cases: Array<
      [
        string,
        (t: Awaited<ReturnType<typeof boxOf>>, p: Awaited<ReturnType<typeof boxOf>>) => number[],
      ]
    > = [
      [
        'top',
        (t, p) => [p.bottom - (t.top - OFFSET), p.left + p.width / 2 - (t.left + t.width / 2)],
      ],
      ['top-start', (t, p) => [p.bottom - (t.top - OFFSET), p.left - t.left]],
      ['top-end', (t, p) => [p.bottom - (t.top - OFFSET), p.right - t.right]],
      [
        'bottom',
        (t, p) => [p.top - (t.bottom + OFFSET), p.left + p.width / 2 - (t.left + t.width / 2)],
      ],
      ['bottom-start', (t, p) => [p.top - (t.bottom + OFFSET), p.left - t.left]],
      ['bottom-end', (t, p) => [p.top - (t.bottom + OFFSET), p.right - t.right]],
      [
        'start',
        (t, p) => [p.right - (t.left - OFFSET), p.top + p.height / 2 - (t.top + t.height / 2)],
      ],
      [
        'end',
        (t, p) => [p.left - (t.right + OFFSET), p.top + p.height / 2 - (t.top + t.height / 2)],
      ],
    ];
    for (const [placement, deltas] of cases) {
      await page.evaluate((value) => {
        document.getElementById('placements-popover')?.setAttribute('placement', value);
      }, placement);
      await page.locator('#placements-trigger').click();
      await expect(page.locator('#placements-popover')).toBeVisible();
      await settle(page);
      const trigger = await boxOf(page.locator('#placements-trigger'), true);
      const popover = await boxOf(page.locator('#placements-popover'));
      for (const delta of deltas(trigger, popover)) {
        expect(Math.abs(delta), `placement ${placement}`).toBeLessThanOrEqual(1);
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('#placements-popover')).toBeHidden();
    }

    await page.evaluate(() => {
      document.getElementById('placements-popover')?.setAttribute('placement', 'bogus');
    });
    await page.locator('#placements-trigger').click();
    await expect(page.locator('#placements-popover')).toBeVisible();
    const trigger = await boxOf(page.locator('#placements-trigger'), true);
    const popover = await boxOf(page.locator('#placements-popover'));
    expect(Math.abs(popover.top - (trigger.bottom + OFFSET))).toBeLessThanOrEqual(1);
    expect(Math.abs(popover.left - trigger.left)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#placements-popover')).toBeHidden();

    await page.evaluate(() => {
      document.querySelector('[data-section="placements"]')?.setAttribute('dir', 'rtl');
      document.getElementById('placements-popover')?.setAttribute('placement', 'bottom-start');
    });
    await page.locator('#placements-trigger').click();
    await expect(page.locator('#placements-popover')).toBeVisible();
    const rtlTrigger = await boxOf(page.locator('#placements-trigger'), true);
    const rtlPopover = await boxOf(page.locator('#placements-popover'));
    expect(Math.abs(rtlPopover.right - rtlTrigger.right)).toBeLessThanOrEqual(1);
  });

  test('AC-4.P25 When a consumer sets display on the host, Then it is none while closed and honored while open', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.addStyleTag({ content: 'au-popover { display: flex; }' });

    expect(await page.locator('#filters').evaluate((el) => getComputedStyle(el).display)).toBe(
      'none',
    );
    expect(await page.locator('#filters').boundingBox()).toBeNull();

    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();
    expect(await page.locator('#filters').evaluate((el) => getComputedStyle(el).display)).toBe(
      'flex',
    );
  });

  test('AC-4.P26 When the Popover API is missing, Then the content is visible in flow, there is no popover attribute and one warning, and clicking the trigger throws nothing', async ({
    page,
    request,
  }) => {
    await page.addInitScript(FORCE.noPopoverApi);
    const warnings = collectWarnings(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await playground(page, request);

    expect(await page.locator('#inside-link').boundingBox()).not.toBeNull();
    await expect(page.locator('#filters')).not.toHaveAttribute('popover', /.*/);
    const mine = warnings.filter((text) => text.includes('au-popover'));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain('Popover API');

    await page.locator('#trigger').click();
    await settle(page);
    expect(errors).toEqual([]);
  });

  test('AC-4.P27 When the open host is moved by script, Then it is still open and no event is recorded', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();
    // The native `toggle` event arrives a task after the open: wait for its au-open first.
    await expect.poll(async () => types(page)).toEqual(['au-open']);

    await page.evaluate(() => document.body.appendChild(document.getElementById('filters')!));
    await settle(page);

    expect(await isOpen(page)).toBe(true);
    expect(await types(page)).toEqual(['au-open']);
  });

  test('AC-4.P28 When only the au-popover module is imported, Then a native trigger opens it anchored below', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-popover',
      '<button popovertarget="p" id="t">Open</button><au-popover id="p"><a href="#x">Link</a></au-popover>',
    );

    await page.locator('#t').click();

    await expect(page.locator('#p')).toBeVisible();
    const trigger = await boxOf(page.locator('#t'));
    const popover = await boxOf(page.locator('#p'));
    expect(popover.top - trigger.bottom).toBeCloseTo(OFFSET, 0);
    expect(popover.left).toBeCloseTo(trigger.left, 0);
  });

  test('AC-4.P29 When a popover is used inside a modal dialog, Then it is usable and Escape closes the popover first and the dialog second', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'in-dialog');
    await page.locator('#in-dialog-open').click();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();

    await page.locator('#in-dialog-trigger').click();

    await expect(page.locator('#in-dialog-filters')).toBeVisible();
    const hit = await page.evaluate(() => {
      const popover = document.getElementById('in-dialog-filters') as HTMLElement;
      const rect = popover.getBoundingClientRect();
      const element = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      return element === popover || popover.contains(element);
    });
    expect(hit).toBe(true);

    await page.keyboard.press('Escape');
    await expect(page.locator('#in-dialog-filters')).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
  });

  test('AC-4.P33 When a popover has no trigger and show() is called, Then it is centered in the viewport with one anchor warning', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    const warnings = collectWarnings(page);
    await openModuleFixture(page, 'au-popover', '<au-popover id="lonely">Text</au-popover>');

    await page.evaluate(() => (document.getElementById('lonely') as PopoverElement).show());

    await expect(page.locator('#lonely')).toBeVisible();
    await expect
      .poll(async () => {
        const box = await boxOf(page.locator('#lonely'));
        return [
          Math.abs(box.left + box.width / 2 - 500) <= 1,
          Math.abs(box.top + box.height / 2 - 350) <= 1,
        ];
      })
      .toEqual([true, true]);
    const mine = warnings.filter((text) => text.includes('au-popover'));
    expect(mine).toHaveLength(1);
    expect(mine[0]).toContain('anchor');
  });
});

test.describe('au-button forwards with au-popover', () => {
  test('AC-4.B6 When an au-popover is appended after load and the trigger is clicked, Then it opens and the inner button is expanded', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-button', 'au-popover'],
      '<au-button id="t" popovertarget="late">Open</au-button>',
    );
    await page.evaluate(() => {
      const popover = document.createElement('au-popover');
      popover.id = 'late';
      popover.textContent = 'Late';
      document.body.appendChild(popover);
    });
    await page.evaluate(() => customElements.whenDefined('au-popover'));
    const inner = await innerButton(page, '#t');

    await page.locator('#t').click();

    await expect(page.locator('#late')).toBeVisible();
    expect(await isOpen(page, '#late')).toBe(true);
    expect((await axNode(page, inner)).expanded).toBe(true);
  });

  for (const state of ['disabled', 'loading'] as const) {
    test(`AC-4.B7 When the trigger is ${state} and is clicked, Then the popover does not open and no au-open is recorded`, async ({
      page,
      request,
    }) => {
      await playground(page, request);
      await recordEvents(page, EVENTS);
      await page.evaluate((name) => {
        (document.getElementById('trigger') as HTMLElement).toggleAttribute(name, true);
      }, state);
      await settle(page);

      const box = (await page.locator('#trigger').boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await settle(page);

      expect(await isOpen(page)).toBe(false);
      expect(await recorded(page, 'au-open')).toEqual([]);
    });
  }
});

test.describe('au-popover theming', () => {
  for (const theme of THEMES) {
    test(`AC-4.P30 When the ${theme} theme is active, Then the popover uses the text color token on an opaque background`, async ({
      page,
      request,
    }) => {
      await playground(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await page.locator('#trigger').click();
      await expect(page.locator('#filters')).toBeVisible();

      // Poll: colors transition after a theme switch.
      await expect
        .poll(() => styleOf(page, '#filters', 'color'))
        .toBe(await probeColor(page, 'color', 'var(--aurora-color-text)'));
      await expect
        .poll(async () => alphaOf(await styleOf(page, '#filters', 'background-color')))
        .toBe(1);
    });
  }

  test('AC-4.P30 When a consumer sets the border color and offset custom properties, Then the popover uses them', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.evaluate(() => {
      const host = document.getElementById('filters') as HTMLElement;
      host.style.setProperty('--aurora-popover-border-color', 'rgb(4, 5, 6)');
      host.style.setProperty('--aurora-popover-offset', '20px');
    });
    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();

    await expect.poll(() => styleOf(page, '#filters', 'border-top-color')).toBe('rgb(4, 5, 6)');
    const trigger = await boxOf(page.locator('#trigger'), true);
    const popover = await boxOf(page.locator('#filters'));
    expect(Math.abs(popover.top - trigger.bottom - 20)).toBeLessThanOrEqual(1);
  });

  test('AC-4.P31 When forced colors are active, Then the popover has a CanvasText border and CanvasText text', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await playground(page, request);
    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();

    const canvasText = await probeColor(page, 'border', 'CanvasText');
    await expect.poll(() => styleOf(page, '#filters', 'border-top-color')).toBe(canvasText);
    expect(await styleOf(page, '#filters', 'border-top-width')).not.toBe('0px');
    await expect.poll(() => styleOf(page, '#filters', 'color')).toBe(canvasText);
  });

  test('AC-4.P31 When reduced motion is requested, Then every transition duration is 0s and the events are unchanged', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page, EVENTS);
    expect(allZero(await styleOf(page, '#filters', 'transition-duration'))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('#trigger').click();
    await expect(page.locator('#filters')).toBeVisible();
    const value = await styleOf(page, '#filters', 'transition-duration');
    expect(allZero(value), value).toBe(true);

    await page.keyboard.press('Escape');
    await expect(page.locator('#filters')).toBeHidden();
    await expect.poll(async () => types(page)).toEqual(['au-open', 'au-before-close', 'au-close']);
  });
});

test.describe('au-popover accessibility', () => {
  /** Scoped to one Usage section when given; an open popover is a descendant of its section. */
  const seriousOrCritical = async (page: Page, section?: string) => {
    const builder = new AxeBuilder({ page });
    if (section) builder.include(`[data-section="${section}"]`);
    const results = await builder.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    return results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );
  };

  for (const theme of THEMES) {
    test(`AC-4.P32 When axe runs on the open Basic popover in the ${theme} theme, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      // Stabilize colors: they otherwise transition after the theme switch and skew contrast.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await playground(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await page.locator('#trigger').click();
      await expect(page.locator('#filters')).toBeVisible();

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  for (const section of ['native-trigger', 'autofocus'] as const) {
    test(`AC-4.P32 When axe runs on the ${section} section with the popover open, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await usage(page, request, section);
      await page.locator(`#${section}-trigger`).click();
      await expect(page.locator(`#${section}-filters`)).toBeVisible();

      expect(await seriousOrCritical(page, section)).toEqual([]);
    });
  }

  test('AC-4.P32 When axe runs on Nested with both popovers open, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'nested');
    await page.locator('#nested-trigger').click();
    await page.locator('#nested-inner-trigger').click();
    await expect(page.locator('#nested-inner')).toBeVisible();

    expect(await seriousOrCritical(page, 'nested')).toEqual([]);
  });

  test('AC-4.P32 When axe runs on In Dialog with the popover open, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'in-dialog');
    await page.locator('#in-dialog-open').click();
    await page.locator('#in-dialog-trigger').click();
    await expect(page.locator('#in-dialog-filters')).toBeVisible();

    expect(await seriousOrCritical(page, 'in-dialog')).toEqual([]);
  });
});
