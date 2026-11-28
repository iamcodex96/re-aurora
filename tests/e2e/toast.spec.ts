import AxeBuilder from '@axe-core/playwright';
import { expect, test, type ElementHandle, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { recordAnnouncements, type AnnouncementRecord } from '../helpers/live-announcer';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames } from './helpers/storybook';
import { ANNOUNCE_INTERVAL } from '../../src/shared/live-announcer/announce-timing';
import {
  FORCE,
  activeInfo,
  alphaOf,
  allZero,
  centreOf,
  clickAtCentre,
  collectWarnings,
  hitTestsAsItself,
  openStory,
  probeColor,
  recordEvents,
  recorded,
} from './helpers/overlay';
import { ANNOUNCER_MODULE, hostParent } from './helpers/live-announcer';
import {
  announcerHandle,
  announcerText,
  regionHandle,
  regionParent,
  stackBox,
  toastPart,
  toastTexts,
} from './helpers/toast';

const TITLE = 'Feedback/Toast';
const SERVICE_MODULE = '/dist/collection/components/feedback/au-toast/au-toast.service.js';
const OFFSET = 16;

const story = (page: Page, request: Parameters<typeof openStory>[1], name: string, ready: string) =>
  openStory(page, request, TITLE, name, ready);

/** The Usage page, ready once the named `data-section` is mounted. */
const usage = (page: Page, request: Parameters<typeof openStory>[1], section: string) =>
  story(page, request, 'Usage', `[data-section="${section}"]`);

const USAGE_SECTIONS = [
  'basic',
  'action',
  'duration',
  'placement',
  'in-dialog',
  'nested-dialogs',
  'native-dialog',
  'non-modal-dialog',
  'focus',
] as const;

/** Focus the inner native button of an `au-button`, as a keyboard user would arrive on it. */
const focusInner = (page: Page, selector: string) =>
  page.locator(selector).evaluate((host) => {
    (host.shadowRoot?.querySelector('button') as HTMLElement).focus();
  });

const deepFocusChain = async (page: Page): Promise<string[]> => (await activeInfo(page)).chain;

/** Press Tab until the deep focus chain satisfies `reached`. Returns the chain before the last Tab. */
async function tabUntil(
  page: Page,
  reached: (chain: string[]) => boolean,
  limit = 80,
): Promise<string[]> {
  let before = await deepFocusChain(page);
  for (let count = 0; count < limit; count += 1) {
    await page.keyboard.press('Tab');
    const chain = await deepFocusChain(page);
    if (reached(chain)) return before;
    before = chain;
  }
  throw new Error(`Focus never reached the target. Last chain: ${before.join(' > ')}`);
}

const inRegion = (chain: string[]): boolean =>
  chain.some((entry) => entry.startsWith('au-toast-region'));
/** The deep-focused element is a toast's `[part="<part>"]` button. */
const focusIsOnPart = (page: Page, part: string, index: number): Promise<boolean> =>
  page.evaluate(
    ([name, position]) => {
      const region = (document as unknown as Record<symbol, HTMLElement>)[
        Symbol.for('@re-code/aurora/toast-region')
      ];
      const toast = region?.shadowRoot?.querySelectorAll('au-toast')[position as number];
      const active = toast?.shadowRoot?.activeElement;
      return Boolean(active) && active?.getAttribute('part') === name;
    },
    [part, index] as const,
  );

/** The deep-focused element is the toast button that the chain names (region > au-toast > button). */
const focusedPart = (page: Page): Promise<string | null> =>
  page.evaluate(() => {
    const region = (document as unknown as Record<symbol, HTMLElement>)[
      Symbol.for('@re-code/aurora/toast-region')
    ];
    const toast = region?.shadowRoot?.activeElement;
    return toast?.shadowRoot?.activeElement?.getAttribute('part') ?? null;
  });

async function waitForHitTest(handle: ElementHandle<Element>): Promise<void> {
  await expect.poll(() => hitTestsAsItself(handle)).toBe(true);
}

test.describe('Feedback/Toast: story catalogue', () => {
  test('When the Storybook catalogue is read, Then the toast has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
  });

  test('When the usage story is rendered, Then it documents each way to use toasts in its own section', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    await expect(page.locator('[data-section="basic"] article code').first()).toContainText(
      'showToast',
    );
  });

  test('When the Playground trigger is activated, Then a toast with the control values appears', async ({
    page,
    request,
  }) => {
    await story(page, request, 'Playground', '#toast-playground');

    await page.locator('#show').click();

    await expect.poll(() => toastTexts(page)).toEqual(['report.pdf was saved.']);
  });
});

test.describe('Feedback/Toast: showing a toast', () => {
  test('AC-4.Q23 (amended AC-8.AN8) When #save is activated with Enter, Then the toast is in the block-end inline-end corner, the document announcer status is exposed and written, and focus does not move', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');
    await focusInner(page, '#save');
    const chainBefore = await deepFocusChain(page);
    expect(chainBefore).toEqual(['au-button#save', 'button']);

    await page.keyboard.press('Enter');

    await expect.poll(() => toastTexts(page)).toEqual(['report.pdf was saved.']);
    const box = await stackBox(page);
    const viewport = page.viewportSize()!;
    expect(box?.bottom).toBeCloseTo(viewport.height - OFFSET, 0);
    expect(box?.right).toBeCloseTo(viewport.width - OFFSET, 0);

    const status = await announcerHandle(page, 'status');
    const node = await axNode(page, status);
    expect(node.ignored).toBe(false);
    expect(node.role).toBe('status');
    await expect.poll(() => announcerText(page, 'status')).toBe('Saved. report.pdf was saved.');
    expect(await deepFocusChain(page)).toEqual(chainBefore);
  });

  test('AC-4.Q23 When a second toast appears while typing into #name, Then focus and the typed text stay in #name', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');
    await page.locator('#show-later').click();
    await page.locator('#name').click();

    await page.keyboard.type('Ada ', { delay: 100 });
    await expect.poll(() => toastTexts(page)).toEqual(['A toast that appears later.']);
    await page.keyboard.type('Lovelace', { delay: 100 });

    await expect(page.locator('#name')).toBeFocused();
    await expect(page.locator('#name')).toHaveValue('Ada Lovelace');
  });
});

test.describe('Feedback/Toast: focus when a toast leaves', () => {
  test('AC-4.Q29 When the focused toast is dismissed with Enter, Then focus moves to the next toast and then to the element focused before the region was entered', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'focus');
    await focusInner(page, '#show-two');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(2);

    const recordedBefore = await tabUntil(page, (chain) => inRegion(chain));
    expect(await focusedPart(page)).toBe('dismiss');
    await expect.poll(() => focusIsOnPart(page, 'dismiss', 0)).toBe(true);

    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    await expect.poll(() => focusIsOnPart(page, 'dismiss', 0)).toBe(true);
    expect(await toastTexts(page)).toEqual(['Second persistent toast.']);

    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(0);
    await expect.poll(() => deepFocusChain(page)).toEqual(recordedBefore);
  });

  test('AC-4.Q29 When the recorded element is removed before the last dismissal, Then focus is on the body', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'focus');
    await page.locator('#show-two').evaluate((host) => {
      (host.shadowRoot?.querySelector('button') as HTMLElement).focus();
    });
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(2);
    await tabUntil(page, (chain) => inRegion(chain));

    await page.evaluate(() => document.querySelector('#outside')?.remove());
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(0);

    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  });
});

test.describe('Feedback/Toast: queue', () => {
  test('AC-4.Q30 (amended AC-8.AN8) When five toasts are shown, Then three are visible, and a raw click dismissal promotes the fourth and announces it', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'basic');
    await page.locator('#show-five').click();
    await expect
      .poll(() => toastTexts(page))
      .toEqual(['Toast 1 of 5.', 'Toast 2 of 5.', 'Toast 3 of 5.']);

    const dismiss = (await toastPart(page, 0, 'dismiss')) as ElementHandle<Element>;
    await waitForHitTest(dismiss);
    await clickAtCentre(page, dismiss);
    // "Within one frame": one animation frame after the click, with no polling.
    await page.evaluate(
      () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );

    expect(await toastTexts(page)).toEqual(['Toast 2 of 5.', 'Toast 3 of 5.', 'Toast 4 of 5.']);
    await expect.poll(() => announcerText(page, 'status')).toBe('Toast 4 of 5.');
  });

  test('AC-4.Q31 When the pointer rests on a 2000 ms toast, Then it stays; after the pointer leaves it goes; a keyboard-focused toast stays too', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'duration');
    await page.locator('#show-short').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    await page.waitForTimeout(1000);
    const dismiss = (await toastPart(page, 0, 'dismiss')) as ElementHandle<Element>;
    await waitForHitTest(dismiss);
    const { x, y } = await centreOf(dismiss);
    await page.mouse.move(x, y);
    await page.waitForTimeout(3000);
    expect(await toastTexts(page)).toHaveLength(1);

    await page.locator('#outside').hover();
    await expect.poll(async () => (await toastTexts(page)).length, { timeout: 2000 }).toBe(0);

    await focusInner(page, '#show-short');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    await tabUntil(page, (chain) => inRegion(chain));
    await page.waitForTimeout(4000);
    expect(await toastTexts(page)).toHaveLength(1);
  });
});

test.describe('Feedback/Toast: package consumers', () => {
  test('AC-4.Q32 When the service and the region modules are imported and no region is in markup, Then showToast creates a region in body and shows the toast', async ({
    page,
  }) => {
    await openModuleFixture(page, [SERVICE_MODULE, 'au-toast-region'], '<p>Page</p>');

    await page.evaluate(async (path) => {
      const service = await import(path);
      service.showToast({ message: 'Hi' });
    }, SERVICE_MODULE);

    await expect.poll(() => toastTexts(page)).toEqual(['Hi']);
    expect(
      await page.evaluate(() => document.querySelector('au-toast-region')?.parentElement?.tagName),
    ).toBe('BODY');
    expect(
      await page.evaluate(() => ({
        toast: Boolean(customElements.get('au-toast')),
        icon: Boolean(customElements.get('au-icon')),
      })),
    ).toEqual({ toast: true, icon: true });
  });

  test('AC-4.Q32 When only the service is imported, Then showToast causes no page error and one warning, and the toast shows once the region module is imported', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const warnings = collectWarnings(page);
    await openModuleFixture(page, [SERVICE_MODULE], '<p>Page</p>');

    await page.evaluate(async (path) => {
      const service = await import(path);
      service.showToast({ message: 'Late' });
      service.showToast({ message: 'Later' });
    }, SERVICE_MODULE);

    expect(errors).toEqual([]);
    await expect
      .poll(() => warnings.filter((text) => text.includes('au-toast-region')).length)
      .toBe(1);

    await page.evaluate(async () => {
      const path = '/dist/components/au-toast-region.js';
      await import(path);
    });
    await expect.poll(() => toastTexts(page)).toEqual(['Late', 'Later']);
    expect(errors).toEqual([]);
  });

  test('AC-8.AN8 When a polite toast is shown and announce runs in the same task, Then both texts are written to the status element at least the interval apart', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      [SERVICE_MODULE, 'au-toast-region', ANNOUNCER_MODULE],
      '<p>Page</p>',
    );

    await page.evaluate(
      async ({ service, announcer, source }) => {
        const record = (0, eval)(`(${source})`) as typeof recordAnnouncements;
        (window as unknown as { __records: ReturnType<typeof recordAnnouncements> }).__records =
          record(document, { timestamps: true });
        const toasts = await import(service);
        const announcers = await import(announcer);
        toasts.showToast({ message: 'Saved', variant: 'success' });
        announcers.announce('Copied');
      },
      {
        service: SERVICE_MODULE,
        announcer: ANNOUNCER_MODULE,
        source: recordAnnouncements.toString(),
      },
    );

    const records = (): Promise<AnnouncementRecord[]> =>
      page.evaluate(
        () =>
          (window as unknown as { __records: { records: AnnouncementRecord[] } }).__records.records,
      );
    await expect.poll(async () => (await records()).length, { timeout: 8000 }).toBe(2);
    const [first, second] = await records();
    expect([first?.text, second?.text].sort()).toEqual(['Copied', 'Saved']);
    expect(first?.politeness).toBe('polite');
    expect(second?.politeness).toBe('polite');
    expect((second?.at ?? 0) - (first?.at ?? 0)).toBeGreaterThanOrEqual(ANNOUNCE_INTERVAL);
  });

  test('AC-4.Q33 When the Popover API is missing, Then the region has no popover, the toast is in the same corner and one warning names the Popover API', async ({
    page,
    request,
  }) => {
    const warnings = collectWarnings(page);
    await page.addInitScript(FORCE.noPopoverApi);
    await usage(page, request, 'basic');

    await page.locator('#save').click();

    await expect.poll(() => toastTexts(page)).toEqual(['report.pdf was saved.']);
    const region = await regionHandle(page);
    expect(await region.evaluate((element) => (element as Element).hasAttribute('popover'))).toBe(
      false,
    );
    const box = await stackBox(page);
    const viewport = page.viewportSize()!;
    expect(box?.bottom).toBeCloseTo(viewport.height - OFFSET, 0);
    expect(box?.right).toBeCloseTo(viewport.width - OFFSET, 0);
    expect(
      warnings.filter((text) => text.includes('au-toast-region') && text.includes('Popover API'))
        .length,
    ).toBe(1);
  });

  test('AC-4.Q34 When each placement is chosen at 1000x700, Then the stack sits at its edge with the default offset', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await usage(page, request, 'placement');
    await page.locator('#show').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    const expectations: Record<
      string,
      (box: NonNullable<Awaited<ReturnType<typeof stackBox>>>) => void
    > = {
      'top-start': (box) => {
        expect(box.top).toBeCloseTo(OFFSET, 0);
        expect(box.left).toBeCloseTo(OFFSET, 0);
      },
      'top-center': (box) => {
        expect(box.top).toBeCloseTo(OFFSET, 0);
        expect(box.left + box.width / 2).toBeCloseTo(500, 0);
      },
      'top-end': (box) => {
        expect(box.top).toBeCloseTo(OFFSET, 0);
        expect(box.right).toBeCloseTo(1000 - OFFSET, 0);
      },
      'bottom-start': (box) => {
        expect(box.bottom).toBeCloseTo(700 - OFFSET, 0);
        expect(box.left).toBeCloseTo(OFFSET, 0);
      },
      'bottom-center': (box) => {
        expect(box.bottom).toBeCloseTo(700 - OFFSET, 0);
        expect(box.left + box.width / 2).toBeCloseTo(500, 0);
      },
      'bottom-end': (box) => {
        expect(box.bottom).toBeCloseTo(700 - OFFSET, 0);
        expect(box.right).toBeCloseTo(1000 - OFFSET, 0);
      },
    };
    for (const [placement, check] of Object.entries(expectations)) {
      await page.locator(`#place-${placement}`).click();
      await expect.poll(() => stackBox(page).then((box) => Boolean(box))).toBe(true);
      const box = await stackBox(page);
      check(box!);
    }

    await page.evaluate(() =>
      document.querySelector('au-toast-region')?.setAttribute('placement', 'bogus'),
    );
    const bogus = (await stackBox(page))!;
    expect(bogus.bottom).toBeCloseTo(700 - OFFSET, 0);
    expect(bogus.right).toBeCloseTo(1000 - OFFSET, 0);

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl';
      document.querySelector('au-toast-region')?.setAttribute('placement', 'bottom-end');
    });
    const rtl = (await stackBox(page))!;
    expect(rtl.left).toBeCloseTo(OFFSET, 0);

    await page.setViewportSize({ width: 320, height: 700 });
    await expect
      .poll(async () => (await stackBox(page))!.width)
      .toBeLessThanOrEqual(320 - 2 * OFFSET);
  });
});

test.describe('Feedback/Toast: the action button', () => {
  test('AC-4.N5 When the toast with an action is reached with Tab, Then the action and then dismiss show a focus ring, and Space on the action records one action dismissal', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'action');
    await recordEvents(page, ['au-before-dismiss']);
    await focusInner(page, '#show-action');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    await tabUntil(page, (chain) => inRegion(chain));
    expect(await focusedPart(page)).toBe('action');
    const focusColor = await probeColor(page, 'color', 'var(--aurora-color-focus)');
    const ring = () =>
      page.evaluate(() => {
        const region = (document as unknown as Record<symbol, HTMLElement>)[
          Symbol.for('@re-code/aurora/toast-region')
        ];
        const toast = region?.shadowRoot?.activeElement;
        const button = toast?.shadowRoot?.activeElement as HTMLElement;
        const style = getComputedStyle(button);
        return { style: style.outlineStyle, color: style.outlineColor };
      });
    const actionRing = await ring();
    expect(actionRing.style).not.toBe('none');
    expect(actionRing.color).toBe(focusColor);

    await page.keyboard.press('Tab');
    expect(await focusedPart(page)).toBe('dismiss');
    const dismissRing = await ring();
    expect(dismissRing.style).not.toBe('none');
    expect(dismissRing.color).toBe(focusColor);

    await page.keyboard.press('Shift+Tab');
    expect(await focusedPart(page)).toBe('action');
    await page.keyboard.press('Space');

    await expect.poll(async () => (await recorded(page, 'au-before-dismiss')).length).toBe(1);
    const [event] = await recorded(page, 'au-before-dismiss');
    expect(event?.detail).toMatchObject({ reason: 'action' });
    expect(event?.target).toBe('au-toast-region');
  });
});

/**
 * "Toasts work under a modal" (spec R16). These never use `getByRole` or `locator.click()` on the
 * toast: Playwright's role engine sees an inert region, and `locator.click()` retries on it. They
 * read the CDP AX node, hit-test deeply and click with the raw mouse.
 */
const ignoredReasons = async (page: Page, role: 'status' | 'alert' = 'status') => {
  const node = await axNode(page, await announcerHandle(page, role));
  return { ignored: node.ignored, reasons: node.ignoredReasons, role: node.role };
};

const dismissHandle = async (page: Page, index = 0): Promise<ElementHandle<Element>> =>
  (await toastPart(page, index, 'dismiss')) as ElementHandle<Element>;

const isDialogOpen = (page: Page, selector: string): Promise<boolean> =>
  page.evaluate(
    (target) => (document.querySelector(target) as HTMLElement & { open: boolean }).open,
    selector,
  );

test.describe('Feedback/Toast: under a modal dialog', () => {
  test('AC-4.Q24 (amended AC-8.AN8) When a toast is shown inside a modal au-dialog, Then the region and the document announcer host are in the dialog, exposed, announced, hit-testable and dismissible with a raw click', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'in-dialog');
    await recordEvents(page, ['au-before-dismiss']);
    await page.locator('#dialog-open').click();
    await expect.poll(() => isDialogOpen(page, '#dialog')).toBe(true);
    await page.locator('#dialog-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    await expect
      .poll(() => ignoredReasons(page), { message: 'the status announcer must not be ignored' })
      .toEqual({ ignored: false, reasons: [], role: 'status' });
    expect(await regionParent(page)).toBe('au-dialog#dialog');
    expect(await hostParent(page)).toBe('au-dialog#dialog');
    await expect.poll(() => announcerText(page, 'status')).toBe('Saved. From the dialog.');

    const dismiss = await dismissHandle(page);
    await waitForHitTest(dismiss);
    await clickAtCentre(page, dismiss);

    await expect.poll(async () => (await toastTexts(page)).length).toBe(0);
    const [event] = await recorded(page, 'au-before-dismiss');
    expect(event?.detail).toMatchObject({ reason: 'dismiss-button' });
    expect(await isDialogOpen(page, '#dialog')).toBe(true);

    await page.keyboard.press('Escape');
    await expect.poll(() => isDialogOpen(page, '#dialog')).toBe(false);
    await expect.poll(() => regionParent(page)).toBe('body');

    await page.locator('#page-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    await waitForHitTest(await dismissHandle(page));
  });

  test('AC-4.Q24 When Escape is pressed with focus on a toast inside the dialog, Then the dialog closes, focus returns to the trigger, and the region is home and hit-testable within a frame', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'in-dialog');
    await page.locator('#dialog-open').click();
    await expect.poll(() => isDialogOpen(page, '#dialog')).toBe(true);
    await page.locator('#dialog-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    await expect.poll(() => regionParent(page)).toBe('au-dialog#dialog');

    await tabUntil(page, (chain) => inRegion(chain));
    expect(await focusedPart(page)).toBe('dismiss');
    await page.keyboard.press('Escape');

    await expect.poll(() => isDialogOpen(page, '#dialog')).toBe(false);
    expect(await deepFocusChain(page)).toEqual(['au-button#dialog-open', 'button']);
    await page.evaluate(
      () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    expect(await regionParent(page)).toBe('body');
    await waitForHitTest(await dismissHandle(page));
  });

  test('AC-4.Q25 When a toast shown on the page is open and a modal dialog opens, Then the region moves into the dialog, the toast stays usable, focus stays where the dialog put it and nothing is dismissed', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'in-dialog');
    await recordEvents(page, ['au-before-dismiss']);
    await page.locator('#page-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    expect(await regionParent(page)).toBe('body');

    await page.locator('#dialog-open').click();

    await expect
      .poll(() => ignoredReasons(page))
      .toEqual({ ignored: false, reasons: [], role: 'status' });
    expect(await regionParent(page)).toBe('au-dialog#dialog');
    expect(await toastTexts(page)).toEqual(['Shown before the dialog opens.']);
    await waitForHitTest(await dismissHandle(page));
    expect(await deepFocusChain(page)).toEqual(['au-dialog#dialog', 'button']);
    expect(await recorded(page, 'au-before-dismiss')).toEqual([]);
  });

  test('AC-4.Q26 When a toast is shown in a nested dialog, Then the region follows the topmost modal and then each close', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'nested-dialogs');
    await page.locator('#outer-open').click();
    await expect.poll(() => isDialogOpen(page, '#outer')).toBe(true);
    await page.locator('#inner-open').click();
    await expect.poll(() => isDialogOpen(page, '#inner')).toBe(true);
    await page.locator('#inner-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    await expect.poll(() => ignoredReasons(page)).toMatchObject({ ignored: false });
    expect(await regionParent(page)).toBe('au-dialog#inner');
    await waitForHitTest(await dismissHandle(page));

    await page.keyboard.press('Escape');
    await expect.poll(() => isDialogOpen(page, '#inner')).toBe(false);
    await expect.poll(() => regionParent(page)).toBe('au-dialog#outer');
    await waitForHitTest(await dismissHandle(page));

    await page.keyboard.press('Escape');
    await expect.poll(() => isDialogOpen(page, '#outer')).toBe(false);
    await expect.poll(() => regionParent(page)).toBe('body');
    await waitForHitTest(await dismissHandle(page));
  });

  test('AC-4.Q27 When a toast is shown inside a light-DOM native modal dialog, Then the region is in that dialog until it closes; a non-modal au-dialog does not move it', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'native-dialog');
    await page.locator('#native-open').click();
    await expect
      .poll(() =>
        page.evaluate(() => (document.querySelector('#native') as HTMLDialogElement).open),
      )
      .toBe(true);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.locator('#native-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    await expect.poll(() => ignoredReasons(page)).toMatchObject({ ignored: false });
    expect(await regionParent(page)).toBe('dialog#native');
    await waitForHitTest(await dismissHandle(page));

    await page.locator('#native-close').click();
    await expect.poll(() => regionParent(page)).toBe('body');

    await usage(page, request, 'non-modal-dialog');
    await page.locator('#non-modal-open').click();
    await expect.poll(() => isDialogOpen(page, '#non-modal')).toBe(true);
    await page.locator('#non-modal-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);
    expect(await regionParent(page)).toBe('body');
    await waitForHitTest(await dismissHandle(page));
  });

  test('AC-4.Q28 When the dialog that holds the region is removed in the same task as it is hidden, Then the region is back in body with its toasts, and the queue still advances', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'in-dialog');
    await page.locator('#dialog-open').click();
    await expect.poll(() => isDialogOpen(page, '#dialog')).toBe(true);
    for (let count = 0; count < 4; count += 1) await page.locator('#dialog-toast').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(3);
    await expect.poll(() => regionParent(page)).toBe('au-dialog#dialog');

    await page.evaluate(() => {
      const dialog = document.querySelector('#dialog') as HTMLElement & { hide(): Promise<void> };
      void dialog.hide();
      dialog.remove();
    });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );

    expect(await regionParent(page)).toBe('body');
    expect(await page.evaluate(() => document.querySelector('au-toast-region')?.isConnected)).toBe(
      true,
    );
    expect(await toastTexts(page)).toHaveLength(3);
    const dismiss = await dismissHandle(page);
    await waitForHitTest(dismiss);
    await clickAtCentre(page, dismiss);

    await expect.poll(async () => (await toastTexts(page)).length).toBe(3);
  });
});

const THEME_NAMES = ['default', 'dark', 'glass', 'minimal'] as const;

/** A computed style (or several) of one part of every `au-toast` in the region, in DOM order. */
const partStyles = (page: Page, part: string, properties: string[]) =>
  page.evaluate(
    ([name, props]) => {
      const region = (document as unknown as Record<symbol, HTMLElement>)[
        Symbol.for('@re-code/aurora/toast-region')
      ];
      return Array.from(region?.shadowRoot?.querySelectorAll('au-toast') ?? []).map((toast) => {
        const element = toast.shadowRoot?.querySelector(`[part="${name}"]`) as HTMLElement;
        const style = getComputedStyle(element);
        return Object.fromEntries(
          (props as string[]).map((property) => [property, style.getPropertyValue(property)]),
        );
      });
    },
    [part, properties] as const,
  );

const VARIANT_ORDER = ['info', 'success', 'warning', 'danger'] as const;

const openVariants = async (page: Page, request: Parameters<typeof openStory>[1]) => {
  await story(page, request, 'Variants', '#toast-variants');
  await expect.poll(async () => (await toastTexts(page)).length).toBe(4);
};

const seriousOrCritical = async (page: Page) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.filter((violation) =>
    ['critical', 'serious'].includes(violation.impact ?? ''),
  );
};

test.describe('Feedback/Toast: themes, forced colors and motion', () => {
  test('AC-4.N6 When the danger toast has no title, Then its title is not displayed and the others are', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);

    const titles = await partStyles(page, 'title', ['display']);

    expect(titles.map((style) => style.display === 'none')).toEqual([false, false, false, true]);
  });

  for (const theme of THEME_NAMES) {
    test(`AC-4.N6 When the ${theme} theme is active, Then each toast has an opaque surface, the text color token, and the danger and success accent icons`, async ({
      page,
      request,
    }) => {
      await openVariants(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);

      const text = await probeColor(page, 'color', 'var(--aurora-color-text)');
      await expect
        .poll(async () =>
          (await partStyles(page, 'toast', ['background-color', 'color'])).map((style) => ({
            alpha: alphaOf(style['background-color'] ?? ''),
            color: style.color,
          })),
        )
        .toEqual(VARIANT_ORDER.map(() => ({ alpha: 1, color: text })));

      const danger = await probeColor(page, 'color', 'var(--aurora-color-danger)');
      const success = await probeColor(page, 'color', 'var(--aurora-color-success)');
      await expect
        .poll(async () => (await partStyles(page, 'icon', ['color'])).map((style) => style.color))
        .toMatchObject([expect.any(String), success, expect.any(String), danger]);
    });
  }

  test('AC-4.N7 When a consumer sets the border color on the region, Then each toast uses it', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    await page.addStyleTag({
      content: 'au-toast-region { --aurora-toast-border-color: rgb(4, 5, 6); }',
    });

    await expect
      .poll(async () =>
        (await partStyles(page, 'toast', ['border-top-color'])).map(
          (style) => style['border-top-color'],
        ),
      )
      .toEqual(VARIANT_ORDER.map(() => 'rgb(4, 5, 6)'));
  });

  test('AC-4.N7 When forced colors are active, Then each toast has a CanvasText border and text, and the four icons differ', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openVariants(page, request);

    const canvasText = await probeColor(page, 'border', 'CanvasText');
    await expect
      .poll(async () =>
        (await partStyles(page, 'toast', ['border-top-color', 'color'])).map((style) => [
          style['border-top-color'],
          style.color,
        ]),
      )
      .toEqual(VARIANT_ORDER.map(() => [canvasText, canvasText]));
    const widths = await partStyles(page, 'toast', ['border-top-width']);
    for (const style of widths) expect(style['border-top-width']).not.toBe('0px');
    const icons = await page.evaluate(() => {
      const region = (document as unknown as Record<symbol, HTMLElement>)[
        Symbol.for('@re-code/aurora/toast-region')
      ];
      return Array.from(region?.shadowRoot?.querySelectorAll('au-toast') ?? []).map((toast) =>
        toast.shadowRoot?.querySelector('[part="icon"] au-icon')?.getAttribute('icon'),
      );
    });
    expect(new Set(icons).size).toBe(4);
  });

  test('AC-4.N8 When motion is allowed, Then the toast transitions; when reduced, every transition is 0s and one before-event still fires', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    const durations = async (part: string) =>
      (await partStyles(page, part, ['transition-duration'])).map(
        (style) => style['transition-duration'] ?? '',
      );
    expect((await durations('toast')).every((value) => allZero(value))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const part of ['toast', 'dismiss']) {
      for (const value of await durations(part))
        expect(allZero(value), `${part}: ${value}`).toBe(true);
    }

    await recordEvents(page, ['au-before-dismiss']);
    await clickAtCentre(page, await dismissHandle(page, 0));
    await expect.poll(async () => (await toastTexts(page)).length).toBe(3);
    expect(await recorded(page, 'au-before-dismiss')).toHaveLength(1);
  });

  test('AC-4.N8 When reduced motion is requested, Then the action button has a 0s transition too', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'action');
    await page.locator('#show-action').click();
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    const [action] = await partStyles(page, 'action', ['transition-duration']);

    expect(allZero(action?.['transition-duration'] ?? '')).toBe(true);
  });
});

test.describe('Feedback/Toast: accessibility', () => {
  for (const theme of THEME_NAMES) {
    test(`AC-4.N9 When axe runs on Variants in the ${theme} theme, Then there are no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openVariants(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await page.waitForTimeout(100);

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  for (const [section, trigger] of [
    ['basic', '#save'],
    ['action', '#show-action'],
  ] as const) {
    test(`AC-4.N9 When axe runs on the ${section} section of Usage with a toast shown, Then there are no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await usage(page, request, section);
      await page.locator(trigger).click();
      await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  test('AC-4.N9 When axe runs on the in-dialog section of Usage with the dialog open and a toast shown, Then there are no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'in-dialog');
    await page.locator('#dialog-open').click();
    await expect.poll(() => isDialogOpen(page, '#dialog')).toBe(true);
    await page.locator('#dialog-toast').click();
    await expect.poll(() => regionParent(page)).toBe('au-dialog#dialog');
    await expect.poll(async () => (await toastTexts(page)).length).toBe(1);

    expect(await seriousOrCritical(page)).toEqual([]);
  });
});
