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
 *   Pass several tags (for example `['au-radio-group', 'au-radio']`) to import each module.
 * @param formMarkup Markup placed inside a `<form>`; give each control a `name`.
 */
export async function openRestoreFixture(
  page: Page,
  component: string | string[],
  formMarkup: string,
): Promise<void> {
  const tags = [component].flat();
  const imports = tags.map((tag) => `import '/dist/components/${tag}.js';`).join('\n');
  await page.route(`**${FIXTURE_PATH}`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html><body><form id="restore-form">${formMarkup}</form>
<script type="module">${imports}</script></body></html>`,
    }),
  );
  await page.goto(FIXTURE_PATH);
  await whenDefined(page, tags);
}

async function whenDefined(page: Page, tags: string[]): Promise<void> {
  await page.evaluate(
    (names) => Promise.all(names.map((name) => customElements.whenDefined(name))),
    tags,
  );
}

/** Leave the fixture and come back through history, so the browser restores form state. */
export async function leaveAndReturnThroughHistory(
  page: Page,
  component: string | string[],
): Promise<void> {
  await page.goto('about:blank');
  await page.goBack();
  await page.waitForURL(`**${FIXTURE_PATH}`);
  await whenDefined(page, [component].flat());
  // Restoration runs once the controls are upgraded; let it settle before asserting.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
