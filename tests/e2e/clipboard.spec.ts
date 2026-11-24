import { expect, test } from '@playwright/test';
import {
  CLIPBOARD_MODULE,
  copyEvents,
  copyFixtureScript,
  copyResult,
  execCommandReturnsFalse,
  grantClipboard,
  readClipboard,
  removeAsyncClipboard,
  waitForFixture,
} from './helpers/clipboard';
import { openModuleFixture } from './helpers/module-fixture';
import { activeInfo } from './helpers/overlay';

const TEXT = 'line 1\n  line 2';

test.describe('Clipboard service (copyText)', () => {
  test('AC-6.F10 When #copy is clicked with both permissions granted, Then the clipboard holds the text, the result is clipboard-api and one au-copy targets the button', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await openModuleFixture(
      page,
      [CLIPBOARD_MODULE],
      `<button id="copy">Copy</button>${copyFixtureScript(
        `window.__bindCopy(document.querySelector('#copy'), ${JSON.stringify(TEXT)});`,
      )}`,
    );
    await waitForFixture(page);

    await page.locator('#copy').click();

    expect(await copyResult(page)).toEqual({ ok: true, method: 'clipboard-api' });
    expect(await readClipboard(page)).toBe(TEXT);
    const events = await copyEvents(page);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      target: 'button#copy',
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: { ok: true, method: 'clipboard-api' },
    });
  });

  test('AC-6.F11 When writeText is denied and #copy is inside a shadow root, Then the fallback copies, focus returns to #copy and au-copy is retargeted to the host', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'read');
    await openModuleFixture(
      page,
      [CLIPBOARD_MODULE],
      copyFixtureScript(`
        const host = document.createElement('div');
        host.id = 'host';
        const button = document.createElement('button');
        button.id = 'copy';
        button.textContent = 'Copy';
        host.attachShadow({ mode: 'open' }).append(button);
        document.body.append(host);
        window.__bindCopy(button, ${JSON.stringify(TEXT)});
      `),
    );
    await waitForFixture(page);

    await page.locator('#copy').click();

    expect(await copyResult(page)).toEqual({ ok: true, method: 'exec-command' });
    expect(await readClipboard(page)).toBe(TEXT);
    expect((await activeInfo(page)).chain).toEqual(['div#host', 'button#copy']);
    const events = await copyEvents(page);
    expect(events).toHaveLength(1);
    expect(events[0]?.target).toBe('div#host');
    expect(events[0]?.origin).toBe('button#copy');
  });

  test('AC-6.F12 When there is no async clipboard API and an input has a selection, Then copyText copies and the focus and the selection 2..7 are restored', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await page.addInitScript(removeAsyncClipboard);
    await openModuleFixture(
      page,
      [CLIPBOARD_MODULE],
      `<input id="field" value="hello world">${copyFixtureScript('')}`,
    );
    await waitForFixture(page);
    expect(await page.evaluate(() => navigator.clipboard)).toBeUndefined();
    await page.evaluate(() => {
      const field = document.querySelector<HTMLInputElement>('#field')!;
      field.focus();
      field.setSelectionRange(2, 7);
    });

    const result = await page.evaluate(() => window.__copyText!('x'));

    expect(result).toEqual({ ok: true, method: 'exec-command' });
    expect(await readClipboard(page)).toBe('x');
    expect(
      await page.evaluate(() => {
        const field = document.querySelector<HTMLInputElement>('#field')!;
        return {
          focused: document.activeElement === field,
          start: field.selectionStart,
          end: field.selectionEnd,
        };
      }),
    ).toEqual({ focused: true, start: 2, end: 7 });
  });

  test('AC-6.F13 When there is no async API and #copy is inside a modal light-DOM dialog, Then the textarea is added under the dialog, the text is copied and focus returns to #copy', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await page.addInitScript(removeAsyncClipboard);
    await openModuleFixture(
      page,
      [CLIPBOARD_MODULE],
      `<button id="open">Open</button>
       <dialog id="dlg"><button id="copy">Copy</button></dialog>
       ${copyFixtureScript(`
         document.querySelector('#open').addEventListener('click', () => document.querySelector('#dlg').showModal());
         window.__bindCopy(document.querySelector('#copy'), ${JSON.stringify(TEXT)});
       `)}`,
    );
    await waitForFixture(page);
    await page.locator('#open').click();
    await expect(page.locator('#dlg')).toHaveAttribute('open', '');

    await page.locator('#copy').click();

    expect(await copyResult(page)).toEqual({ ok: true, method: 'exec-command' });
    expect(await readClipboard(page)).toBe(TEXT);
    expect(await page.evaluate(() => window.__textareaParents)).toEqual(['dialog#dlg']);
    expect((await activeInfo(page)).chain).toEqual(['button#copy']);
    await expect(page.locator('textarea')).toHaveCount(0);
  });

  test('AC-6.F13 When there is no async API and #copy is inside a modal au-dialog, Then the textarea is added under the au-dialog host, the text is copied and focus returns to #copy', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await page.addInitScript(removeAsyncClipboard);
    await openModuleFixture(
      page,
      ['au-dialog', CLIPBOARD_MODULE],
      `<button id="open">Open</button>
       <au-dialog id="dlg" label="Copy"><button id="copy">Copy</button></au-dialog>
       ${copyFixtureScript(`
         document.querySelector('#open').addEventListener('click', () => document.querySelector('#dlg').show());
         window.__bindCopy(document.querySelector('#copy'), ${JSON.stringify(TEXT)});
       `)}`,
    );
    await waitForFixture(page);
    await page.locator('#open').click();
    await expect(page.locator('#dlg')).toHaveAttribute('open', '');

    await page.locator('#copy').click();

    expect(await copyResult(page)).toEqual({ ok: true, method: 'exec-command' });
    expect(await readClipboard(page)).toBe(TEXT);
    expect(await page.evaluate(() => window.__textareaParents)).toEqual(['au-dialog#dlg']);
    expect((await activeInfo(page)).chain).toEqual(['button#copy']);
    await expect(page.locator('textarea')).toHaveCount(0);
  });

  test('AC-6.F14 When no permission is granted and execCommand returns false, Then the result is denied, one au-copy carries it and there is no page error', async ({
    page,
  }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.addInitScript(execCommandReturnsFalse);
    await openModuleFixture(
      page,
      [CLIPBOARD_MODULE],
      `<button id="copy">Copy</button>${copyFixtureScript(
        `window.__bindCopy(document.querySelector('#copy'), 'x');`,
      )}`,
    );
    await waitForFixture(page);

    await page.locator('#copy').click();

    const expected = { ok: false, method: 'exec-command', reason: 'denied' };
    expect(await copyResult(page)).toEqual(expected);
    const events = await copyEvents(page);
    expect(events).toHaveLength(1);
    expect(events[0]?.detail).toEqual(expected);
    expect(errors).toEqual([]);
  });
});
