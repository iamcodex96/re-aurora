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
  collectWarnings,
  innerButton,
  openStory,
  probeColor,
  settle,
  styleOf,
} from './helpers/overlay';

const TITLE = 'Overlays/Tooltip';
/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'basic',
  'native-trigger',
  'icon-button',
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
const OFFSET = 8;
const TIP = 'Saves the file';

type TooltipElement = HTMLElement & { show(): Promise<void>; hide(): Promise<void> };
type Request = Parameters<typeof openStory>[1];

/** The Playground: `#before`, `#trigger`, `#tip`, `#after` and a far `#outside` button. */
const playground = (page: Page, request: Request) =>
  openStory(page, request, TITLE, 'Playground', '#tooltip-playground');

/**
 * The Usage page, ready once the named `data-section` is mounted. Every id inside a section is
 * prefixed with the section, for example `#placements-tip`, because all sections share one
 * document.
 */
const usage = (page: Page, request: Request, section: string) =>
  openStory(page, request, TITLE, 'Usage', `[data-section="${section}"]`);

const isOpen = (page: Page, selector = '#tip'): Promise<boolean> =>
  page.evaluate(
    (target) => document.querySelector(target)?.matches(':popover-open') ?? false,
    selector,
  );

/** The geometry that every positioning mode must agree on: gap above the trigger and center. */
async function topGeometry(page: Page, trigger = '#trigger') {
  const triggerBox = await boxOf(page.locator(trigger), true);
  const tip = await boxOf(page.locator('#tip'));
  return {
    gap: Math.round(triggerBox.top - tip.bottom),
    centerDelta: Math.round(tip.left + tip.width / 2 - (triggerBox.left + triggerBox.width / 2)),
  };
}

/** Move the mouse to the center of an element. */
async function pointAt(page: Page, selector: string): Promise<void> {
  const box = (await page.locator(selector).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

/** The AC-4.T15 first sentence: keyboard focus shows the tooltip, Escape hides it and keeps it hidden. */
async function expectKeyboardEscape(page: Page): Promise<void> {
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#tip')).toBeVisible();
  expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);

  await page.keyboard.press('Escape');

  await expect(page.locator('#tip')).toBeHidden();
  expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
  await page.waitForTimeout(1000);
  await expect(page.locator('#tip')).toBeHidden();
}

/** AC-4.T16: inside a modal dialog the tooltip is hoverable, and Escape closes it before the dialog. */
async function expectInDialog(page: Page, request: Request): Promise<void> {
  await usage(page, request, 'in-dialog');
  await page.locator('#in-dialog-open').click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();

  for (
    let press = 0;
    press < 8 && (await activeInfo(page)).chain.join('>') !== 'au-button#in-dialog-trigger>button';
    press += 1
  ) {
    await page.keyboard.press('Tab');
  }
  expect((await activeInfo(page)).chain).toEqual(['au-button#in-dialog-trigger', 'button']);
  await expect(page.locator('#in-dialog-tip')).toBeVisible();
  const hit = await page.evaluate(() => {
    const tip = document.getElementById('in-dialog-tip') as HTMLElement;
    const rect = tip.getBoundingClientRect();
    const element = document.elementFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
    return element === tip || tip.contains(element);
  });
  expect(hit).toBe(true);

  await page.keyboard.press('Escape');
  await expect(page.locator('#in-dialog-tip')).toBeHidden();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeHidden();
}

test.describe('au-tooltip behavior', () => {
  test('When the Storybook catalogue is read, Then the tooltip has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
  });

  test('When the usage story is rendered, Then it documents each way to use a tooltip in its own section', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    await expect(page.locator('[data-section="basic"] article code').first()).toContainText(
      'for="basic-trigger"',
    );
  });

  test('When the usage Basic trigger is focused by keyboard, Then only its own tooltip shows and it describes the trigger', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');
    await page.locator('#basic-before').focus();

    await page.keyboard.press('Tab');

    await expect(page.locator('#basic-tip')).toBeVisible();
    await expect(page.locator('au-tooltip:popover-open')).toHaveCount(1);
    expect((await axNode(page, await innerButton(page, '#basic-trigger'))).description).toBe(TIP);
  });

  test('When the usage Icon Button section is rendered, Then the icon-only button has the accessible name Save and the tooltip as its description', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'icon-button');
    const inner = await innerButton(page, '#icon-button-trigger');

    const node = await axNode(page, inner);

    expect(node.name).toBe('Save');
    expect(node.description).toBe(TIP);
    await page.locator('#icon-button-before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#icon-button-tip')).toBeVisible();
  });

  test('When the variants story is rendered, Then each of the eight placements has its own trigger and tooltip', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Variants', '[data-placement] >> nth=0');

    const placements = await page
      .locator('[data-placement]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-placement')));
    expect(placements).toEqual([...PLACEMENTS]);
    await expect(page.locator('au-tooltip')).toHaveCount(8);

    await page.locator('#variant-bottom-end-trigger').scrollIntoViewIfNeeded();
    await pointAt(page, '#variant-bottom-end-trigger');

    await expect.poll(() => isOpen(page, '#variant-bottom-end-tip'), { timeout: 1500 }).toBe(true);
    await expect(page.locator('#variant-bottom-end-tip')).toHaveAttribute(
      'placement',
      'bottom-end',
    );
  });

  test('When the Playground is rendered, Then the tooltip shows the control text for its trigger', async ({
    page,
    request,
  }) => {
    await playground(page, request);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');

    await expect(page.locator('#tip')).toHaveText(TIP);
    await expect(page.locator('#tip')).toBeVisible();
  });

  test('AC-4.T12 When the trigger is hovered, Then the tooltip appears after the delay, one offset above, and the description is unchanged', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    const inner = await innerButton(page, '#trigger');
    expect((await axNode(page, inner)).description).toBe(TIP);

    await pointAt(page, '#trigger');
    await page.waitForTimeout(300);
    await expect(page.locator('#tip')).toBeHidden();

    await expect.poll(() => isOpen(page), { timeout: 1500 }).toBe(true);
    await expect(page.locator('#tip')).toBeVisible();
    await expect(page.locator('#tip')).toHaveAttribute('role', 'tooltip');
    await expect(page.getByRole('tooltip')).toBeVisible();
    const { gap, centerDelta } = await topGeometry(page);
    expect(Math.abs(gap - OFFSET)).toBeLessThanOrEqual(1);
    expect(Math.abs(centerDelta)).toBeLessThanOrEqual(1);
    expect((await axNode(page, inner)).description).toBe(TIP);
  });

  test('AC-4.T13 When the pointer moves from the trigger onto the tooltip, Then it stays, and it hides when the pointer moves away', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await pointAt(page, '#trigger');
    await expect.poll(() => isOpen(page), { timeout: 1500 }).toBe(true);

    const tip = (await page.locator('#tip').boundingBox())!;
    await page.mouse.move(tip.x + tip.width / 2, tip.y + tip.height / 2, { steps: 5 });
    await page.waitForTimeout(1000);
    expect(await isOpen(page)).toBe(true);

    await pointAt(page, '#outside');
    await expect.poll(() => isOpen(page), { timeout: 1000 }).toBe(false);
  });

  test('AC-4.T14 When the trigger is reached with Tab, Then the tooltip shows without taking focus, and it hides when focus leaves', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.locator('#before').focus();

    await page.keyboard.press('Tab');

    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
    await expect.poll(() => isOpen(page), { timeout: 200 }).toBe(true);

    await page.keyboard.press('Tab');

    expect((await activeInfo(page)).chain).toEqual(['button#after']);
    await expect.poll(() => isOpen(page), { timeout: 1000 }).toBe(false);
    const tipFocused = await page.evaluate(
      () => document.activeElement === document.getElementById('tip'),
    );
    expect(tipFocused).toBe(false);
  });

  test('AC-4.T15 When Escape is pressed on a focused trigger, Then the tooltip hides and stays hidden until focus returns', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await expectKeyboardEscape(page);

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#tip')).toBeVisible();
  });

  test('AC-4.T15 When Escape is pressed on a hover-shown tooltip, Then it hides and stays hidden while the mouse stays still', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await pointAt(page, '#trigger');
    await expect.poll(() => isOpen(page), { timeout: 1500 }).toBe(true);

    await page.keyboard.press('Escape');

    await expect.poll(() => isOpen(page), { timeout: 500 }).toBe(false);
    await page.waitForTimeout(1000);
    expect(await isOpen(page)).toBe(false);
  });

  test('AC-4.T16 When the trigger is inside a modal dialog, Then the tooltip is hoverable and Escape closes the tooltip first and the dialog second', async ({
    page,
    request,
  }) => {
    await expectInDialog(page, request);
  });

  test('AC-4.T17 When popover="hint" is not available, Then the tooltip is a manual popover and the Escape behaviors still hold', async ({
    page,
    request,
  }) => {
    await page.addInitScript(FORCE.noHint);
    await playground(page, request);
    await expect(page.locator('#tip')).toHaveAttribute('popover', 'manual');
    await expectKeyboardEscape(page);

    await expectInDialog(page, request);
    await expect(page.locator('#in-dialog-tip')).toHaveAttribute('popover', 'manual');
  });

  test('AC-4.T18 When the Popover API is missing, Then the text is visible in flow with role tooltip, the description holds and one warning is logged', async ({
    page,
    request,
  }) => {
    await page.addInitScript(FORCE.noPopoverApi);
    const warnings = collectWarnings(page);
    await playground(page, request);

    await expect(page.locator('#tip')).toBeVisible();
    await expect(page.locator('#tip')).toHaveAttribute('role', 'tooltip');
    await expect(page.locator('#tip')).not.toHaveAttribute('popover', /.*/);
    const inner = await innerButton(page, '#trigger');
    expect((await axNode(page, inner)).description).toBe(TIP);
    const mine = warnings.filter((text) => text.includes('au-tooltip'));
    expect(mine).toHaveLength(1);
  });

  test('AC-4.T19 When CSS anchor positioning is forced off, Then the gap and center match the CSS mode, and bottom, start and end sit on their sides', async ({
    page,
    request,
  }) => {
    await page.addInitScript(FORCE.noAnchorPositioning);
    await playground(page, request);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#tip')).toBeVisible();
    await expect.poll(() => topGeometry(page)).toEqual({ gap: OFFSET, centerDelta: 0 });

    await usage(page, request, 'placements');
    await page.evaluate(() => {
      (document.getElementById('placements-trigger') as HTMLElement).style.cssText =
        'position: fixed; left: 480px; top: 340px;';
    });
    for (const placement of ['bottom', 'start', 'end']) {
      await page.evaluate(async (value) => {
        const tip = document.getElementById('placements-tip') as TooltipElement;
        tip.setAttribute('placement', value);
        await tip.show();
      }, placement);
      await expect(page.locator('#placements-tip')).toBeVisible();
      await expect
        .poll(async () => {
          const trigger = await boxOf(page.locator('#placements-trigger'), true);
          const tip = await boxOf(page.locator('#placements-tip'));
          if (placement === 'bottom') return Math.round(tip.top - trigger.bottom);
          if (placement === 'start') return Math.round(trigger.left - tip.right);
          return Math.round(tip.left - trigger.right);
        })
        .toBe(OFFSET);
      await page.evaluate(() =>
        (document.getElementById('placements-tip') as TooltipElement).hide(),
      );
      await expect(page.locator('#placements-tip')).toBeHidden();
    }
  });

  test('AC-4.T20 When only the au-tooltip module is imported and a native button is hovered, Then the tooltip shows and the button is described by it', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-tooltip',
      `<button id="trigger" aria-describedby="tip">Save</button><au-tooltip id="tip" for="trigger">${TIP}</au-tooltip>`,
    );
    const handle = (await page.locator('#trigger').elementHandle())!;

    await pointAt(page, '#trigger');

    await expect.poll(() => isOpen(page), { timeout: 1500 }).toBe(true);
    await expect(page.locator('#tip')).toBeVisible();
    expect((await axNode(page, handle)).description).toBe(TIP);
  });

  test('AC-4.T23 When a tooltip has no trigger and show() is called, Then it is centered in the viewport', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await openModuleFixture(
      page,
      'au-tooltip',
      '<au-tooltip id="tip" for="missing">Text</au-tooltip>',
    );

    await page.evaluate(() => (document.getElementById('tip') as TooltipElement).show());

    await expect(page.locator('#tip')).toBeVisible();
    await expect
      .poll(async () => {
        const box = await boxOf(page.locator('#tip'));
        return [
          Math.abs(box.left + box.width / 2 - 500) <= 1,
          Math.abs(box.top + box.height / 2 - 350) <= 1,
        ];
      })
      .toEqual([true, true]);
    await settle(page);
  });
});

/** Focus the Basic trigger with the keyboard, so the tooltip shows. */
async function focusTrigger(page: Page): Promise<void> {
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#tip')).toBeVisible();
}

test.describe('au-tooltip theming', () => {
  for (const theme of THEMES) {
    test(`AC-4.T21 When the ${theme} theme is active, Then the tooltip has an opaque background`, async ({
      page,
      request,
    }) => {
      await playground(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await focusTrigger(page);

      // Poll: colors transition after a theme switch.
      await expect
        .poll(async () => alphaOf(await styleOf(page, '#tip', 'background-color')))
        .toBe(1);
    });
  }

  test('AC-4.T21 When a consumer sets the background, color and offset custom properties, Then the tooltip uses them', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.evaluate(() => {
      const host = document.getElementById('tip') as HTMLElement;
      host.style.setProperty('--aurora-tooltip-background', 'rgb(1, 2, 3)');
      host.style.setProperty('--aurora-tooltip-color', 'rgb(4, 5, 6)');
      host.style.setProperty('--aurora-tooltip-offset', '20px');
    });
    await focusTrigger(page);

    await expect.poll(() => styleOf(page, '#tip', 'background-color')).toBe('rgb(1, 2, 3)');
    await expect.poll(() => styleOf(page, '#tip', 'color')).toBe('rgb(4, 5, 6)');
    const { gap } = await topGeometry(page);
    expect(Math.abs(gap - 20)).toBeLessThanOrEqual(1);
  });

  test('AC-4.T21 When forced colors are active, Then the tooltip has a CanvasText border and CanvasText text', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await playground(page, request);
    await focusTrigger(page);

    const canvasText = await probeColor(page, 'border', 'CanvasText');
    await expect.poll(() => styleOf(page, '#tip', 'border-top-color')).toBe(canvasText);
    expect(await styleOf(page, '#tip', 'border-top-width')).not.toBe('0px');
    await expect.poll(() => styleOf(page, '#tip', 'color')).toBe(canvasText);
  });

  test('AC-4.T21 When reduced motion is requested, Then every transition duration is 0s and the tooltip still shows on focus', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    expect(allZero(await styleOf(page, '#tip', 'transition-duration'))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await focusTrigger(page);

    const value = await styleOf(page, '#tip', 'transition-duration');
    expect(allZero(value), value).toBe(true);
  });
});

test.describe('au-tooltip accessibility', () => {
  /** Scoped to one Usage section when given; a shown tooltip is a descendant of its section. */
  const seriousOrCritical = async (page: Page, section?: string) => {
    const builder = new AxeBuilder({ page });
    if (section) builder.include(`[data-section="${section}"]`);
    const results = await builder.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    return results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );
  };

  for (const theme of THEMES) {
    test(`AC-4.T22 When axe runs on the focused Basic tooltip in the ${theme} theme, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      // Stabilize colors: they otherwise transition after the theme switch and skew contrast.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await playground(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await focusTrigger(page);

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  test('AC-4.T22 When axe runs on Native Trigger with the tooltip shown, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'native-trigger');
    await page.locator('#native-trigger-before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#native-trigger-tip')).toBeVisible();

    expect(await seriousOrCritical(page, 'native-trigger')).toEqual([]);
  });

  test('AC-4.T22 When axe runs on In Dialog with the tooltip shown, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'in-dialog');
    await page.locator('#in-dialog-open').click();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
    for (
      let press = 0;
      press < 8 &&
      (await activeInfo(page)).chain.join('>') !== 'au-button#in-dialog-trigger>button';
      press += 1
    ) {
      await page.keyboard.press('Tab');
    }
    await expect(page.locator('#in-dialog-tip')).toBeVisible();

    expect(await seriousOrCritical(page, 'in-dialog')).toEqual([]);
  });
});
