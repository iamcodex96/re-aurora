import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { listStoryNames } from './helpers/storybook';
import { THEMES, applyTheme } from './helpers/navigation';
import {
  activeInfo,
  alphaOf,
  allZero,
  boxOf,
  clicksOn,
  countClicks,
  openStory,
  probeColor,
  recordEvents,
  recorded,
  settle,
} from './helpers/overlay';

const TITLE = 'Overlays/Dialog';
const PLACEMENTS = ['start', 'end', 'top', 'bottom'] as const;
const EVENTS = ['au-open', 'au-close', 'au-before-close'];

type Request = Parameters<typeof openStory>[1];

/** The Usage page, ready once the named `data-section` is mounted. Ids inside a section are prefixed. */
const usage = (page: Page, request: Request, section: string) =>
  openStory(page, request, TITLE, 'Usage', `[data-section="${section}"]`);

/** The native dialog of a drawer, which is the box that is attached to the edge. */
const surface = (page: Page, id: string) => page.locator(`#${id} [part="dialog"]`);

const isOpen = (page: Page, id: string): Promise<boolean> =>
  page.evaluate(
    (target) => (document.getElementById(target) as HTMLElement & { open: boolean }).open,
    id,
  );

/** The medium inline size token in pixels, read through a probe so that no value is hard-coded. */
const mediumInlineSize = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.cssText =
      'position: absolute; visibility: hidden; inline-size: var(--aurora-dialog-inline-size-medium, 32rem);';
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  });

async function openDrawer(page: Page, placement: string, section = 'drawer'): Promise<void> {
  await page.locator(`#${section}-trigger-${placement}`).click();
  await expect(page.locator(`#${section}-dialog-${placement}`)).toHaveAttribute('open', '');
  await entered(page, `${section}-dialog-${placement}`);
}

/**
 * Wait until the entry slide of a drawer has ended, so that its box is measured at its resting
 * place: the box has no running animation and has not moved for three frames.
 */
async function entered(page: Page, id: string): Promise<void> {
  await page.evaluate(
    (target) =>
      new Promise<void>((resolve, reject) => {
        const inner = document.getElementById(target)?.shadowRoot?.querySelector('[part="dialog"]');
        if (!inner) {
          reject(new Error(`no dialog in #${target}`));
          return;
        }
        let last = '';
        let steady = 0;
        let frames = 0;
        const step = (): void => {
          const rect = inner.getBoundingClientRect();
          const key = `${rect.left},${rect.top},${rect.right},${rect.bottom}`;
          steady = key === last && inner.getAnimations().length === 0 ? steady + 1 : 0;
          last = key;
          frames += 1;
          if (steady >= 3) resolve();
          else if (frames > 240) reject(new Error(`#${target} did not settle`));
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    id,
  );
}

test.describe('au-dialog drawer catalogue', () => {
  test('AC-7.DR12 When the Storybook catalogue is read, Then the dialog still has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
  });

  test('AC-7.DR12 When the variants story is rendered, Then it adds the four placements, each with its own dialog', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Variants', '[data-variant] >> nth=0');

    const variants = await page
      .locator('[data-variant]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-variant')));
    for (const placement of PLACEMENTS) {
      expect(variants).toContain(`placement-${placement}`);
      await expect(page.locator(`#variant-placement-${placement}-dialog`)).toHaveAttribute(
        'placement',
        placement,
      );
    }
    await expect(page.locator('au-dialog[placement="center"]')).not.toHaveCount(0);
  });

  test('AC-7.DR12 When the usage story is rendered, Then it adds the drawer, drawer-non-modal and drawer-navigation sections', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer-navigation');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections.slice(-3)).toEqual(['drawer', 'drawer-non-modal', 'drawer-navigation']);
    for (const placement of PLACEMENTS) {
      await expect(page.locator(`#drawer-dialog-${placement}`)).toHaveAttribute(
        'placement',
        placement,
      );
    }
  });
});

test.describe('au-dialog drawer geometry', () => {
  // Boxes are measured at rest: the entry slide is covered by AC-7.DR10.
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

  test('AC-7.DR4 When the start drawer opens at 1280x800, Then it is attached to the left edge, 800px tall and as wide as the medium token', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer');
    await openDrawer(page, 'start');

    const box = await boxOf(surface(page, 'drawer-dialog-start'));
    expect(box.left).toBe(0);
    expect(box.top).toBe(0);
    expect(box.height).toBe(800);
    expect(box.width).toBe(await mediumInlineSize(page));
  });

  test('AC-7.DR4 When the start drawer opens under dir="rtl", Then its right edge is the viewport width, and the end drawer mirrors both', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer');
    await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));

    await openDrawer(page, 'start');
    const start = await boxOf(surface(page, 'drawer-dialog-start'));
    expect(start.right).toBe(1280);
    expect(start.top).toBe(0);
    expect(start.height).toBe(800);
    await page.keyboard.press('Escape');
    await expect(page.locator('#drawer-dialog-start')).not.toHaveAttribute('open', /.*/);

    await openDrawer(page, 'end');
    const end = await boxOf(surface(page, 'drawer-dialog-end'));
    expect(end.left).toBe(0);
    expect(end.height).toBe(800);
  });

  test('AC-7.DR4 When the end drawer opens at 1280x800, Then it is attached to the right edge, 800px tall and as wide as the medium token', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer');
    await openDrawer(page, 'end');

    const box = await boxOf(surface(page, 'drawer-dialog-end'));
    expect(box.right).toBe(1280);
    expect(box.top).toBe(0);
    expect(box.height).toBe(800);
    expect(box.width).toBe(await mediumInlineSize(page));
  });

  test('AC-7.DR4 When the top drawer opens, Then it is 1280px wide at the top edge, and the bottom drawer ends at 800', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer');

    await openDrawer(page, 'top');
    const top = await boxOf(surface(page, 'drawer-dialog-top'));
    expect(top.width).toBe(1280);
    expect(top.left).toBe(0);
    expect(top.top).toBe(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('#drawer-dialog-top')).not.toHaveAttribute('open', /.*/);

    await openDrawer(page, 'bottom');
    const bottom = await boxOf(surface(page, 'drawer-dialog-bottom'));
    expect(bottom.width).toBe(1280);
    expect(bottom.left).toBe(0);
    expect(bottom.bottom).toBe(800);
  });

  test('AC-7.DR4 When the top drawer is given a size, Then size is ignored and its block size comes from the drawer block-size property', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer');
    await page.evaluate(() => {
      document.getElementById('drawer-dialog-top')?.setAttribute('size', 'small');
    });
    await openDrawer(page, 'top');

    const box = await boxOf(surface(page, 'drawer-dialog-top'));
    expect(box.width).toBe(1280);
    expect(box.height).toBe(400);
  });
});

test.describe('au-dialog drawer behavior', () => {
  test('AC-7.DR5 When the start drawer opens at 375x667, Then it leaves the gutter free, a click in the strip closes it with reason backdrop and a click on its padding does not', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await usage(page, request, 'drawer');
    await recordEvents(page, EVENTS);
    await openDrawer(page, 'start');

    const box = await boxOf(surface(page, 'drawer-dialog-start'));
    expect(box.width).toBeLessThanOrEqual(375 - 48);
    expect(box.width).toBeGreaterThan(300);

    await page.mouse.click(10, 333);
    await settle(page);
    expect(await isOpen(page, 'drawer-dialog-start')).toBe(true);
    expect(await recorded(page, 'au-close')).toHaveLength(0);

    await page.mouse.click(375 - 20, 333);
    await expect.poll(() => isOpen(page, 'drawer-dialog-start')).toBe(false);
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({
      reason: 'backdrop',
      returnValue: '',
    });
  });

  test('AC-7.DR6 When the start drawer is opened by its trigger, Then focus is on the close button, Tab never reaches the page, Escape closes it with reason escape and focus returns to the trigger', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'drawer');
    await recordEvents(page, EVENTS);
    await page.locator('#drawer-trigger-start').click();
    await expect(page.getByRole('dialog', { name: 'Start drawer' })).toBeVisible();

    const initial = await activeInfo(page);
    expect(initial.part).toBe('close-button');
    expect(initial.hostId).toBe('drawer-dialog-start');

    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press('Tab');
      const { chain } = await activeInfo(page);
      for (const outside of [
        'au-button#drawer-trigger-start',
        'au-button#drawer-trigger-end',
        'au-button#drawer-trigger-top',
      ]) {
        expect(chain, `Tab press ${press + 1} must not reach ${outside}`).not.toContain(outside);
      }
    }

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Start drawer' })).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({
      reason: 'escape',
      returnValue: '',
    });
    expect((await activeInfo(page)).chain).toEqual(['au-button#drawer-trigger-start', 'button']);
  });

  test('AC-7.DR7 When the non-modal end drawer opens, Then it is attached to the inline-end edge at full height, the page stays interactive and Escape with focus inside closes it', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await usage(page, request, 'drawer-non-modal');
    await page.locator('#drawer-non-modal-trigger').click();
    await expect(page.locator('#drawer-non-modal-dialog')).toHaveAttribute('open', '');
    await entered(page, 'drawer-non-modal-dialog');

    const box = await boxOf(surface(page, 'drawer-non-modal-dialog'));
    expect(box.right).toBe(1280);
    expect(box.top).toBe(0);
    expect(box.height).toBe(800);
    await expect(surface(page, 'drawer-non-modal-dialog')).toHaveCSS('position', 'fixed');

    await page.evaluate(() =>
      document.querySelector<HTMLElement>('#drawer-non-modal-before')?.focus(),
    );
    expect((await activeInfo(page)).chain).toEqual(['button#drawer-non-modal-before']);

    await page.locator('#drawer-non-modal-after').scrollIntoViewIfNeeded();
    await countClicks(page, '#drawer-non-modal-after');
    await page.locator('#drawer-non-modal-after').click();
    expect(await clicksOn(page, '#drawer-non-modal-after')).toBe(1);
    expect(await isOpen(page, 'drawer-non-modal-dialog')).toBe(true);

    await page.evaluate(() => {
      (
        document
          .querySelector('#drawer-non-modal-dialog')
          ?.shadowRoot?.querySelector('[part="close-button"]') as HTMLElement
      ).focus();
    });
    await page.keyboard.press('Escape');
    await expect.poll(() => isOpen(page, 'drawer-non-modal-dialog')).toBe(false);
  });

  test('AC-7.DR8 When the modal start drawer is open, Then wheeling over the backdrop and past the end of its body does not scroll the page', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await usage(page, request, 'drawer');
    const pageScroll = () => page.evaluate(() => document.scrollingElement?.scrollTop ?? 0);
    await openDrawer(page, 'start');
    const before = await pageScroll();
    expect(before).toBeGreaterThan(0);

    // Without the lock the same wheel does scroll the page, so the check below cannot pass for free.
    await page.evaluate(() => document.documentElement.style.setProperty('overflow', 'visible'));
    await page.mouse.move(1000, 400);
    await page.mouse.wheel(0, 300);
    await expect.poll(pageScroll).not.toBe(before);
    await page.evaluate(() => {
      document.documentElement.style.removeProperty('overflow');
      window.scrollTo(0, 0);
    });
    await page.evaluate((top) => window.scrollTo(0, top), before);
    expect(await pageScroll()).toBe(before);

    await page.mouse.wheel(0, 600);
    await settle(page);
    expect(await pageScroll()).toBe(before);

    const body = page.locator('#drawer-dialog-start [part="body"]');
    expect(
      await body.evaluate((element) => element.scrollHeight - element.clientHeight),
    ).toBeGreaterThan(0);
    expect(
      await body.evaluate((element) => getComputedStyle(element).overscrollBehaviorBlock),
    ).toBe('contain');
    await page.mouse.move(200, 400);
    for (let step = 0; step < 6; step += 1) {
      await page.mouse.wheel(0, 4000);
      await settle(page);
    }
    expect(await body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await pageScroll()).toBe(before);
  });

  test('AC-7.DR9 When the drawer navigation opens, Then its current link is revealed inside the body, a link click closes it with reason api, and axe finds no duplicate id or landmark-unique violation', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await usage(page, request, 'drawer-navigation');
    await recordEvents(page, EVENTS);

    await expect(page.getByRole('navigation', { name: 'Sidebar' })).toHaveCount(1);
    await page.locator('#drawer-navigation-open').scrollIntoViewIfNeeded();
    const pageBefore = await page.evaluate(() => document.scrollingElement?.scrollTop ?? 0);
    await page.locator('#drawer-navigation-open').click();
    await expect(page.locator('#drawer-navigation-dialog')).toHaveAttribute('open', '');
    await expect(page.getByRole('navigation', { name: 'Drawer navigation' })).toBeVisible();
    await entered(page, 'drawer-navigation-dialog');

    const group = page.locator('#drawer-navigation-drawer-chapters-group');
    expect(
      await group.evaluate((element) => (element as HTMLElement & { open: boolean }).open),
    ).toBe(true);
    const body = await boxOf(page.locator('#drawer-navigation-dialog [part="body"]'));
    const current = await boxOf(page.locator('#drawer-navigation-drawer-current-link a'));
    expect(current.top).toBeGreaterThanOrEqual(body.top);
    expect(current.bottom).toBeLessThanOrEqual(body.bottom);
    expect(await page.evaluate(() => document.scrollingElement?.scrollTop ?? 0)).toBe(pageBefore);

    // `duplicate-id` is deprecated in axe-core 4 and off by default, so it is enabled here. Each rule
    // must also have run (passed), or the absence of a violation would prove nothing.
    const results = await new AxeBuilder({ page })
      .options({
        rules: { 'duplicate-id': { enabled: true }, 'duplicate-id-aria': { enabled: true } },
      })
      .analyze();
    const violated = results.violations.map((violation) => violation.id);
    const passed = results.passes.map((pass) => pass.id);
    for (const rule of ['duplicate-id', 'duplicate-id-aria', 'landmark-unique']) {
      expect(violated, rule).not.toContain(rule);
      expect(passed, `${rule} must have run`).toContain(rule);
    }

    await page.locator('#drawer-navigation-drawer-current-link a').click();
    await expect.poll(() => isOpen(page, 'drawer-navigation-dialog')).toBe(false);
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({
      reason: 'api',
      returnValue: '',
    });
  });
});

test.describe('au-dialog drawer theming and motion', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  const transitionOf = (page: Page) =>
    page.evaluate(() => {
      const inner = document
        .querySelector('#drawer-dialog-start')
        ?.shadowRoot?.querySelector('[part="dialog"]') as HTMLElement;
      const style = getComputedStyle(inner);
      return { property: style.transitionProperty, duration: style.transitionDuration };
    });

  test('AC-7.DR10 When motion is allowed, Then the start drawer transitions translate over a nonzero duration and au-open fires', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await usage(page, request, 'drawer');
    await recordEvents(page, EVENTS);
    await openDrawer(page, 'start');

    const { property, duration } = await transitionOf(page);
    expect(property.split(',').map((name) => name.trim())).toContain('translate');
    expect(allZero(duration)).toBe(false);
    expect(await recorded(page, 'au-open')).toHaveLength(1);
  });

  test('AC-7.DR10 When reduced motion is requested, Then every duration of the start drawer is 0s and au-open fires', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'drawer');
    await recordEvents(page, EVENTS);
    await openDrawer(page, 'start');

    const { duration } = await transitionOf(page);
    expect(allZero(duration)).toBe(true);
    expect(await recorded(page, 'au-open')).toHaveLength(1);
  });

  test('AC-7.DR11 When forced colors are active, Then the start drawer has a CanvasText border of at least 1px on its inline-end side', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await usage(page, request, 'drawer');
    await openDrawer(page, 'start');

    const canvasText = await probeColor(page, 'border', 'CanvasText');
    const border = await page.evaluate(() => {
      const inner = document
        .querySelector('#drawer-dialog-start')
        ?.shadowRoot?.querySelector('[part="dialog"]') as HTMLElement;
      const style = getComputedStyle(inner);
      return {
        color: style.borderRightColor,
        width: parseFloat(style.borderRightWidth),
        style: style.borderRightStyle,
      };
    });
    expect(border.color).toBe(canvasText);
    expect(border.width).toBeGreaterThanOrEqual(1);
    expect(border.style).not.toBe('none');
  });

  for (const { name, theme, scheme } of THEMES) {
    test(`AC-7.DR11 When the ${name} theme is active, Then the start drawer is opaque and axe reports no serious or critical violation`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await usage(page, request, 'drawer');
      await applyTheme(page, theme, scheme);
      await openDrawer(page, 'start');

      const background = await surface(page, 'drawer-dialog-start').evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      );
      expect(alphaOf(background)).toBe(1);

      const results = await new AxeBuilder({ page })
        .include('[data-section="drawer"]')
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
