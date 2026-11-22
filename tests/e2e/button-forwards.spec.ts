import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';

/** The native button inside an `au-button` host, as a handle for the AX helper. */
async function innerButton(page: Page, selector: string) {
  const handle = await page.evaluateHandle(
    (target) => (document.querySelector(target) as HTMLElement).shadowRoot?.querySelector('button'),
    selector,
  );
  return handle.asElement()!;
}

test.describe('au-button overlay trigger forwards', () => {
  test('AC-4.B5 Given au-button with aria-describedby, When it loads and the attribute changes, Then the inner button description follows', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<au-button id="t" aria-describedby="h1">Save</au-button><span id="h1">First hint</span><span id="h2">Second hint</span>',
    );
    const inner = await innerButton(page, '#t');
    await expect.poll(async () => (await axNode(page, inner)).description).toBe('First hint');

    await page.evaluate(() => document.getElementById('t')?.setAttribute('aria-describedby', 'h2'));

    await expect.poll(async () => (await axNode(page, inner)).description).toBe('Second hint');
  });
});
