import { expect, test, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';

const MODULES = ['au-button', 'au-input', 'au-chip', 'au-number-input', 'au-dialog'];

/** F1 from spec phase5-step4-overlays, B.11. */
const F1 =
  '<button id="before">B</button><au-button id="b">Save</au-button><au-input id="i" label="Name"></au-input><button id="after">A</button>';

/** The focus path as `<host id>` then the tag of the element focused inside its shadow root. */
const focusPath = (page: Page): Promise<{ host: string | undefined; inner: string | undefined }> =>
  page.evaluate(() => ({
    host: document.activeElement?.id,
    inner: document.activeElement?.shadowRoot?.activeElement?.tagName.toLowerCase(),
  }));

const focusOf = (page: Page, selector: string): Promise<void> =>
  page.evaluate((target) => (document.querySelector(target) as HTMLElement).focus(), selector);

test.describe('Given au-button and au-input delegate focus (Q6, B.11)', () => {
  test('AC-4.F1 When focus() is called on the host, Then the inner control is focused and delegatesFocus is true', async ({
    page,
  }) => {
    await openModuleFixture(page, MODULES, F1);

    await focusOf(page, '#b');
    expect(await focusPath(page)).toEqual({ host: 'b', inner: 'button' });

    await focusOf(page, '#i');
    expect(await focusPath(page)).toEqual({ host: 'i', inner: 'input' });

    const delegates = await page.evaluate(() => ({
      button: document.querySelector('#b')?.shadowRoot?.delegatesFocus,
      input: document.querySelector('#i')?.shadowRoot?.delegatesFocus,
    }));
    expect(delegates).toEqual({ button: true, input: true });
  });

  test('AC-4.F2 When focus() is called on a disabled or unavailable control, Then focus stays where it was, and a link takes its inner a', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      MODULES,
      '<button id="before">B</button><au-button id="b" disabled>Save</au-button><au-input id="i" label="Name" disabled></au-input><au-button id="u" href="#x" disabled>Docs</au-button><au-button id="l" href="#x">Docs</au-button>',
    );

    for (const id of ['b', 'i', 'u']) {
      await page.locator('#before').focus();
      await focusOf(page, `#${id}`);
      expect(await focusPath(page), `#${id} must not take focus`).toEqual({
        host: 'before',
        inner: undefined,
      });
    }

    await focusOf(page, '#l');
    expect(await focusPath(page)).toEqual({ host: 'l', inner: 'a' });
  });

  test('AC-4.F3 When Tab is pressed, Then focus visits each control once, a label click focuses the input, and other hosts do not delegate', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      MODULES,
      `${F1}<au-chip id="c" removable>Chip</au-chip><au-number-input id="n" label="Count"></au-number-input><au-dialog id="d" label="Dialog"></au-dialog>`,
    );

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusPath(page)).toEqual({ host: 'b', inner: 'button' });
    await page.keyboard.press('Tab');
    expect(await focusPath(page)).toEqual({ host: 'i', inner: 'input' });
    await page.keyboard.press('Tab');
    expect(await focusPath(page)).toEqual({ host: 'after', inner: undefined });

    await page.locator('#before').focus();
    await page.locator('#i label').click();
    expect(await focusPath(page)).toEqual({ host: 'i', inner: 'input' });

    const delegates = await page.evaluate(() =>
      ['#c', '#n', '#d'].map(
        (selector) => document.querySelector(selector)?.shadowRoot?.delegatesFocus,
      ),
    );
    expect(delegates).toEqual([false, false, false]);
  });
});
