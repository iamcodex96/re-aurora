import { type Page } from '@playwright/test';

/**
 * Chromium launch options for form-state restore tests: keep the back/forward cache out of the
 * picture so `goBack()` really reloads the document and the browser restores form control state.
 * Use as `test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED })`.
 */
export const BACKFORWARD_CACHE_DISABLED: { args: string[] } = {
  args: ['--disable-features=BackForwardCache'],
};

const FIXTURE_PATH = '/restore-fixture.html';

/**
 * Chromium only restores state for form controls that exist in the parsed document, not for
 * controls a script renders after load (as Storybook does). So restore tests use a static HTML
 * page, served through `page.route`, that loads the built component module from `dist/`.
 *
 * @param component The custom element tag, e.g. `au-textarea`; its module is `/dist/components/<tag>.js`.
 * @param formMarkup Markup placed inside a `<form>`; give each control a `name`.
 */
export async function openRestoreFixture(
  page: Page,
  component: string,
  formMarkup: string,
): Promise<void> {
  await page.route(`**${FIXTURE_PATH}`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html><body><form id="restore-form">${formMarkup}</form>
<script type="module">import '/dist/components/${component}.js';</script></body></html>`,
    }),
  );
  await page.goto(FIXTURE_PATH);
  await page.evaluate((tag) => customElements.whenDefined(tag), component);
}

/** Leave the fixture and come back through history, so the browser restores form state. */
export async function leaveAndReturnThroughHistory(page: Page, component: string): Promise<void> {
  await page.goto('about:blank');
  await page.goBack();
  await page.waitForURL(`**${FIXTURE_PATH}`);
  await page.evaluate((tag) => customElements.whenDefined(tag), component);
  // Restoration runs once the controls are upgraded; let it settle before asserting.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
