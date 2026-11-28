import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import {
  expect,
  test,
  type APIRequestContext,
  type Frame,
  type FrameLocator,
  type Locator,
  type Page,
} from '@playwright/test';
import { analyze, probe } from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

/**
 * Storybook landing page (docs/specs/storybook-landing.md), AC-L3 to AC-L5, L7 to L9, L11 to L15
 * and L17 to L28, L30 to L32. AC-L1, L2, L6, L10, L16 and L29 are source tests in
 * tests/foundations/introduction.unit.ts.
 *
 * "Manager" tests open `/?path=/story/...` and drive the preview through
 * `#storybook-preview-iframe`; the others open the story's `iframe.html` directly.
 */

const TITLE = 'Introduction';
const NAME = 'Introduction';
const STORY_ID = 'introduction--introduction';
const ROOT = 'main.aurora-introduction';
const PREVIEW_FRAME = '#storybook-preview-iframe';
const POLL = { timeout: 5000 };
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const SECTIONS = [
  { id: 'about', heading: 'What Aurora is' },
  { id: 'install', heading: 'Install' },
  { id: 'components', heading: 'Components' },
  { id: 'themes', heading: 'Themes' },
  { id: 'principles', heading: 'Principles' },
  { id: 'status', heading: 'Project status' },
  { id: 'docs', heading: 'Documentation' },
] as const;

/** Spec table 2.1: group heading, then `[link text, story id]` pairs in order. */
const COMPONENT_GROUPS: ReadonlyArray<{ heading: string; links: ReadonlyArray<[string, string]> }> =
  [
    { heading: 'Actions', links: [['Button', 'actions-button--playground']] },
    {
      heading: 'Forms',
      links: [
        ['Checkbox', 'forms-checkbox--playground'],
        ['Combobox', 'forms-combobox--playground'],
        ['Field', 'forms-field--playground'],
        ['Input', 'forms-input--playground'],
        ['Label', 'forms-label--playground'],
        ['Number Input', 'forms-number-input--playground'],
        ['Radio', 'forms-radio--playground'],
        ['Radio Group', 'forms-radio-group--playground'],
        ['Segmented Control', 'forms-segmented-control--playground'],
        ['Select', 'forms-select--playground'],
        ['Slider', 'forms-slider--playground'],
        ['Switch', 'forms-switch--playground'],
        ['Textarea', 'forms-textarea--playground'],
      ],
    },
    {
      heading: 'Feedback',
      links: [
        ['Alert', 'feedback-alert--playground'],
        ['Toast', 'feedback-toast--playground'],
      ],
    },
    {
      heading: 'Overlays',
      links: [
        ['Dialog', 'overlays-dialog--playground'],
        ['Menu', 'overlays-menu--playground'],
        ['Popover', 'overlays-popover--playground'],
        ['Tooltip', 'overlays-tooltip--playground'],
      ],
    },
    {
      heading: 'Navigation',
      links: [
        ['Breadcrumb', 'navigation-breadcrumb--playground'],
        ['Nav Group', 'navigation-nav-group--playground'],
        ['Nav Link', 'navigation-nav-link--playground'],
        ['Navbar', 'navigation-navbar--playground'],
        ['Sidebar Nav', 'navigation-sidebar-nav--playground'],
        ['Tabs', 'navigation-tabs--playground'],
        ['TOC', 'navigation-toc--playground'],
      ],
    },
    {
      heading: 'Data display',
      links: [
        ['Accordion', 'data-display-accordion--playground'],
        ['Avatar', 'data-display-avatar--playground'],
        ['Badge', 'data-display-badge--playground'],
        ['Card', 'data-display-card--playground'],
        ['Chip', 'data-display-chip--playground'],
        ['Code Block', 'data-display-code-block--playground'],
      ],
    },
    {
      heading: 'Layout',
      links: [
        ['Container', 'layout-container--playground'],
        ['Divider', 'layout-divider--playground'],
        ['Splitter', 'layout-splitter--playground'],
      ],
    },
    { heading: 'Primitives', links: [['Icon', 'primitives-icon--playground']] },
  ];

/** Spec table 2.1, last row: the Foundations stories linked from the docs section. */
const FOUNDATIONS_LINKS: ReadonlyArray<[string, string]> = [
  ['Design tokens', 'foundations-design-tokens--color-tokens'],
  ['Typography', 'foundations-typography--typography-scale'],
  ['Borders', 'foundations-borders--border-scale'],
  ['Constants', 'foundations-constants--core-scales'],
  ['Interactions', 'foundations-interactions--interaction-states'],
  ['Responsive', 'foundations-responsive--breakpoint-catalogue'],
];

const DOC_PATHS = [
  'README.md',
  'docs/THEMING.md',
  'docs/ACCESSIBILITY.md',
  'docs/TESTING.md',
  'docs/COMPONENT_CONVENTIONS.md',
  'docs/COMPONENT_CATALOG.md',
  'docs/EVENTS.md',
  'docs/ICONS.md',
  'docs/ROADMAP.md',
];

const SCHEME_HINT =
  'Applies to Glass and Minimal. Default is light, System follows your OS, and Dark is always dark.';

interface Appearance {
  name: string;
  /** The `globals` URL parameter. */
  globals: string;
  /** The emulated `prefers-color-scheme`, or null when the globals alone decide. */
  emulated: 'light' | 'dark' | null;
}

/** Spec table 3.1: the four themes by two color schemes. */
const APPEARANCES: Appearance[] = [
  { name: 'default light', globals: 'theme:default', emulated: 'light' },
  { name: 'default dark', globals: 'theme:system', emulated: 'dark' },
  { name: 'dark light', globals: 'theme:dark', emulated: 'light' },
  { name: 'dark dark', globals: 'theme:dark', emulated: 'dark' },
  { name: 'glass light', globals: 'theme:glass;colorScheme:light', emulated: null },
  { name: 'glass dark', globals: 'theme:glass;colorScheme:dark', emulated: null },
  { name: 'minimal light', globals: 'theme:minimal;colorScheme:light', emulated: null },
  { name: 'minimal dark', globals: 'theme:minimal;colorScheme:dark', emulated: null },
];

type ControlHost = HTMLElement & { value?: string; disabled?: boolean; hint?: string };
type CodeBlockHost = HTMLElement & { code?: unknown };
type ButtonHost = HTMLElement & { variant?: string };

declare global {
  interface Window {
    __STORYBOOK_ADDONS_CHANNEL__?: { emit: (event: string, ...args: unknown[]) => void };
  }
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

const packageJson = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')) as {
  version: string;
};

interface IndexEntry {
  id: string;
  type: string;
  title: string;
  name: string;
}

async function readIndex(request: APIRequestContext): Promise<IndexEntry[]> {
  const response = await request.get('/index.json');
  expect(response.ok(), `Could not load Storybook index (HTTP ${response.status()}).`).toBeTruthy();
  const index = (await response.json()) as { entries?: Record<string, IndexEntry> };
  return Object.values(index.entries ?? {});
}

/** Waits until every `au-*` element of the page is defined, then two animation frames. */
async function settle(page: Page | Frame): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll('*'))
            .map((element) => element.localName)
            .filter((tag) => tag.startsWith('au-') && !customElements.get(tag)),
        ),
      POLL,
    )
    .toEqual([]);
  await page.evaluate(
    () =>
      new Promise<void>((resolveFrames) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolveFrames())),
      ),
  );
}

/** Opens the landing story's `iframe.html`, with an optional `globals` URL parameter. */
async function openLanding(
  page: Page,
  request: APIRequestContext,
  globals?: string,
): Promise<void> {
  const url = await resolveStoryUrl(request, TITLE, NAME);
  await page.goto(globals ? `${url}&globals=${globals}` : url);
  await waitForStoryContent(page, ROOT);
}

interface StoryRef {
  title: string;
  name: string;
  id: string;
  ready: string;
}
const LANDING: StoryRef = { title: TITLE, name: NAME, id: STORY_ID, ready: ROOT };
const BUTTON: StoryRef = {
  title: 'Actions/Button',
  name: 'Playground',
  id: 'actions-button--playground',
  ready: 'au-button >> nth=0',
};

/** Opens the Storybook manager on a story. Fails fast, naming the story, when it is not indexed. */
async function openManager(
  page: Page,
  request: APIRequestContext,
  story: StoryRef,
  globals?: string,
): Promise<FrameLocator> {
  await resolveStoryUrl(request, story.title, story.name);
  await page.goto(`/?path=/story/${story.id}${globals ? `&globals=${globals}` : ''}`);
  const preview = page.frameLocator(PREVIEW_FRAME);
  await expect(preview.locator(story.ready)).toBeVisible({ timeout: 15_000 });
  return preview;
}

/** The preview iframe of the manager as a `Frame`, for `evaluate`. */
function previewFrame(page: Page): Frame {
  const frame = page.frames().find((candidate) => candidate.url().includes('iframe.html'));
  if (!frame) throw new Error('The preview iframe is not loaded.');
  return frame;
}

/** The control that has an option with `value="minimal"` (Theme) or `value="light"` (Color scheme). */
const control = (scope: Page | FrameLocator, kind: 'theme' | 'scheme'): Locator =>
  scope.locator('au-segmented-control').filter({
    has: scope.locator(`au-segmented-option[value="${kind === 'theme' ? 'minimal' : 'light'}"]`),
  });

const controlValue = (host: Locator): Promise<string> =>
  host.evaluate((element) => (element as ControlHost).value ?? '');

const htmlAttribute = (frame: Page | Frame, name: string): Promise<string | null> =>
  frame.evaluate((attribute) => document.documentElement.getAttribute(attribute), name);

const canvasOf = (frame: Page | Frame): Promise<string> =>
  frame.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--aurora-color-canvas').trim(),
  );

/** Presses Tab from the document start until focus is on the Theme control. */
async function tabToThemeControl(page: Page): Promise<void> {
  const frame = previewFrame(page);
  // A click on the section heading moves the sequential focus starting point into the preview
  // frame, just before the controls (the component links alone are more than 40 Tab stops).
  await page.frameLocator(PREVIEW_FRAME).locator(`${ROOT} section#themes h2`).click();
  for (let step = 0; step < 40; step += 1) {
    await page.keyboard.press('Tab');
    const onTheme = await frame.evaluate(() => {
      const active = document.activeElement;
      return (
        active?.localName === 'au-segmented-option' &&
        Boolean(active.closest('au-segmented-control')?.querySelector('[value="minimal"]'))
      );
    });
    if (onTheme) return;
  }
  throw new Error('Tab never reached the Theme control.');
}

/** From the focused Theme option, presses ArrowRight until the control's value is `minimal`. */
async function arrowToMinimal(page: Page): Promise<void> {
  const theme = control(page.frameLocator(PREVIEW_FRAME), 'theme');
  for (let step = 0; step < 4 && (await controlValue(theme)) !== 'minimal'; step += 1) {
    const before = await controlValue(theme);
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => controlValue(theme), POLL).not.toBe(before);
  }
  expect(await controlValue(theme)).toBe('minimal');
}

/** Every landing selector that should be a Tab stop, as indices in DOM order under the root. */
interface Stop {
  index: number;
  tag: string;
  isLink: boolean;
  href: string | null;
  outlineStyle: string;
  outlineColor: string;
}

/** The focused element when it is inside the landing root (`null` otherwise), as a `Stop`. */
const activeStop = (page: Page): Promise<Stop | null> =>
  page.evaluate((rootSelector) => {
    const root = document.querySelector(rootSelector);
    const active = document.activeElement;
    if (!root || !active || !root.contains(active)) return null;
    const style = getComputedStyle(active);
    return {
      index: Array.from(root.querySelectorAll('*')).indexOf(active),
      tag: active.localName,
      isLink: active.localName === 'a',
      href: active.getAttribute('href'),
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor,
    };
  }, ROOT);

// ---------------------------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------------------------

test.describe('Given the Storybook preview configuration', () => {
  test('AC-L3 When the colorScheme global is set, Then the preview maps it onto data-aurora-color-scheme as in table 1.1, and leaves a hand-set attribute alone when it is unset', async ({
    page,
    request,
  }) => {
    const button = await resolveStoryUrl(request, BUTTON.title, BUTTON.name);
    const cases: Array<[string, string | null]> = [
      ['theme:glass;colorScheme:dark', 'dark'],
      ['theme:minimal;colorScheme:light', null],
      ['theme:default;colorScheme:dark', null],
      ['theme:system;colorScheme:dark', null],
    ];
    for (const [globals, expected] of cases) {
      await page.goto(`${button}&globals=${globals}`);
      await waitForStoryContent(page, 'au-button >> nth=0');
      await expect.poll(() => htmlAttribute(page, 'data-aurora-color-scheme'), POLL).toBe(expected);
    }

    // Row 1: no colorScheme global. An attribute written by hand survives a theme change that is
    // made from the manager, because the decorator does not touch it.
    await openManager(page, request, BUTTON, 'theme:glass');
    const frame = previewFrame(page);
    await frame.evaluate(() =>
      document.documentElement.setAttribute('data-aurora-color-scheme', 'dark'),
    );
    await page.evaluate(() =>
      window.__STORYBOOK_ADDONS_CHANNEL__?.emit('updateGlobals', {
        globals: { theme: 'minimal' },
        options: { target: 'storybook-preview-iframe' },
      }),
    );
    await expect.poll(() => htmlAttribute(frame, 'data-aurora-theme'), POLL).toBe('minimal');
    expect(await htmlAttribute(frame, 'data-aurora-color-scheme')).toBe('dark');
  });

  test('AC-L4 When /index.json is read, Then introduction--introduction is the Introduction story and the only story of its title', async ({
    request,
  }) => {
    const entries = await readIndex(request);
    const entry = entries.find((candidate) => candidate.id === STORY_ID);
    expect(entry, `${STORY_ID} is indexed`).toBeDefined();
    expect(entry).toMatchObject({ type: 'story', title: TITLE, name: NAME });
    expect(await listStoryNames(request, TITLE)).toEqual([NAME]);
  });

  test('AC-L5 When the manager opens with no path, Then it settles on the landing and the sidebar starts with Introduction, then Foundations', async ({
    page,
    request,
  }) => {
    await resolveStoryUrl(request, TITLE, NAME);
    await page.goto('/');
    await expect(page).toHaveURL(/[?&]path=(\/|%2F)story(\/|%2F)introduction--introduction(&|$)/, {
      timeout: 15_000,
    });
    const items = page.locator('#storybook-explorer-tree [data-item-id]');
    await expect(items.first()).toBeVisible({ timeout: 15_000 });
    const ids = await items.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute('data-item-id')),
    );
    expect(ids[0]).toBe(STORY_ID);
    expect(ids[1]).toBe('foundations');
  });
});

// ---------------------------------------------------------------------------------------------
// Content and structure
// ---------------------------------------------------------------------------------------------

test.describe('Given the landing page content', () => {
  test('AC-L7 When the headings are read, Then there is one h1, the seven h2 in order, each in a section labelled by it, and no level is skipped', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const headings = await page.evaluate((rootSelector) => {
      const root = document.querySelector(rootSelector);
      return Array.from(root?.querySelectorAll('h1, h2, h3, h4, h5, h6') ?? []).map((heading) => ({
        level: Number(heading.localName.slice(1)),
        text: (heading.textContent ?? '').trim(),
        id: heading.id,
        labelledBy: heading.closest('section')?.getAttribute('aria-labelledby') ?? null,
      }));
    }, ROOT);

    expect(headings.filter(({ level }) => level === 1).map(({ text }) => text)).toEqual(['Aurora']);
    const h2s = headings.filter(({ level }) => level === 2);
    expect(h2s.map(({ text }) => text)).toEqual(SECTIONS.map(({ heading }) => heading));
    for (const heading of h2s) {
      expect(heading.id, `the h2 "${heading.text}" has an id`).not.toBe('');
      expect(heading.labelledBy, `the section of "${heading.text}" is labelled by it`).toBe(
        heading.id,
      );
    }
    let previous = 0;
    for (const { level, text } of headings) {
      expect(level, `heading "${text}" does not skip a level`).toBeLessThanOrEqual(previous + 1);
      previous = level;
    }
  });

  test('AC-L8 When the landmarks are read, Then there is one main and one navigation "On this page" linking the seven sections, and the first Tab lands on its first link', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('navigation')).toHaveCount(1);
    const nav = page.getByRole('navigation', { name: 'On this page' });
    await expect(nav).toHaveCount(1);
    const links = nav.getByRole('link');
    await expect(links).toHaveCount(SECTIONS.length);
    expect(
      await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href'))),
    ).toEqual(SECTIONS.map(({ id }) => `#${id}`));

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
  });

  test('AC-L9 When the install section is read, Then it says the package is not published yet and its code blocks hold the install, import and markup lines', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const install = page.locator('section#install');
    await expect(install).toContainText(/not published yet/i);
    const blocks = install.locator('au-code-block');
    await expect(blocks).toHaveCount(3);
    const code = (
      await blocks.evaluateAll((nodes) => nodes.map((node) => String((node as CodeBlockHost).code)))
    ).join('\n');
    for (const line of [
      'npm install @re-code/aurora',
      "import '@re-code/aurora/styles.css'",
      "import '@re-code/aurora/themes/glass.css'",
      "import '@re-code/aurora/actions/au-button'",
      '<au-button variant="primary">Save</au-button>',
    ]) {
      expect(code, `a code block contains ${line}`).toContain(line);
    }
  });

  test('AC-L11 When the components section is read, Then its h3 groups and links are exactly table 2.1, and the docs paths are code, not links', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const groups = await page.evaluate(() => {
      const section = document.querySelector('section#components');
      const result: Array<{ heading: string; links: Array<[string, string]> }> = [];
      for (const node of Array.from(section?.querySelectorAll('h3, a') ?? [])) {
        if (node.localName === 'h3') {
          result.push({ heading: (node.textContent ?? '').trim(), links: [] });
        } else if (result.length > 0) {
          const href = node.getAttribute('href') ?? '';
          result
            .at(-1)
            ?.links.push([
              (node.textContent ?? '').trim(),
              href.slice(href.indexOf('?path=/story/') + '?path=/story/'.length),
            ]);
        }
      }
      return result;
    });
    expect(groups.map(({ heading }) => heading)).toEqual(
      COMPONENT_GROUPS.map(({ heading }) => heading),
    );
    expect(groups).toEqual(
      COMPONENT_GROUPS.map(({ heading, links }) => ({
        heading,
        links: links.map((link) => [...link]),
      })),
    );

    // The second half of AC-L16: repository paths are `code`, never links.
    const docs = page.locator('section#docs');
    for (const path of DOC_PATHS) {
      const code = docs.locator('code', { hasText: new RegExp(`^${path.replace('.', '\\.')}$`) });
      await expect(code, `${path} is rendered as code`).toHaveCount(1);
      expect(
        await code.evaluate((element) => ({
          inLink: element.closest('a') !== null,
          siblingLinks: element.parentElement?.querySelectorAll('a').length ?? 0,
        })),
        `${path} is not a link`,
      ).toEqual({ inLink: false, siblingLinks: 0 });
    }
    // The Foundations stories are real links (table 2.1, last row).
    const foundations = await docs
      .locator('a[href*="?path=/story/"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => [
          (node.textContent ?? '').trim(),
          (node.getAttribute('href') ?? '').replace('./?path=/story/', ''),
        ]),
      );
    expect(foundations).toEqual(FOUNDATIONS_LINKS.map((link) => [...link]));
  });

  test('AC-L12 When the story links are read, Then each is ./?path=/story/<id> with target _top to an indexed story, and every component title has exactly one link to its Playground', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const entries = await readIndex(request);
    const storyIds = new Set(entries.filter(({ type }) => type === 'story').map(({ id }) => id));
    const links = await page.locator(`${ROOT} a[href*="?path=/story/"]`).evaluateAll((nodes) =>
      nodes.map((node) => ({
        href: node.getAttribute('href') ?? '',
        target: node.getAttribute('target'),
      })),
    );
    expect(links.length).toBeGreaterThan(0);
    for (const { href, target } of links) {
      expect(href, 'href form').toMatch(/^\.\/\?path=\/story\/[\w-]+$/);
      expect(target, `target of ${href}`).toBe('_top');
      expect(storyIds, `${href} is an indexed story`).toContain(
        href.replace('./?path=/story/', ''),
      );
    }

    const titles = [
      ...new Set(
        entries
          .filter(({ type }) => type === 'story')
          .map(({ title }) => title)
          .filter((title) => title !== TITLE && !title.startsWith('Foundations/')),
      ),
    ];
    expect(titles.length).toBeGreaterThan(0);
    for (const title of titles) {
      const playground = entries.find(
        (entry) => entry.type === 'story' && entry.title === title && entry.name === 'Playground',
      );
      expect(playground, `${title} has a Playground story`).toBeDefined();
      expect(
        links.filter(({ href }) => href === `./?path=/story/${playground?.id}`),
        `exactly one link to the ${title} Playground`,
      ).toHaveLength(1);
    }
  });

  test('AC-L13 When the Button link is clicked in the manager, Then the top-level URL and the preview move to the Button Playground', async ({
    page,
    request,
  }) => {
    const preview = await openManager(page, request, LANDING);
    await preview
      .locator('section#components')
      .getByRole('link', { name: 'Button', exact: true })
      .click();
    await expect(page).toHaveURL(/path=(\/|%2F)story(\/|%2F)actions-button--playground/);
    await expect
      .poll(
        () => page.frames().some((frame) => frame.url().includes('id=actions-button--playground')),
        POLL,
      )
      .toBe(true);
    await expect(page.frameLocator(PREVIEW_FRAME).locator(ROOT)).toHaveCount(0);
    await expect(page.frameLocator(PREVIEW_FRAME).locator('au-button').first()).toBeVisible();
  });

  test('AC-L14 When the principles section is read, Then its h3 texts are Accessibility, Test-driven and Reduced motion', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    await expect(page.locator('section#principles h3')).toHaveText([
      'Accessibility',
      'Test-driven',
      'Reduced motion',
    ]);
  });

  test('AC-L15 When the status section is read, Then it shows the package version, "not published yet" and Phase 6', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const status = page.locator('section#status');
    await expect(status).toContainText(packageJson.version);
    await expect(status).toContainText('not published yet');
    await expect(status).toContainText('Phase 6');
  });
});

// ---------------------------------------------------------------------------------------------
// Themes and the live demo
// ---------------------------------------------------------------------------------------------

test.describe('Given the themes section', () => {
  test('AC-L17 When it has rendered, Then it holds the live demo components, and every au-* element of the page is defined and has a shadow root', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const themes = page.locator('section#themes');
    await expect(themes.locator('au-card')).toHaveCount(1);
    await expect(themes.locator('au-button')).toHaveCount(4);
    expect(
      (
        await themes
          .locator('au-button')
          .evaluateAll((nodes) =>
            nodes.map((node) => (node as ButtonHost).variant ?? node.getAttribute('variant')),
          )
      ).sort(),
    ).toEqual(['danger', 'outline', 'primary', 'secondary']);
    await expect(themes.locator('au-badge')).toHaveCount(1);
    await expect(themes.locator('au-chip')).toHaveCount(2);
    await expect(themes.locator('au-chip[selectable]')).toHaveCount(1);
    await expect(themes.locator('au-switch')).toHaveCount(1);
    await expect(themes.locator('au-alert')).toHaveCount(1);

    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Array.from(document.querySelectorAll('*'))
              .filter((element) => element.localName.startsWith('au-'))
              .filter((element) => !customElements.get(element.localName) || !element.shadowRoot)
              .map((element) => element.localName),
          ),
        POLL,
      )
      .toEqual([]);
  });

  test('AC-L18 When the page loads with theme:glass or theme:system, Then the Theme control shows glass, or no value and the follows-the-system text', async ({
    page,
    request,
  }) => {
    await openLanding(page, request, 'theme:glass');
    await settle(page);
    await expect.poll(() => controlValue(control(page, 'theme')), POLL).toBe('glass');

    await openLanding(page, request, 'theme:system');
    await settle(page);
    await expect.poll(() => controlValue(control(page, 'theme')), POLL).toBe('');
    await expect(page.getByText(/follows the system preference/i)).toBeVisible();
  });

  test('AC-L19 When ArrowRight selects Minimal on the focused Theme control, Then the preview theme and the top-level URL globals change', async ({
    page,
    request,
  }) => {
    await openManager(page, request, LANDING);
    await tabToThemeControl(page);
    await arrowToMinimal(page);
    await expect
      .poll(() => htmlAttribute(previewFrame(page), 'data-aurora-theme'), POLL)
      .toBe('minimal');
    await expect(page).toHaveURL(/globals=theme(:|%3A)minimal/);
  });

  test('AC-L20 When Minimal was selected by keyboard, Then focus stays on the Minimal option and the control keeps one tab stop', async ({
    page,
    request,
  }) => {
    await openManager(page, request, LANDING);
    await tabToThemeControl(page);
    await arrowToMinimal(page);
    const frame = previewFrame(page);
    await expect.poll(() => htmlAttribute(frame, 'data-aurora-theme'), POLL).toBe('minimal');
    await settle(frame);
    expect(
      await frame.evaluate(() => {
        const active = document.activeElement;
        return { tag: active?.localName, value: active?.getAttribute('value') };
      }),
    ).toEqual({ tag: 'au-segmented-option', value: 'minimal' });
    await expect(
      control(page.frameLocator(PREVIEW_FRAME), 'theme').locator(
        'au-segmented-option[tabindex="0"]',
      ),
    ).toHaveCount(1);
  });

  test('AC-L21 When Dark and then Light are selected in the Color scheme control under Glass, Then the attribute and the canvas follow', async ({
    page,
    request,
  }) => {
    const preview = await openManager(page, request, LANDING, 'theme:glass');
    const frame = previewFrame(page);
    await settle(frame);
    const light = await canvasOf(frame);
    expect(await htmlAttribute(frame, 'data-aurora-color-scheme')).toBeNull();

    await control(preview, 'scheme').locator('au-segmented-option[value="dark"]').click();
    await expect.poll(() => htmlAttribute(frame, 'data-aurora-color-scheme'), POLL).toBe('dark');
    await expect.poll(() => canvasOf(frame), POLL).not.toBe(light);

    await control(preview, 'scheme').locator('au-segmented-option[value="light"]').click();
    await expect.poll(() => htmlAttribute(frame, 'data-aurora-color-scheme'), POLL).toBeNull();
    await expect.poll(() => canvasOf(frame), POLL).toBe(light);
  });

  test('AC-L22 When each theme is loaded, Then the Color scheme control is disabled with its hint for default, dark and system, and enabled for glass and minimal', async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    for (const [theme, disabled] of [
      ['default', true],
      ['dark', true],
      ['system', true],
      ['glass', false],
      ['minimal', false],
    ] as const) {
      await openLanding(page, request, `theme:${theme}`);
      await settle(page);
      const scheme = control(page, 'scheme');
      await expect
        .poll(() => scheme.evaluate((element) => Boolean((element as ControlHost).disabled)), POLL)
        .toBe(disabled);
      if (disabled) {
        expect(
          await scheme.evaluate((element) => (element as ControlHost).hint),
          `the hint under theme:${theme}`,
        ).toBe(SCHEME_HINT);
      }
    }
  });

  for (const appearance of APPEARANCES) {
    test.describe(`Given the ${appearance.name} appearance`, () => {
      if (appearance.emulated) test.use({ colorScheme: appearance.emulated });

      test(`AC-L23 ${appearance.name}: When the landing root is read, Then its background and text color are the canvas and text tokens`, async ({
        page,
        request,
      }) => {
        await openLanding(page, request, appearance.globals);
        await settle(page);
        const root = await page.evaluate((rootSelector) => {
          const style = getComputedStyle(document.querySelector(rootSelector) as Element);
          return { background: style.backgroundColor, color: style.color };
        }, ROOT);
        expect(root.background).toBe(await probe(page, 'background', 'var(--aurora-color-canvas)'));
        expect(root.color).toBe(await probe(page, 'color', 'var(--aurora-color-text)'));
      });

      test(`AC-L24 ${appearance.name}: When axe runs with the WCAG A and AA tags, Then there are no violations of any impact`, async ({
        page,
        request,
      }) => {
        await openLanding(page, request, appearance.globals);
        await settle(page);
        const results = await analyze(new AxeBuilder({ page }).withTags(WCAG_TAGS));
        expect(results.violations).toEqual([]);
      });
    });
  }
});

// ---------------------------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------------------------

test.describe('Given the landing as a keyboard target', () => {
  test('AC-L25 When Tab is pressed from the document start, Then focus visits every link, copy button, control and demo component once in DOM order, shows the focus ring on links, and leaves the page', async ({
    page,
    request,
  }) => {
    // Glass enables the Color scheme control, so both controls are tab stops.
    await openLanding(page, request, 'theme:glass');
    await settle(page);
    const expected = await page.evaluate((rootSelector) => {
      const root = document.querySelector(rootSelector) as Element;
      const all = Array.from(root.querySelectorAll('*'));
      return Array.from(
        root.querySelectorAll(
          'a[href], au-code-block, au-button, au-switch, au-chip[selectable], au-segmented-option[tabindex="0"]',
        ),
      ).map((element) => all.indexOf(element));
    }, ROOT);
    expect(expected.length, 'the page has focusable content').toBeGreaterThan(40);
    const ring = await probe(page, 'border', 'var(--aurora-focus-ring-color)');

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const visits: Stop[] = [];
    let left = false;
    for (let step = 0; step < expected.length + 15; step += 1) {
      await page.keyboard.press('Tab');
      const stop = await activeStop(page);
      // Focus left the content, or wrapped round to an earlier element: it is not trapped.
      if (!stop || (visits.length > 0 && stop.index < (visits.at(-1) as Stop).index)) {
        left = true;
        break;
      }
      visits.push(stop);
    }

    expect(left, 'focus leaves the page content after the last focusable element').toBe(true);
    visits.forEach((stop, position) => {
      if (position > 0) {
        expect(stop.index, `${stop.tag} is not focused twice in a row`).not.toBe(
          (visits[position - 1] as Stop).index,
        );
      }
    });
    expect(visits.map(({ index }) => index)).toEqual(
      [...new Set(visits.map(({ index }) => index))].sort((a, b) => a - b),
    );
    expect(visits.map(({ index }) => index)).toEqual(expect.arrayContaining(expected));
    expect(visits[0]?.href, 'the first stop is a nav link').toMatch(/^#/);
    for (const stop of visits.filter(({ isLink }) => isLink)) {
      expect(stop.outlineStyle, `outline of ${stop.href}`).toBe('solid');
      expect(stop.outlineColor, `outline color of ${stop.href}`).toBe(ring);
    }
  });

  test.describe('Given forced colors', () => {
    test.use({ forcedColors: 'active' });

    test('AC-L26 When axe runs and the first link is focused by Tab, Then there are no violations and the outline color is Highlight', async ({
      page,
      request,
    }) => {
      await openLanding(page, request);
      await settle(page);
      const results = await analyze(new AxeBuilder({ page }).withTags(WCAG_TAGS));
      expect(results.violations).toEqual([]);

      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.keyboard.press('Tab');
      const stop = await activeStop(page);
      expect(stop?.isLink, 'the first Tab stop is a landing link').toBe(true);
      const highlight = await page.evaluate(() => {
        const reference = document.createElement('div');
        reference.style.cssText = 'outline: 2px solid; outline-color: Highlight';
        document.body.append(reference);
        const color = getComputedStyle(reference).outlineColor;
        reference.remove();
        return color;
      });
      expect(stop?.outlineColor).toBe(highlight);
    });
  });

  test.describe('Given reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('AC-L27 When every light-DOM element of the landing is read, Then no animation runs and every transition duration is 0s', async ({
      page,
      request,
    }) => {
      await openLanding(page, request);
      await settle(page);
      const offenders = await page.evaluate((rootSelector) => {
        const root = document.querySelector(rootSelector) as Element;
        return [root, ...Array.from(root.querySelectorAll('*'))]
          .map((element) => {
            const style = getComputedStyle(element);
            return {
              element:
                element.localName + (element.className ? `.${String(element.className)}` : ''),
              animation: style.animationName,
              durations: style.transitionDuration.split(',').map((value) => value.trim()),
            };
          })
          .filter(
            ({ animation, durations }) =>
              animation !== 'none' || durations.some((value) => value !== '0s'),
          );
      }, ROOT);
      expect(offenders).toEqual([]);
    });
  });

  test('AC-L28 When the landing links outside the nav are read at rest, Then each is underlined', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const lines = await page.evaluate((rootSelector) => {
      const root = document.querySelector(rootSelector) as Element;
      return Array.from(root.querySelectorAll('a'))
        .filter((link) => !link.closest('nav'))
        .map((link) => ({
          link: link.getAttribute('href'),
          line: getComputedStyle(link).textDecorationLine,
        }));
    }, ROOT);
    expect(lines.length, 'the landing has links outside the nav').toBeGreaterThan(30);
    expect(lines.filter(({ line }) => !line.includes('underline'))).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Responsive and network
// ---------------------------------------------------------------------------------------------

test.describe('Given the landing at three viewport widths', () => {
  const widths = [320, 768, 1280];
  const layouts = [
    { name: 'default', globals: 'theme:default' },
    { name: 'glass dark', globals: 'theme:glass;colorScheme:dark' },
  ];

  for (const { name, globals } of layouts) {
    for (const width of widths) {
      test(`AC-L30 ${name} at ${width}px: When the landing has rendered, Then nothing overflows the viewport`, async ({
        page,
        request,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await openLanding(page, request, globals);
        await settle(page);
        const layout = await page.evaluate(
          ([rootSelector, viewportWidth]) => {
            const root = document.querySelector(rootSelector as string) as Element;
            const overflowing = [root, ...Array.from(root.querySelectorAll('*'))]
              // Half a pixel absorbs sub-pixel layout; a real overflow is wider.
              .filter(
                (element) =>
                  element.getBoundingClientRect().right > (viewportWidth as number) + 0.5,
              )
              .map(
                (element) =>
                  element.localName + (element.className ? `.${String(element.className)}` : ''),
              );
            return {
              scrollWidth: document.documentElement.scrollWidth,
              clientWidth: document.documentElement.clientWidth,
              overflowing,
            };
          },
          [ROOT, width] as const,
        );
        expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth);
        expect(layout.overflowing).toEqual([]);
      });
    }
  }

  test('AC-L31 When the component map grid is read, Then it has one track at 320px and at least three at 1280px', async ({
    page,
    request,
  }) => {
    const tracks = (): Promise<{ display: string; count: number }> =>
      page.evaluate(() => {
        const headings = Array.from(document.querySelectorAll('section#components h3'));
        // The grid is the lowest element that contains all the group headings.
        let grid: Element | null = headings[0]?.parentElement ?? null;
        while (grid && !headings.every((heading) => grid?.contains(heading)))
          grid = grid.parentElement;
        const style = grid ? getComputedStyle(grid) : null;
        return {
          display: style?.display ?? 'none',
          count: style?.gridTemplateColumns.split(' ').filter(Boolean).length ?? 0,
        };
      });

    await page.setViewportSize({ width: 320, height: 800 });
    await openLanding(page, request);
    await settle(page);
    expect(await tracks()).toEqual({ display: 'grid', count: 1 });

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(async () => (await tracks()).count, POLL).toBeGreaterThanOrEqual(3);
  });

  test('AC-L32 When the page loads, Then every request goes to the Storybook server or the Google font hosts', async ({
    page,
    request,
    baseURL,
  }) => {
    const url = await resolveStoryUrl(request, TITLE, NAME);
    const requested: string[] = [];
    page.on('request', (message) => requested.push(message.url()));
    await page.goto(url);
    await waitForStoryContent(page, ROOT);
    await page.waitForLoadState('networkidle');

    // The Storybook server is the configured baseURL (127.0.0.1:6106 in playwright.config.ts).
    const server = new URL(baseURL ?? 'http://127.0.0.1:6106').host;
    const allowed = new Set([server, 'fonts.googleapis.com', 'fonts.gstatic.com']);
    const remote = requested.filter((entry) => /^https?:|^wss?:/.test(entry));
    expect(remote.length).toBeGreaterThan(0);
    expect(remote.filter((entry) => !allowed.has(new URL(entry).host))).toEqual([]);
  });
});
