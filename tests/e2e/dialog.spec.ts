import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Overlays/Dialog';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;
/** The `data-section` of every numbered section of the Usage page, in page order. */
const USAGE_SECTIONS = [
  'modal',
  'sizes',
  'non-modal',
  'light-dismiss',
  'autofocus',
  'label',
  'without-close-button',
  'long-content',
  'nested',
  'drawer',
  'drawer-non-modal',
  'drawer-navigation',
] as const;

interface RecordedEvent {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: unknown;
  /** Tag and id of the event target as seen at the document, for example `au-dialog#dialog`. */
  target: string;
}

interface ActiveInfo {
  /** The focus path through shadow roots, outermost first, for example `au-button#trigger > button`. */
  chain: string[];
  deepTag: string | undefined;
  part: string | null | undefined;
  hostTag: string | null;
  hostId: string | null;
}

declare global {
  interface Window {
    __dialogEvents?: RecordedEvent[];
    __clicks?: Record<string, number>;
    __focusAtInnerClose?: string[];
  }
}

type DialogElement = HTMLElement & {
  open: boolean;
  nonModal: boolean;
  show(): Promise<void>;
  hide(returnValue?: string): Promise<void>;
};

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector: string,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
}

/** The Playground: one modal dialog with `#before`, `#trigger`, `#dialog` and `#after` around it. */
const playground = (page: Page, request: APIRequestContext) =>
  openStory(page, request, 'Playground', '#dialog-playground');

/**
 * The Usage page, ready once the named `data-section` is mounted. Every id inside a section is
 * prefixed with the section, for example `#light-dismiss-trigger`, because all sections share one
 * document.
 */
const usage = (page: Page, request: APIRequestContext, section: string) =>
  openStory(page, request, 'Usage', `[data-section="${section}"]`);

/** Record the public events at the document, with the properties the contract documents. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__dialogEvents = [];
    for (const type of ['au-open', 'au-close', 'au-before-close']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        window.__dialogEvents?.push({
          type: event.type,
          bubbles: event.bubbles,
          composed: event.composed,
          cancelable: event.cancelable,
          detail: (event as CustomEvent).detail,
          target: `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}`,
        });
      });
    }
  });
}

const recorded = (page: Page, type?: string): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__dialogEvents ?? []).filter((event) => !wanted || event.type === wanted),
    type,
  );

/** Read focus through shadow roots (`document.activeElement`, then `.shadowRoot.activeElement`). */
const activeInfo = (page: Page): Promise<ActiveInfo> =>
  page.evaluate(() => {
    const chain: string[] = [];
    let element: Element | null = document.activeElement;
    let last: Element | null = element;
    while (element) {
      chain.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`);
      last = element;
      element = element.shadowRoot?.activeElement ?? null;
    }
    const root = last?.getRootNode();
    const host = root instanceof ShadowRoot ? root.host : null;
    return {
      chain,
      deepTag: last?.tagName.toLowerCase(),
      part: last?.getAttribute('part'),
      hostTag: host?.tagName.toLowerCase() ?? null,
      hostId: host?.id ?? null,
    };
  });

/** Count `click` events that reach an element, for "did not receive a click" checks. */
async function countClicks(page: Page, selector: string): Promise<void> {
  await page.evaluate((target) => {
    window.__clicks = { ...(window.__clicks ?? {}), [target]: 0 };
    document.querySelector(target)?.addEventListener('click', () => {
      const clicks = window.__clicks as Record<string, number>;
      clicks[target] = (clicks[target] ?? 0) + 1;
    });
  }, selector);
}

const clicksOn = (page: Page, selector: string): Promise<number> =>
  page.evaluate((target) => window.__clicks?.[target] ?? 0, selector);

/** One macrotask plus two frames, so that queued native events (such as `close`) have arrived. */
const settle = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())), 0),
      ),
  );

const isOpen = (page: Page, id = 'dialog'): Promise<boolean> =>
  page.evaluate((target) => (document.getElementById(target) as DialogElement).open, id);

test.describe('au-dialog behavior', () => {
  test('When the Storybook catalogue is read, Then the dialog has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
  });

  test('When the usage story is rendered, Then it documents each way to use a dialog in its own section', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'modal');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    await expect(page.locator('[data-section="modal"] article code').first()).toContainText(
      'show()',
    );
  });

  test('When the variants story is rendered, Then the modal and non-modal presentations and each size open their own dialog', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants', '[data-variant] >> nth=0');

    const variants = await page
      .locator('[data-variant]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-variant')));
    expect(variants).toEqual([
      'modal',
      'non-modal',
      'small',
      'medium',
      'large',
      'placement-start',
      'placement-end',
      'placement-top',
      'placement-bottom',
    ]);
    await expect(page.locator('au-dialog')).toHaveCount(9);
    await expect(page.locator('au-dialog[non-modal]')).toHaveCount(1);

    await page.locator('#variant-non-modal-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Non-modal dialog' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Non-modal dialog' })).toBeHidden();

    await page.locator('#variant-modal-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Modal dialog' })).toBeVisible();
    expect(
      await page.evaluate(() =>
        document.querySelector('#variant-modal-dialog')?.hasAttribute('non-modal'),
      ),
    ).toBe(false);
  });

  test('When the Playground trigger is activated, Then the dialog opens with the control values', async ({
    page,
    request,
  }) => {
    await playground(page, request);

    await page.locator('#trigger').click();

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    await expect(page.locator('#dialog')).toContainText('This cannot be undone.');
  });

  test('AC-4.D18 When #trigger is clicked in the Modal story, Then the named dialog is visible, one au-open fires and the close button is focused', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);

    await page.locator('#trigger').click();

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    expect(await recorded(page, 'au-open')).toHaveLength(1);
    const active = await activeInfo(page);
    expect(active.part).toBe('close-button');
    expect(active.hostTag).toBe('au-dialog');
  });

  test('AC-4.D19 When the Autofocus dialog opens, Then the slotted native input is focused, and an au-input autofocus focuses its inner input', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'autofocus');

    await page.locator('#autofocus-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    expect((await activeInfo(page)).chain).toEqual(['input#autofocus-name']);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();

    await page.locator('#autofocus-trigger-aurora').click();
    await expect(page.getByRole('dialog', { name: 'Aurora Autofocus' })).toBeVisible();
    // D6 step 1 with a delegating host (Q6, DD-5): the au-input's inner input, not the close button.
    const active = await activeInfo(page);
    expect(active.chain[0]).toBe('au-input');
    expect(active.chain).toHaveLength(2);
    expect(active.deepTag).toBe('input');
    expect(active.hostTag).toBe('au-input');
    expect(active.part).not.toBe('close-button');
  });

  test('AC-4.D19 When the Without Close Button dialog opens, Then the inner dialog element itself is focused', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'without-close-button');

    await page.locator('#without-close-button-trigger').click();

    await expect(page.getByRole('dialog', { name: 'Confirm deletion' })).toBeVisible();
    const active = await activeInfo(page);
    expect(active.deepTag).toBe('dialog');
    expect(active.part).toBe('dialog');
    expect(active.hostTag).toBe('au-dialog');
  });

  test('AC-4.D20 When the Modal dialog is open, Then the background is inert, Tab never reaches it and a corner click does not reach it', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    await page.evaluate(() => document.querySelector<HTMLElement>('#before')?.focus());
    expect((await activeInfo(page)).chain).not.toContain('button#before');

    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press('Tab');
      const { chain } = await activeInfo(page);
      for (const outside of ['button#before', 'button#after', 'au-button#trigger']) {
        expect(chain, `Tab press ${press + 1} must not reach ${outside}`).not.toContain(outside);
      }
    }

    await countClicks(page, '#before');
    await page.mouse.click(1, 1);
    expect(await clicksOn(page, '#before')).toBe(0);
  });

  test('AC-4.D21 When Escape closes the Modal dialog, Then before-close and one after-close are recorded and focus returns to #trigger', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await expect(page.locator('#dialog')).not.toHaveAttribute('open', /.*/);
    await expect
      .poll(async () => (await recorded(page)).map((event) => event.type))
      .toEqual(['au-open', 'au-before-close', 'au-close']);
    const [, before, close] = await recorded(page);
    expect(before).toMatchObject({
      detail: { reason: 'escape' },
      cancelable: true,
      bubbles: true,
      composed: true,
      target: 'au-dialog#dialog',
    });
    expect(close).toMatchObject({
      detail: { reason: 'escape', returnValue: '' },
      cancelable: false,
      target: 'au-dialog#dialog',
    });
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
  });

  test('AC-4.D22 When au-before-close is canceled once, Then the dialog stays open, and a second Escape without a click is not cancelable and closes it', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);
    await page.evaluate(() => {
      let canceled = false;
      document.addEventListener('au-before-close', (event) => {
        if (canceled) return;
        canceled = true;
        event.preventDefault();
      });
    });
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    // Nothing may touch the page between the two presses: Playwright's own page calls (evaluate,
    // isVisible, expect) run with a user gesture, which would make the second Escape cancelable.
    // That the first press left the dialog open is read from the event order afterwards.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await expect(page.locator('#dialog')).not.toHaveAttribute('open', /.*/);
    await expect
      .poll(async () => (await recorded(page)).map((event) => event.type))
      .toEqual(['au-open', 'au-before-close', 'au-before-close', 'au-close']);
    const events = await recorded(page);
    expect(events.map((event) => event.cancelable)).toEqual([false, true, false, false]);
    expect(events[3]?.detail).toEqual({ reason: 'escape', returnValue: '' });
  });

  test('AC-4.D23 When the Modal dialog is used from the keyboard, Then the close button closes it, focus returns to #trigger and Delete reports its value', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    for (
      let press = 0;
      press < 12 && (await activeInfo(page)).part !== 'close-button';
      press += 1
    ) {
      await page.keyboard.press('Tab');
    }
    expect((await activeInfo(page)).part).toBe('close-button');
    await page.keyboard.press('Enter');

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toEqual({
      reason: 'close-button',
      returnValue: '',
    });
    expect((await activeInfo(page)).chain).toEqual(['au-button#trigger', 'button']);

    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(2);
    expect((await recorded(page, 'au-close'))[1]?.detail).toEqual({
      reason: 'api',
      returnValue: 'delete',
    });
  });

  test('AC-4.D24 When #trigger is removed while the Modal dialog is open, Then closing with Escape leaves focus on the body', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    await page.evaluate(() => document.querySelector('#trigger')?.remove());
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await settle(page);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });

  test('AC-4.D25 When an au-close handler focuses #after, Then #after keeps focus after Escape', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.evaluate(() => {
      document.addEventListener('au-close', () =>
        document.querySelector<HTMLElement>('#after')?.focus(),
      );
    });
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await settle(page);
    expect((await activeInfo(page)).chain).toEqual(['button#after']);
  });

  test('AC-4.D26 When the Non Modal dialog is open, Then the page stays interactive and Escape closes it only from inside', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'non-modal');
    await recordEvents(page);
    await page.locator('#non-modal-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Notes' })).toBeVisible();

    await page.evaluate(() => document.querySelector<HTMLElement>('#non-modal-before')?.focus());
    expect((await activeInfo(page)).chain).toEqual(['button#non-modal-before']);
    await countClicks(page, '#non-modal-after');
    await page.locator('#non-modal-after').click();
    expect(await clicksOn(page, '#non-modal-after')).toBe(1);

    await page.locator('#non-modal-dialog').getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Notes' })).toBeHidden();
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toMatchObject({ reason: 'escape' });

    await page.locator('#non-modal-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Notes' })).toBeVisible();
    await page.evaluate(() => document.querySelector<HTMLElement>('#non-modal-before')?.focus());
    await page.keyboard.press('Escape');
    await settle(page);
    await expect(page.getByRole('dialog', { name: 'Notes' })).toBeVisible();
    expect(await recorded(page, 'au-close')).toHaveLength(1);
  });

  test('AC-4.D27 When the backdrop of the Light Dismiss dialog is clicked, Then it closes with reason backdrop, but a click on its padding does not', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'light-dismiss');
    await recordEvents(page);
    await page.locator('#light-dismiss-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    await page.mouse.click(2, 2);

    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeHidden();
    const befores = await recorded(page, 'au-before-close');
    expect(befores).toHaveLength(1);
    expect(befores[0]?.detail).toEqual({ reason: 'backdrop' });
    await expect.poll(async () => (await recorded(page, 'au-close')).length).toBe(1);
    expect((await recorded(page, 'au-close'))[0]?.detail).toMatchObject({ reason: 'backdrop' });

    await page.locator('#light-dismiss-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    const box = await page.locator('#light-dismiss-dialog [part="dialog"]').boundingBox();
    expect(box).not.toBeNull();
    // Inside the border box, in the padding, away from any content.
    await page.mouse.click((box?.x ?? 0) + 3, (box?.y ?? 0) + 3);
    await settle(page);
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    expect(await recorded(page, 'au-before-close')).toHaveLength(1);
  });

  test('AC-4.D27 When the corner of the Modal story is clicked, Then the dialog stays open and nothing is recorded', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();

    await page.mouse.click(2, 2);
    await settle(page);

    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    expect(await recorded(page, 'au-before-close')).toHaveLength(0);
  });

  test('AC-4.D28 When dialogs are nested, Then Escape closes only the topmost, and the outer close is still cancelable', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'nested');
    await recordEvents(page);
    // Record where focus is the moment the inner dialog reports its close (after the native restore).
    await page.evaluate(() => {
      document.addEventListener('au-close', (event) => {
        if ((event.target as HTMLElement).id !== 'nested-inner') return;
        const chain: string[] = [];
        let element: Element | null = document.activeElement;
        while (element) {
          chain.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`);
          element = element.shadowRoot?.activeElement ?? null;
        }
        window.__focusAtInnerClose = chain;
      });
    });
    await page.locator('#nested-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Outer' })).toBeVisible();
    await page.locator('#nested-inner-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Inner' })).toBeVisible();
    const active = await activeInfo(page);
    expect(active.part).toBe('close-button');
    expect(active.hostId).toBe('nested-inner');

    // Nothing may touch the page between the two presses: Playwright's own page calls grant user
    // activation, which would make the outer cancel cancelable whatever the inner close did (see
    // AC-4.D22). Focus at the inner close is read from the page-side listener above.
    await page.keyboard.press('Escape');
    // A Node-side pause touches nothing in the page, so it keeps the activation state intact. It lets
    // the queued native `close` event of the inner dialog arrive before the second press.
    await page.waitForTimeout(100);
    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog', { name: 'Outer' })).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Inner' })).toBeHidden();
    const befores = await recorded(page, 'au-before-close');
    expect(befores.map((event) => event.target)).toEqual([
      'au-dialog#nested-inner',
      'au-dialog#nested-outer',
    ]);
    expect(befores.map((event) => event.cancelable)).toEqual([true, true]);
    const closes = await recorded(page, 'au-close');
    expect(closes.map((event) => event.target)).toEqual([
      'au-dialog#nested-inner',
      'au-dialog#nested-outer',
    ]);
    expect(await page.evaluate(() => window.__focusAtInnerClose)).toEqual([
      'au-button#nested-inner-trigger',
      'button',
    ]);
    expect((await activeInfo(page)).chain).toEqual(['au-button#nested-trigger', 'button']);
  });

  test('AC-4.D29 When the open Modal dialog is moved in the DOM, Then it stays open and modal and fires nothing', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    await recordEvents(page);

    await page.evaluate(() => document.body.appendChild(document.querySelector('#dialog') as Node));
    await settle(page);

    await expect(page.locator('#dialog')).toHaveAttribute('open', '');
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    await page.evaluate(() => document.querySelector<HTMLElement>('#before')?.focus());
    expect((await activeInfo(page)).chain).not.toContain('button#before');
    expect(await recorded(page)).toEqual([]);
  });

  test('AC-4.D30 When a created au-dialog is shown before it is appended, Then it opens modally with exactly one au-open', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-dialog', '<button id="before">Before</button>');
    await recordEvents(page);

    await page.evaluate(() => {
      const dialog = document.createElement('au-dialog') as DialogElement;
      dialog.id = 'created';
      dialog.setAttribute('label', 'Created');
      dialog.textContent = 'Hello';
      void dialog.show();
      document.body.appendChild(dialog);
    });

    await expect(page.getByRole('dialog', { name: 'Created' })).toBeVisible();
    await expect(page.locator('#created')).toHaveAttribute('open', '');
    await page.evaluate(() => document.querySelector<HTMLElement>('#before')?.focus());
    expect((await activeInfo(page)).chain).not.toContain('button#before');
    await settle(page);
    expect(await recorded(page, 'au-open')).toHaveLength(1);
  });

  test('AC-4.D31 When only the au-dialog module is imported, Then an open dialog is visible and modal and au-icon renders', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-dialog',
      '<button id="before">Before</button><au-dialog open label="Welcome">Hello</au-dialog>',
    );

    await expect(page.getByRole('dialog', { name: 'Welcome' })).toBeVisible();
    await page.evaluate(() => document.querySelector<HTMLElement>('#before')?.focus());
    expect((await activeInfo(page)).chain).not.toContain('button#before');
    expect(await page.evaluate(() => customElements.get('au-icon') !== undefined)).toBe(true);
    await expect(page.locator('au-dialog au-icon svg')).toHaveCount(1);
  });

  test('AC-4.D41 When a press starts on body text and ends on the backdrop, Then the Light Dismiss dialog stays open', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'light-dismiss');
    await recordEvents(page);
    await page.locator('#light-dismiss-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    const text = await page.locator('#light-dismiss-text').boundingBox();
    expect(text).not.toBeNull();
    await page.mouse.move((text?.x ?? 0) + 10, (text?.y ?? 0) + 5);
    await page.mouse.down();
    await page.mouse.move(2, 2, { steps: 5 });
    await page.mouse.up();
    await settle(page);

    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    expect(await recorded(page, 'au-before-close')).toHaveLength(0);
  });

  test('AC-4.D41 When non-modal is set before the Light Dismiss dialog opens, Then a click outside leaves it open', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'light-dismiss');
    await recordEvents(page);
    await page.evaluate(() => {
      (document.querySelector('#light-dismiss-dialog') as DialogElement).nonModal = true;
    });
    await page.locator('#light-dismiss-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    await page.mouse.click(2, 2);
    await settle(page);

    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    expect(await isOpen(page, 'light-dismiss-dialog')).toBe(true);
    expect(await recorded(page, 'au-before-close')).toHaveLength(0);
  });
});

/** The inner dialog's rectangle and mode, read after its entry and exit transitions have finished. */
const surfaceRect = (page: Page, id = 'dialog') =>
  page.evaluate(async (target) => {
    const surface = document
      .getElementById(target)
      ?.shadowRoot?.querySelector('[part="dialog"]') as HTMLElement;
    await Promise.all(surface.getAnimations().map((animation) => animation.finished));
    const { top, right, bottom, left } = surface.getBoundingClientRect();
    return {
      top,
      right,
      bottom,
      left,
      modal: surface.matches(':modal'),
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: document.documentElement.clientHeight,
    };
  }, id);

const closeAndWait = async (page: Page, id = 'dialog'): Promise<void> => {
  await page.evaluate((target) => (document.getElementById(target) as DialogElement).hide(), id);
  await expect.poll(() => isOpen(page, id)).toBe(false);
  await settle(page);
};

test.describe('au-dialog mode captured at open', () => {
  test('AC-4.D42 When non-modal is toggled on an open dialog, Then its geometry and mode change only at the next open', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);
    await page.locator('#trigger').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await settle(page);

    // Setting non-modal on an open modal dialog moves nothing and keeps it modal.
    const before = await surfaceRect(page);
    expect(before.modal).toBe(true);
    await page.evaluate(() => document.getElementById('dialog')?.setAttribute('non-modal', ''));
    await settle(page);
    const during = await surfaceRect(page);
    expect(during.modal).toBe(true);
    for (const edge of ['top', 'right', 'bottom', 'left'] as const) {
      expect(Math.abs(during[edge] - before[edge]), `${edge} edge moved`).toBeLessThanOrEqual(1);
    }
    expect(await recorded(page, 'au-close')).toHaveLength(0);
    expect(await recorded(page, 'au-open')).toHaveLength(1);

    // Closed and reopened, it is non-modal at the block-end, inline-end corner, one gap in.
    await closeAndWait(page);
    await page.evaluate(() => (document.getElementById('dialog') as DialogElement).show());
    await expect.poll(() => isOpen(page)).toBe(true);
    await settle(page);
    const gap = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.cssText = 'inline-size: var(--aurora-dialog-gap, 1rem)';
      document.body.append(probe);
      const width = probe.getBoundingClientRect().width;
      probe.remove();
      return width;
    });
    const corner = await surfaceRect(page);
    expect(corner.modal).toBe(false);
    expect(Math.abs(corner.viewportHeight - corner.bottom - gap)).toBeLessThanOrEqual(1);
    expect(Math.abs(corner.viewportWidth - corner.right - gap)).toBeLessThanOrEqual(1);

    // Removing non-modal from the open non-modal dialog leaves it at the corner until it closes.
    await page.evaluate(() => document.getElementById('dialog')?.removeAttribute('non-modal'));
    await settle(page);
    const stays = await surfaceRect(page);
    expect(stays.modal).toBe(false);
    for (const edge of ['top', 'right', 'bottom', 'left'] as const) {
      expect(Math.abs(stays[edge] - corner[edge]), `${edge} edge moved`).toBeLessThanOrEqual(1);
    }

    // The next open is modal and centered.
    await closeAndWait(page);
    await page.evaluate(() => (document.getElementById('dialog') as DialogElement).show());
    await expect.poll(() => isOpen(page)).toBe(true);
    await settle(page);
    const next = await surfaceRect(page);
    expect(next.modal).toBe(true);
    expect(Math.abs(next.left + next.right - next.viewportWidth)).toBeLessThanOrEqual(2);
    expect(Math.abs(next.top + next.bottom - next.viewportHeight)).toBeLessThanOrEqual(2);
  });
});

/** Resolve a CSS color (including `var()` and system colors) to its computed `rgb()` form. */
const probeColor = (page: Page, property: 'color' | 'border', value: string): Promise<string> =>
  page.evaluate(
    ([prop, color]) => {
      const probe = document.createElement('div');
      probe.style.cssText = prop === 'border' ? `border: 1px solid ${color}` : `color: ${color}`;
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const computed = prop === 'border' ? style.borderTopColor : style.color;
      probe.remove();
      return computed;
    },
    [property, value] as const,
  );

/** Computed style of the inner `[part="dialog"]` of the dialog with the given id. */
const surfaceStyle = (page: Page, property: string, id = 'dialog'): Promise<string> =>
  page.evaluate(
    ([target, prop]) => {
      const surface = document
        .getElementById(target as string)
        ?.shadowRoot?.querySelector('[part="dialog"]') as HTMLElement;
      return getComputedStyle(surface).getPropertyValue(prop as string);
    },
    [id, property] as const,
  );

/** Bounding box of a part inside the dialog with the given id. */
const partBox = async (page: Page, part: string, id = 'dialog') => {
  const box = await page.locator(`#${id} [part="${part}"]`).boundingBox();
  expect(box, `#${id} [part="${part}"] must have a box`).not.toBeNull();
  return box as { x: number; y: number; width: number; height: number };
};

const openDialog = async (page: Page, trigger = '#trigger', name = 'Delete file') => {
  await page.locator(trigger).click();
  await expect(page.getByRole('dialog', { name })).toBeVisible();
};

test.describe('au-dialog layout and theming', () => {
  test('AC-4.D32 When the Long Content dialog opens at 800x600, Then it fits the viewport, the body scrolls and the header and footer stay visible', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await usage(page, request, 'long-content');
    await openDialog(page, '#long-content-trigger', 'Terms');

    const fits = (box: { x: number; y: number; width: number; height: number }) => {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(800);
      expect(box.y + box.height).toBeLessThanOrEqual(600);
    };
    fits(await partBox(page, 'dialog', 'long-content-dialog'));
    const scrolls = await page.evaluate(() => {
      const body = document
        .querySelector('#long-content-dialog')
        ?.shadowRoot?.querySelector('[part="body"]') as HTMLElement;
      return body.scrollHeight > body.clientHeight;
    });
    expect(scrolls).toBe(true);
    fits(await partBox(page, 'header', 'long-content-dialog'));
    fits(await partBox(page, 'footer', 'long-content-dialog'));

    await page.setViewportSize({ width: 320, height: 600 });
    await expect
      .poll(async () => (await partBox(page, 'dialog', 'long-content-dialog')).width)
      .toBeLessThanOrEqual(320);
  });

  // Supports AC-4.D40 (axe: scrollable-region-focusable). Not a spec criterion: it records a design
  // decision (a scrolling body is a keyboard-focusable region) that awaits designer confirmation.
  test('Given au-dialog, Then a scrolling body is keyboard focusable and a short body is not a tab stop', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await usage(page, request, 'long-content');
    await openDialog(page, '#long-content-trigger', 'Terms');
    await expect(page.locator('#long-content-dialog [part="body"]')).toHaveAttribute(
      'tabindex',
      '0',
    );

    await playground(page, request);
    await openDialog(page);
    await expect(page.locator('#dialog [part="body"]')).not.toHaveAttribute('tabindex', /.*/);
  });

  test('AC-4.D33 When each Sizes dialog opens at 1440px, Then small, medium and large are strictly increasing in width', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await usage(page, request, 'sizes');

    const widths: number[] = [];
    for (const size of ['small', 'medium', 'large']) {
      await openDialog(page, `#sizes-trigger-${size}`, `${size} dialog`);
      widths.push((await partBox(page, 'dialog', `sizes-dialog-${size}`)).width);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog', { name: `${size} dialog` })).toBeHidden();
    }

    expect(widths[0]).toBeLessThan(widths[1] ?? 0);
    expect(widths[1]).toBeLessThan(widths[2] ?? 0);
  });

  test('AC-4.D34 When the Modal dialog opens in an RTL story, Then the close button is left of the title', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.evaluate(() =>
      document.querySelector('#dialog-playground')?.setAttribute('dir', 'rtl'),
    );
    await openDialog(page);

    const close = await partBox(page, 'close-button');
    const title = await partBox(page, 'title');
    expect(close.x + close.width).toBeLessThanOrEqual(title.x + 1);
  });

  test('AC-4.D35 When the close button is focused by keyboard, Then it has a visible outline in the resolved focus color', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeVisible();
    expect((await activeInfo(page)).part).toBe('close-button');

    const outline = await page.evaluate(() => {
      const button = document
        .querySelector('#dialog')
        ?.shadowRoot?.querySelector('[part="close-button"]') as HTMLElement;
      const style = getComputedStyle(button);
      return { style: style.outlineStyle, color: style.outlineColor };
    });
    expect(outline.style).not.toBe('none');
    expect(outline.color).toBe(await probeColor(page, 'color', 'var(--aurora-color-focus)'));
  });

  for (const theme of THEMES) {
    test(`AC-4.D36 When the ${theme} theme is active, Then the dialog uses the text color token on an opaque background`, async ({
      page,
      request,
    }) => {
      await playground(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await openDialog(page);

      // Poll: colors transition after a theme switch.
      await expect
        .poll(() => surfaceStyle(page, 'color'))
        .toBe(await probeColor(page, 'color', 'var(--aurora-color-text)'));
      await expect
        .poll(async () => {
          const background = await surfaceStyle(page, 'background-color');
          const alpha = /^rgba\(.*,\s*([\d.]+)\)$/.exec(background)?.[1];
          return alpha === undefined ? 1 : Number(alpha);
        })
        .toBe(1);
    });
  }

  test('AC-4.D37 When a consumer sets the backdrop and border custom properties, Then ::backdrop and the surface use them', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await page.evaluate(() => {
      const host = document.querySelector('#dialog') as HTMLElement;
      host.style.setProperty('--aurora-dialog-backdrop', 'rgb(1, 2, 3)');
      host.style.setProperty('--aurora-dialog-border-color', 'rgb(4, 5, 6)');
    });
    await openDialog(page);

    await expect
      .poll(() =>
        page.evaluate(() => {
          const inner = document
            .querySelector('#dialog')
            ?.shadowRoot?.querySelector('dialog') as HTMLElement;
          return getComputedStyle(inner, '::backdrop').backgroundColor;
        }),
      )
      .toBe('rgb(1, 2, 3)');
    await expect.poll(() => surfaceStyle(page, 'border-top-color')).toBe('rgb(4, 5, 6)');
  });

  test('AC-4.D38 When forced colors are active, Then the dialog has a CanvasText border and CanvasText text', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await playground(page, request);
    await openDialog(page);

    const canvasText = await probeColor(page, 'border', 'CanvasText');
    await expect.poll(() => surfaceStyle(page, 'border-top-color')).toBe(canvasText);
    expect(await surfaceStyle(page, 'border-top-width')).not.toBe('0px');
    await expect.poll(() => surfaceStyle(page, 'color')).toBe(canvasText);
  });

  test('AC-4.D39 When reduced motion is requested, Then every transition duration is 0s and the events are unchanged', async ({
    page,
    request,
  }) => {
    await playground(page, request);
    await recordEvents(page);
    const durations = (target: 'surface' | 'backdrop' | 'close') =>
      page.evaluate((which) => {
        const root = document.querySelector('#dialog')?.shadowRoot as ShadowRoot;
        const inner = root.querySelector('dialog') as HTMLElement;
        const element =
          which === 'close' ? (root.querySelector('[part="close-button"]') as HTMLElement) : inner;
        return getComputedStyle(element, which === 'backdrop' ? '::backdrop' : null)
          .transitionDuration;
      }, target);
    const isAllZero = (value: string) =>
      value.split(',').every((duration) => duration.trim() === '0s');

    expect(isAllZero(await durations('surface'))).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDialog(page);
    for (const target of ['surface', 'backdrop', 'close'] as const) {
      const value = await durations(target);
      expect(isAllZero(value), `${target}: ${value}`).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Delete file' })).toBeHidden();
    await expect
      .poll(async () => (await recorded(page)).map((event) => event.type))
      .toEqual(['au-open', 'au-before-close', 'au-close']);
  });
});

test.describe('au-dialog accessibility', () => {
  /** Scoped to one Usage section: the open dialog is its descendant, so it stays covered. */
  const seriousOrCritical = async (page: Page, section?: string) => {
    const builder = new AxeBuilder({ page });
    if (section) builder.include(`[data-section="${section}"]`);
    const results = await builder.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    return results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );
  };

  for (const theme of THEMES) {
    test(`AC-4.D40 When axe runs on the open Modal dialog in the ${theme} theme, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      // Stabilize colors: they otherwise transition after the theme switch and skew contrast.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await playground(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await openDialog(page);

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  for (const [section, name] of [
    ['autofocus', 'Delete file'],
    ['without-close-button', 'Confirm deletion'],
    ['label', 'Session settings'],
    ['non-modal', 'Notes'],
    ['long-content', 'Terms'],
  ] as const) {
    test(`AC-4.D40 When axe runs on the ${section} section with the dialog open, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await usage(page, request, section);
      await openDialog(page, `#${section}-trigger`, name);

      expect(await seriousOrCritical(page, section)).toEqual([]);
    });
  }

  test('AC-4.D40 When axe runs on Nested with the outer dialog open, Then it reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await usage(page, request, 'nested');
    await openDialog(page, '#nested-trigger', 'Outer');

    expect(await seriousOrCritical(page, 'nested')).toEqual([]);
  });
});
