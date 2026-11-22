import { type Page } from '@playwright/test';

const FIXTURE_PATH = '/module-fixture.html';

/**
 * Open a static HTML page, served through `page.route`, that loads only the built component
 * modules from `dist/`. It proves what a consumer gets from `import '<package>/<domain>/<tag>'`
 * alone, with no Storybook preview, no global stylesheet and no `<form>`.
 *
 * @param component The custom element tag, e.g. `au-alert`; its module is `/dist/components/<tag>.js`.
 *   Pass several tags to import each module. An entry that starts with `/` is an explicit module
 *   path (for example `/dist/collection/components/feedback/au-toast/au-toast.service.js`) and is
 *   imported as it is. Only tags are waited for with `customElements.whenDefined`, so a fixture
 *   made of explicit paths does not wait for anything.
 * @param markup Markup placed directly in `<body>`.
 */
export async function openModuleFixture(
  page: Page,
  component: string | string[],
  markup: string,
): Promise<void> {
  const entries = [component].flat();
  const tags = entries.filter((entry) => !entry.startsWith('/'));
  const imports = entries
    .map((entry) => `import '${entry.startsWith('/') ? entry : `/dist/components/${entry}.js`}';`)
    .join('\n');
  await page.route(`**${FIXTURE_PATH}`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html><body>${markup}
<script type="module">${imports}</script></body></html>`,
    }),
  );
  await page.goto(FIXTURE_PATH);
  await page.evaluate(
    (names) => Promise.all(names.map((name) => customElements.whenDefined(name))),
    tags,
  );
}
