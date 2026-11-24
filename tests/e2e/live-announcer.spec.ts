import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  CLIPBOARD_MODULE,
  copyFixtureScript,
  copyResult,
  grantClipboard,
  removeAsyncClipboard,
  waitForFixture,
} from './helpers/clipboard';
import {
  ANNOUNCER_MODULE,
  announcementRecords,
  announcerContent,
  announcerElement,
  announcerFixtureScript,
  hostParent,
} from './helpers/live-announcer';
import { openModuleFixture } from './helpers/module-fixture';
import { activeInfo, collectWarnings } from './helpers/overlay';

const POLL = { timeout: 2000 };

/** A page with a light-DOM modal `dialog` and a modal `au-dialog`, each opened by its own button. */
const DIALOG_MARKUP = `
  <button id="open">Open</button>
  <button id="open-plain">Open plain</button>
  <au-dialog id="dlg" label="Settings"><p>Short content</p></au-dialog>
  <dialog id="plain"><p>Plain</p><button id="close-plain">Close</button></dialog>
`;
const DIALOG_SETUP = `
  document.querySelector('#open').addEventListener('click', () => document.querySelector('#dlg').show());
  document.querySelector('#open-plain').addEventListener('click', () => document.querySelector('#plain').showModal());
`;

const openDialogFixture = async (page: Page): Promise<void> => {
  await openModuleFixture(
    page,
    ['au-dialog', ANNOUNCER_MODULE],
    `${DIALOG_MARKUP}${announcerFixtureScript(DIALOG_SETUP)}`,
  );
  await page.waitForFunction(() => window.__ready === true);
};

const announce = (page: Page, text: string): Promise<void> =>
  page.evaluate((message) => window.__announce!(message), text);

/** The status node is in the AX tree (not inert) with the expected role and text. */
async function expectStatusReads(page: Page, text: string): Promise<void> {
  await expect.poll(() => announcerContent(page), POLL).toBe(text);
  const node = await axNode(page, await announcerElement(page));
  expect(node.role).toBe('status');
  expect(node.ignored).toBe(false);
  expect(node.ignoredReasons).toEqual([]);
}

test.describe('Document live-region announcer', () => {
  test('AC-6.F24 When announce runs with no dialog, Then the status node is exposed in the AX tree with the text', async ({
    page,
  }) => {
    await openModuleFixture(page, [ANNOUNCER_MODULE], announcerFixtureScript());
    await page.waitForFunction(() => window.__ready === true);

    await announce(page, 'Copied');

    await expectStatusReads(page, 'Copied');
    expect(await hostParent(page)).toBe('body');
  });

  test('AC-6.F25 When a modal au-dialog is open, Then the host is inside it and is announced, and after Escape it is back in body', async ({
    page,
  }) => {
    await openDialogFixture(page);
    await page.locator('#open').click();
    await expect(page.locator('#dlg')).toHaveAttribute('open', '');

    await announce(page, 'Saved');
    expect(await hostParent(page)).toBe('au-dialog#dlg');
    await expectStatusReads(page, 'Saved');

    await page.keyboard.press('Escape');
    await expect(page.locator('#dlg')).not.toHaveAttribute('open', '');
    await announce(page, 'Back');
    expect(await hostParent(page)).toBe('body');
    await expectStatusReads(page, 'Back');
  });

  test('AC-6.F25 When a light-DOM dialog is open with showModal, Then the host is its child and is announced', async ({
    page,
  }) => {
    await openDialogFixture(page);
    await page.locator('#open-plain').click();
    await expect(page.locator('#plain')).toHaveAttribute('open', '');

    await announce(page, 'Plain saved');

    expect(await hostParent(page)).toBe('dialog#plain');
    await expectStatusReads(page, 'Plain saved');
  });

  test('AC-6.F26 When a text is pending and a modal au-dialog opens before the write, Then the only record of it has the au-dialog as the host parent', async ({
    page,
  }) => {
    await openDialogFixture(page);

    await page.evaluate(() => {
      window.__announce!('Pending');
      (document.querySelector('#open') as HTMLElement).click();
    });

    await expect
      .poll(async () => (await announcementRecords(page)).filter((r) => r.text === 'Pending'), POLL)
      .toHaveLength(1);
    const records = (await announcementRecords(page)).filter((r) => r.text === 'Pending');
    expect(records).toEqual([{ text: 'Pending', politeness: 'polite', parent: 'au-dialog' }]);
    await expectStatusReads(page, 'Pending');
  });

  test('AC-6.F27 When the au-dialog holding the host is removed by script, Then the next announcement re-creates the placement in body', async ({
    page,
  }) => {
    await openDialogFixture(page);
    await page.locator('#open').click();
    await expect(page.locator('#dlg')).toHaveAttribute('open', '');
    await announce(page, 'Inside');
    expect(await hostParent(page)).toBe('au-dialog#dlg');
    await expectStatusReads(page, 'Inside');

    await page.evaluate(() => {
      const dialog = document.querySelector('#dlg') as HTMLElement & { hide(): Promise<void> };
      void dialog.hide();
      dialog.remove();
    });
    await announce(page, 'After');

    expect(await hostParent(page)).toBe('body');
    await expectStatusReads(page, 'After');
  });

  test('AC-6.F27 When the host is moved into an open au-dialog, Then the dialog body gets no tabindex and the dialog box does not change', async ({
    page,
  }) => {
    await openDialogFixture(page);
    await page.locator('#open').click();
    await expect(page.locator('#dlg')).toHaveAttribute('open', '');
    const measure = () =>
      page.evaluate(() => {
        const root = document.querySelector('#dlg')!.shadowRoot!;
        const rect = root.querySelector('dialog')!.getBoundingClientRect();
        return {
          tabindex: root.querySelector('[part="body"]')!.getAttribute('tabindex'),
          width: rect.width,
          height: rect.height,
        };
      });
    const before = await measure();
    expect(before.tabindex).toBeNull();

    await announce(page, 'Moved in');
    expect(await hostParent(page)).toBe('au-dialog#dlg');
    const after = await measure();

    expect(after.tabindex).toBeNull();
    expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(0.5);
  });
});

const SEALED_SETUP = `
  class XSealedDialog extends HTMLElement {
    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = '<button id="open">Open</button><dialog id="inner"><button id="copy">Copy</button></dialog>';
      root.querySelector('#open').addEventListener('click', () => root.querySelector('dialog').showModal());
    }
  }
  customElements.define('x-sealed-dialog', XSealedDialog);
`;

test.describe('Announcer and clipboard under a dialog that cannot hold them', () => {
  test('AC-6.F30 When a modal dialog does not slot light DOM, Then there is one warning, the host stays in body and both texts are written', async ({
    page,
  }) => {
    const warnings = collectWarnings(page);
    await openModuleFixture(
      page,
      [ANNOUNCER_MODULE],
      `<x-sealed-dialog id="sealed"></x-sealed-dialog>${announcerFixtureScript(`${SEALED_SETUP}
        window.__hostAdds = 0;
        const countHostAdds = (mutations) => {
          for (const mutation of mutations)
            for (const node of mutation.addedNodes)
              if (node.hasAttribute?.('data-aurora-live-announcer')) window.__hostAdds += 1;
        };
        const sealed = document.querySelector('#sealed');
        new MutationObserver(countHostAdds).observe(sealed, { childList: true, subtree: true });
        new MutationObserver(countHostAdds).observe(sealed.shadowRoot, { childList: true, subtree: true });
      `)}`,
    );
    await page.waitForFunction(() => window.__ready === true);
    await page.locator('#open').click();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.querySelector('#sealed')?.shadowRoot?.querySelector('dialog')?.open,
        ),
      )
      .toBe(true);

    await announce(page, 'One');
    await expect
      .poll(async () => (await announcementRecords(page)).map((r) => r.text), POLL)
      .toEqual(['One']);
    await announce(page, 'Two');
    await expect
      .poll(async () => (await announcementRecords(page)).map((r) => r.text), POLL)
      .toEqual(['One', 'Two']);

    const records = await announcementRecords(page);
    expect(records.map((r) => r.parent)).toEqual(['body', 'body']);
    expect(await hostParent(page)).toBe('body');
    const own = warnings.filter((w) => w.includes('live-announcer'));
    expect(own).toHaveLength(1);
    expect(own[0]).toContain('x-sealed-dialog');
    expect(
      await page.evaluate(() => (window as unknown as { __hostAdds: number }).__hostAdds),
    ).toBeLessThanOrEqual(1);
  });

  test('AC-6.F31 When copyText runs inside such a dialog without the async API, Then it reports failed, leaves no textarea and keeps focus on #copy', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await page.addInitScript(removeAsyncClipboard);
    await openModuleFixture(
      page,
      [CLIPBOARD_MODULE],
      `<x-sealed-dialog id="sealed"></x-sealed-dialog>${copyFixtureScript(`${SEALED_SETUP}
        const inner = document.querySelector('#sealed').shadowRoot;
        window.__bindCopy(inner.querySelector('#copy'), 'x');
      `)}`,
    );
    await waitForFixture(page);
    await page.locator('#open').click();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.querySelector('#sealed')?.shadowRoot?.querySelector('dialog')?.open,
        ),
      )
      .toBe(true);

    await page.locator('#copy').click();

    expect(await copyResult(page)).toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'failed',
    });
    expect(await page.evaluate(() => document.querySelectorAll('textarea').length)).toBe(0);
    expect((await activeInfo(page)).chain).toEqual(['x-sealed-dialog#sealed', 'button#copy']);
  });
});
