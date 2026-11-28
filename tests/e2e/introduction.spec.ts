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
import { focusByKeyboard, locationHash } from './helpers/button';
import { grantClipboard, readClipboard } from './helpers/clipboard';
import { analyze, probe } from './helpers/navigation';
import { boxOf } from './helpers/overlay';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

/**
 * Storybook landing page (docs/specs/storybook-landing.md and its v2 amendment,
 * docs/specs/storybook-landing-v2.md): AC-L3 to AC-L5, L7 to L9, L11 to L15, L17 to L28 and
 * L30 to L32 (v1, several modified by v2), and AC-L37 to L61 (v2). AC-L1, L2, L6, L10, L16, L29
 * and L33 to L36 are source tests in tests/foundations/introduction.unit.ts.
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

/** v2 D-L17: the page has six sections. */
const SECTIONS = [
  { id: 'themes', heading: 'Themes' },
  { id: 'components', heading: 'Components' },
  { id: 'install', heading: 'Install' },
  { id: 'principles', heading: 'Principles' },
  { id: 'status', heading: 'Project status' },
  { id: 'docs', heading: 'Documentation' },
] as const;

const HERO = 'header.aurora-introduction__hero';
const COPY = `${HERO} .aurora-introduction__copy`;
const SHOWCASE = 'figure#showcase';
const PANEL = '.aurora-introduction__panel';
const LEDE = 'Themeable, framework-agnostic Web Components, built with Stencil.';
const SUB_LEDE =
  'Semantic CSS custom properties are the theming contract, so a theme changes values, never component code. Composition comes first.';
const FIGCAPTION = 'Live preview. Real Aurora components in the active theme.';

/** Spec table 2.5: the icon and the description of each domain of the component map. */
const DOMAIN_DETAILS: Record<string, { icon: string; description: string }> = {
  Actions: { icon: 'mouse-pointer-click', description: 'Trigger an action or a navigation.' },
  Forms: {
    icon: 'text-cursor-input',
    description: 'Form-associated controls with labels, hints and validation.',
  },
  Feedback: { icon: 'bell', description: 'Status messages, inline or as toasts.' },
  Overlays: {
    icon: 'layers',
    description: 'Content above the page: dialogs, menus, popovers and tooltips.',
  },
  Navigation: { icon: 'compass', description: 'Move between pages and sections.' },
  'Data display': { icon: 'layout-grid', description: 'Present content and data.' },
  Layout: { icon: 'columns-2', description: 'Structure and divide the page.' },
  Primitives: { icon: 'shapes', description: 'Building blocks the other components use.' },
};

/** Spec tables 2.5 and 2.7: the theme cards. */
const THEME_CARDS = [
  { heading: 'Default', value: 'default', icon: 'sun', sentence: 'Neutral and flat.' },
  {
    heading: 'Dark',
    value: 'dark',
    icon: 'moon',
    sentence:
      'Depth on a dark canvas: shadows that show, a top sheen on raised surfaces and a soft glow at the top of the canvas.',
  },
  {
    heading: 'Glass',
    value: 'glass',
    icon: 'sparkles',
    sentence:
      'Translucent surfaces over a colorful canvas: three soft color blobs, a 24px blur with saturation, a bright edge on every surface.',
  },
  {
    heading: 'Minimal',
    value: 'minimal',
    icon: 'type',
    sentence:
      'Ink on paper: square corners, an ink border, a canvas apart from the surface, no shadows and no blur.',
  },
] as const;

const PRINCIPLE_ICONS = [
  ['Accessibility', 'accessibility'],
  ['Test-driven', 'flask-conical'],
  ['Reduced motion', 'timer-off'],
] as const;

/** Spec table 2.6: the install tabs, in order. */
const INSTALL_TABS = [
  ['npm', 'npm install @re-code/aurora'],
  ['pnpm', 'pnpm add @re-code/aurora'],
  ['yarn', 'yarn add @re-code/aurora'],
  ['bun', 'bun add @re-code/aurora'],
] as const;

/** Spec section 2.4, row 5: the status timeline. */
const MILESTONES = [
  ['Phase 5 component rollout', 'success', 'Shipped'],
  ['Phase 6 release readiness', 'warning', 'Open'],
  ['First release', 'success', 'Published'],
] as const;

/** The ten Tab stops of the showcase, after its controls (spec 2.3). */
const SHOWCASE_STOPS = [
  'tab:Overview',
  'panel:overview',
  'switch:Notifications',
  'slider:Volume',
  'segmented:View',
  'chip:Design',
  'button:Deploy',
  'button:Preview',
  'button:Share',
  'button:Delete',
];

const storyHref = (id: string): string => `./?path=/story/${id}`;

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
        ['Progress', 'feedback-progress--playground'],
        ['Skeleton', 'feedback-skeleton--playground'],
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
        ['Kbd', 'data-display-kbd--playground'],
        ['List', 'data-display-list--playground'],
        ['Stat', 'data-display-stat--playground'],
        ['Table', 'data-display-table--playground'],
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

/** The Theme or Color scheme control, found by its label (the page has exactly one of each). */
const control = (scope: Page | FrameLocator, kind: 'theme' | 'scheme'): Locator =>
  scope.locator(`au-segmented-control[label="${kind === 'theme' ? 'Theme' : 'Color scheme'}"]`);

const controlValue = (host: Locator): Promise<string> =>
  host.evaluate((element) => (element as ControlHost).value ?? '');

const htmlAttribute = (frame: Page | Frame, name: string): Promise<string | null> =>
  frame.evaluate((attribute) => document.documentElement.getAttribute(attribute), name);

const canvasOf = (frame: Page | Frame): Promise<string> =>
  frame.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--aurora-color-canvas').trim(),
  );

/** The `h1` of the hero: a click on it puts the sequential focus starting point before the hero actions. */
const heroTitle = (scope: Page | FrameLocator): Locator => scope.locator(`${ROOT} ${HERO} h1`);

/** Presses Tab until the focused element has the token (`StopRef.token`), at most `limit` times. */
async function tabUntil(
  page: Page,
  target: Page | Frame,
  token: string,
  limit = 60,
): Promise<void> {
  for (let step = 0; step < limit; step += 1) {
    await page.keyboard.press('Tab');
    if ((await activeStop(target))?.token === token) return;
  }
  throw new Error(`Tab never reached ${token}.`);
}

/** The install tabs are interactive once the selected tab is the roving tab stop. */
const installTabsReady = (page: Page): Promise<void> =>
  expect(page.locator('section#install au-tab[value="npm"]')).toHaveAttribute('tabindex', '0');

/** In the manager: Tab from the hero title until focus is on the Theme control. */
async function tabToThemeControl(page: Page): Promise<void> {
  await heroTitle(page.frameLocator(PREVIEW_FRAME)).click();
  await tabUntil(page, previewFrame(page), 'segmented:Theme');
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

/**
 * The focused element when it is inside the landing root (`null` otherwise), described the way a
 * user perceives it. `token` names the stop (`link:#themes`, `button:Install`, `segmented:Theme`,
 * `tab:npm`, `panel:overview`, `switch:<label>`, `slider:<label>`, `chip:<text>`, `copy:<label>` and
 * `scroll:<label>` for the two stops inside an `au-code-block`), so a copy button and its scroll
 * region, which share one host, are told apart.
 */
interface Stop {
  token: string;
  /** The index of the host among the root's descendants, for the DOM-order check. */
  index: number;
  isLink: boolean;
  href: string | null;
  scrollable: boolean;
  inShowcase: boolean;
  outlineStyle: string;
  outlineColor: string;
}

const activeStop = (page: Page | Frame): Promise<Stop | null> =>
  page.evaluate(
    ([rootSelector, showcaseSelector]) => {
      const root = document.querySelector(rootSelector as string);
      const host = document.activeElement;
      if (!root || !host || !root.contains(host)) return null;
      let leaf: Element = host;
      while (leaf.shadowRoot?.activeElement) leaf = leaf.shadowRoot.activeElement;
      const text = (host.textContent ?? '').replace(/\s+/g, ' ').trim();
      const label = host.getAttribute('label') ?? '';
      const tag = host.localName;
      let token: string;
      if (tag === 'a') token = `link:${host.getAttribute('href')}`;
      else if (tag === 'au-button') token = `button:${text}`;
      else if (tag === 'au-segmented-option')
        token = `segmented:${host.closest('au-segmented-control')?.getAttribute('label')}`;
      else if (tag === 'au-tab') token = `tab:${text}`;
      else if (tag === 'au-tab-panel') token = `panel:${host.getAttribute('value')}`;
      else if (tag === 'au-switch' || tag === 'au-slider') token = `${tag.slice(3)}:${label}`;
      else if (tag === 'au-chip') token = `chip:${text}`;
      else if (tag === 'au-code-block')
        token = `${leaf.localName === 'button' ? 'copy' : 'scroll'}:${label}`;
      else token = `other:${tag}`;
      const style = getComputedStyle(host);
      return {
        token,
        index: Array.from(root.querySelectorAll('*')).indexOf(host),
        isLink: tag === 'a',
        href: host.getAttribute('href'),
        scrollable: host.hasAttribute('scrollable'),
        inShowcase: host.closest(showcaseSelector as string) !== null,
        outlineStyle: style.outlineStyle,
        outlineColor: style.outlineColor,
      };
    },
    [ROOT, SHOWCASE],
  );

/** Computed `background-image` of the root and of a probe styled with the same expression. */
const canvasImages = (page: Page | Frame): Promise<{ root: string; probe: string }> =>
  page.evaluate((rootSelector) => {
    const root = document.querySelector(rootSelector) as Element;
    const reference = document.createElement('div');
    reference.style.cssText = 'background-image: var(--aurora-effect-canvas)';
    document.body.append(reference);
    const result = {
      root: getComputedStyle(root).backgroundImage,
      probe: getComputedStyle(reference).backgroundImage,
    };
    reference.remove();
    return result;
  }, ROOT);

/** The text of the showcase alert, whitespace collapsed. */
const alertText = (page: Page | Frame): Promise<string> =>
  page.evaluate(
    (selector) =>
      (document.querySelector(`${selector} au-alert`)?.textContent ?? '')
        .replace(/\s+/g, ' ')
        .trim(),
    SHOWCASE,
  );

/** The theme cards: heading, whole text and the number of `Active` badges. */
const themeCards = (page: Page | Frame) =>
  page.evaluate(
    ([sectionSelector, panelSelector]) =>
      Array.from(document.querySelectorAll(`${sectionSelector} ${panelSelector}`)).map((panel) => ({
        heading: (panel.querySelector('h3')?.textContent ?? '').trim(),
        text: (panel.textContent ?? '').replace(/\s+/g, ' '),
        active: Array.from(panel.querySelectorAll('au-badge')).filter(
          (badge) => (badge.textContent ?? '').trim() === 'Active',
        ).length,
      })),
    ['section#themes', PANEL],
  );

/** AC-L30: no horizontal overflow of the document and no element beyond the viewport. */
async function expectNoOverflow(page: Page, width: number): Promise<void> {
  const layout = await page.evaluate(
    ([rootSelector, viewportWidth]) => {
      const root = document.querySelector(rootSelector as string) as Element;
      const overflowing = [root, ...Array.from(root.querySelectorAll('*'))]
        // Half a pixel absorbs sub-pixel layout; a real overflow is wider.
        .filter(
          (element) => element.getBoundingClientRect().right > (viewportWidth as number) + 0.5,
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
}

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
  test('AC-L7 When the headings are read, Then there is one h1 in the hero, the six h2 in order, each in a section labelled by it, and no level is skipped', async ({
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
        inHero: heading.closest('header.aurora-introduction__hero') !== null,
      }));
    }, ROOT);

    const h1s = headings.filter(({ level }) => level === 1);
    expect(h1s.map(({ text }) => text)).toEqual(['Aurora']);
    expect(h1s[0]?.inHero, 'the h1 is inside header.aurora-introduction__hero').toBe(true);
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

  test('AC-L8 When the landmarks are read, Then there is one main and one navigation "On this page" linking the six sections, and the first Tab lands on its first link', async ({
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
    expect(
      await links.evaluateAll((nodes) => nodes.map((node) => (node.textContent ?? '').trim())),
    ).toEqual(SECTIONS.map(({ heading }) => heading));

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
  });

  test('AC-L9 When the install section is read, Then it says the package is published on npm and its code blocks hold the four install commands, the import lines and the markup', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const install = page.locator('section#install');
    await expect(install).toContainText(/published on npm/i);
    const blocks = install.locator('au-code-block');
    // Four terminal blocks (one per package manager, in the install tabs), main.ts and index.html.
    await expect(blocks).toHaveCount(INSTALL_TABS.length + 2);
    // `.code` is read from the property, which also works on inactive lazy panels.
    const code = (
      await blocks.evaluateAll((nodes) => nodes.map((node) => String((node as CodeBlockHost).code)))
    ).join('\n');
    for (const line of [
      ...INSTALL_TABS.map(([, command]) => command),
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

  test('AC-L15 When the status section is read, Then it shows the package version, "published on npm" and Phase 6', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const status = page.locator('section#status');
    await expect(status).toContainText(packageJson.version);
    await expect(status).toContainText('published on npm');
    await expect(status).toContainText('Phase 6');
  });
});

// ---------------------------------------------------------------------------------------------
// Hero (v2: AC-L37 to AC-L39)
// ---------------------------------------------------------------------------------------------

test.describe('Given the hero', () => {
  test('AC-L37 When the hero is read, Then it follows the top bar, precedes the first section, and holds the badge, h1, lede, sub-lede and the two actions in order', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const hero = await page.evaluate(
      ({ rootSelector, heroSelector, copySelector, lede, subLede }) => {
        const root = document.querySelector(rootSelector) as Element;
        const header = root.querySelector(heroSelector);
        const bar = root.querySelector('.aurora-introduction__bar');
        const firstSection = root.querySelector('section');
        const follows = (earlier: Element | null, later: Element | null): boolean =>
          Boolean(
            earlier &&
            later &&
            earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING,
          );
        const copy = root.querySelector(copySelector);
        const all = copy ? Array.from(copy.querySelectorAll('*')) : [];
        const text = (element: Element | null | undefined): string =>
          (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
        const at = (element: Element | null | undefined): number =>
          element ? all.indexOf(element) : -1;
        const paragraph = (value: string): Element | undefined =>
          all.find((element) => element.localName === 'p' && text(element) === value);
        const badge = copy?.querySelector('au-badge');
        const title = copy?.querySelector('h1');
        return {
          isHeader: header?.localName === 'header',
          barBeforeHero: follows(bar, header),
          heroBeforeSection: follows(header, firstSection),
          badge: { index: at(badge), text: text(badge), color: badge?.getAttribute('color') },
          title: { index: at(title), text: text(title) },
          lede: at(paragraph(lede)),
          subLede: at(paragraph(subLede)),
          buttons: Array.from(copy?.querySelectorAll('au-button') ?? []).map((button) => ({
            text: text(button),
            variant: button.getAttribute('variant'),
            href: button.getAttribute('href'),
            index: at(button),
          })),
        };
      },
      { rootSelector: ROOT, heroSelector: HERO, copySelector: COPY, lede: LEDE, subLede: SUB_LEDE },
    );

    expect(hero.isHeader, 'the hero is a header element').toBe(true);
    expect(hero.barBeforeHero, 'the hero comes after the top bar').toBe(true);
    expect(hero.heroBeforeSection, 'the hero comes before the first section').toBe(true);
    expect(hero.badge).toMatchObject({ text: 'Pre-release', color: 'info' });
    expect(hero.title.text).toBe('Aurora');
    expect(hero.buttons).toMatchObject([
      { text: 'Browse components', variant: 'primary', href: '#components' },
      { text: 'Install', variant: 'outline', href: '#install' },
    ]);
    const indexes = [
      hero.badge.index,
      hero.title.index,
      hero.lede,
      hero.subLede,
      ...hero.buttons.map(({ index }) => index),
    ];
    expect(
      indexes.every((index) => index >= 0),
      `all hero parts exist: ${indexes}`,
    ).toBe(true);
    expect(indexes, 'the hero parts are in the order of spec 2.2').toEqual(
      [...indexes].sort((a, b) => a - b),
    );
  });

  for (const [text, target] of [
    ['Browse components', '#components'],
    ['Install', '#install'],
  ] as const) {
    test(`AC-L38 When ${text} is focused by Tab and Enter is pressed, Then the hash is ${target} and the top of the section is in the viewport`, async ({
      page,
      request,
    }) => {
      await openLanding(page, request);
      const action = `${COPY} au-button[href="${target}"]`;
      await focusByKeyboard(page, action, 'a');
      expect((await activeStop(page))?.token).toBe(`button:${text}`);
      await page.keyboard.press('Enter');
      await expect.poll(() => locationHash(page), POLL).toBe(target);
      await expect
        .poll(
          () =>
            page.evaluate((id) => {
              const top = document.querySelector(id)?.getBoundingClientRect().top ?? -1;
              return top >= 0 && top < window.innerHeight;
            }, `section${target}`),
          POLL,
        )
        .toBe(true);
    });
  }

  test('AC-L39 When the hero stats are read, Then they count the component links, the domains and the four themes, and each number follows its label in the DOM', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const stats = await page.evaluate(
      ({ rootSelector }) => {
        const root = document.querySelector(rootSelector) as Element;
        const text = (element: Element | null | undefined): string =>
          (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
        const items = Array.from(root.querySelectorAll('dl.aurora-introduction__stats > div')).map(
          (item) => {
            const term = item.querySelector('dt');
            const value = item.querySelector('dd');
            return {
              label: text(term),
              value: text(value),
              ddFollowsDt: Boolean(
                term &&
                value &&
                term.compareDocumentPosition(value) & Node.DOCUMENT_POSITION_FOLLOWING,
              ),
            };
          },
        );
        return {
          items,
          links: root.querySelectorAll('section#components a[href*="?path=/story/"]').length,
          domains: root.querySelectorAll('section#components h3').length,
        };
      },
      { rootSelector: ROOT },
    );
    expect(stats.items.map(({ label }) => label)).toEqual(['components', 'domains', 'themes']);
    expect(stats.items.map(({ value }) => value)).toEqual([
      String(stats.links),
      String(stats.domains),
      '4',
    ]);
    expect(stats.links).toBeGreaterThan(30);
    expect(stats.domains).toBe(8);
    expect(
      stats.items.every(({ ddFollowsDt }) => ddFollowsDt),
      'each dd follows its dt',
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------
// Showcase (v1 AC-L17 to AC-L22 modified; v2 AC-L46 to AC-L50)
// ---------------------------------------------------------------------------------------------

test.describe('Given the showcase', () => {
  test('AC-L17 When the showcase has rendered, Then it holds the real components of spec 2.3, and every au-* element of the page is defined and has a shadow root', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const showcase = page.locator(SHOWCASE);
    await expect(showcase).toHaveCount(1);
    await expect(showcase.locator('au-card')).toHaveCount(3);
    await expect(showcase.locator('au-card[variant="elevated"]')).toHaveCount(3);
    await expect(showcase.locator('au-button')).toHaveCount(4);
    expect(
      (
        await showcase
          .locator('au-button')
          .evaluateAll((nodes) =>
            nodes.map((node) => (node as ButtonHost).variant ?? node.getAttribute('variant')),
          )
      ).sort(),
    ).toEqual(['danger', 'outline', 'primary', 'secondary']);
    await expect(showcase.locator('au-badge')).toHaveCount(1);
    await expect(showcase.locator('au-avatar')).toHaveCount(1);
    await expect(showcase.locator('au-tabs')).toHaveCount(1);
    await expect(showcase.locator('au-tab')).toHaveCount(2);
    // Spec 2.3 (table rows 1 and 3) lists four chips, one selectable. The amended AC-L17 says
    // "two au-chips"; the table is the specific source, so it decides.
    await expect(showcase.locator('au-chip')).toHaveCount(4);
    await expect(showcase.locator('au-chip[selectable]')).toHaveCount(1);
    await expect(showcase.locator('au-switch')).toHaveCount(1);
    await expect(showcase.locator('au-slider')).toHaveCount(1);
    await expect(showcase.locator('au-segmented-control[label="View"]')).toHaveCount(1);
    await expect(showcase.locator('au-alert')).toHaveCount(1);
    await expect(showcase.locator('au-code-block')).toHaveCount(1);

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

  test('AC-L18 When the page loads with theme:glass or theme:system, Then the one Theme control, inside the showcase, shows glass, or no value and the follows-the-system text', async ({
    page,
    request,
  }) => {
    await openLanding(page, request, 'theme:glass');
    await settle(page);
    await expect(control(page, 'theme')).toHaveCount(1);
    await expect(control(page, 'scheme')).toHaveCount(1);
    await expect(page.locator(SHOWCASE).locator('au-segmented-control[label="Theme"]')).toHaveCount(
      1,
    );
    await expect(
      page.locator(SHOWCASE).locator('au-segmented-control[label="Color scheme"]'),
    ).toHaveCount(1);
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

  test('AC-L46 When Minimal is selected with the keyboard under theme:default, Then the alert and the Active badge follow; and theme:dark at load renders the Dark alert text', async ({
    page,
    request,
  }) => {
    await openManager(page, request, LANDING, 'theme:default');
    const frame = previewFrame(page);
    await settle(frame);
    expect(await alertText(frame)).toBe('Rendering with the Default theme.');
    await tabToThemeControl(page);
    await arrowToMinimal(page);
    await expect
      .poll(() => alertText(frame), POLL)
      .toBe('Rendering with the Minimal theme, light scheme.');
    await expect
      .poll(
        async () =>
          (await themeCards(frame))
            .filter(({ active }) => active > 0)
            .map(({ heading }) => heading),
        POLL,
      )
      .toEqual(['Minimal']);

    await openLanding(page, request, 'theme:dark');
    await settle(page);
    expect(await alertText(page)).toBe('Rendering with the Dark theme.');
  });

  test('AC-L47 When the showcase is read at 320px, Then it has the figcaption, no heading, a live="off" alert and a no-copy, wrapped code block that is not scrollable', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openLanding(page, request);
    await settle(page);
    const showcase = await page.evaluate((selector) => {
      const figure = document.querySelector(selector) as Element;
      const block = figure.querySelector('au-code-block');
      return {
        isFigure: figure.localName === 'figure',
        caption: (figure.querySelector(':scope > figcaption')?.textContent ?? '').trim(),
        headings: figure.querySelectorAll('h1, h2, h3, h4, h5, h6').length,
        live: figure.querySelector('au-alert')?.getAttribute('live'),
        noCopy: block?.hasAttribute('no-copy'),
        wrap: block?.hasAttribute('wrap'),
        scrollable: block?.hasAttribute('scrollable'),
      };
    }, SHOWCASE);
    expect(showcase).toEqual({
      isFigure: true,
      caption: FIGCAPTION,
      headings: 0,
      live: 'off',
      noCopy: true,
      wrap: true,
      scrollable: false,
    });
  });

  test('AC-L48 When Tab is pressed ten times from the Color scheme control, Then focus visits the ten showcase stops in order and the eleventh Tab leaves the showcase', async ({
    page,
    request,
  }) => {
    await openLanding(page, request, 'theme:glass');
    await settle(page);
    await heroTitle(page).click();
    await tabUntil(page, page, 'segmented:Color scheme');
    const visited: string[] = [];
    for (let step = 0; step < SHOWCASE_STOPS.length; step += 1) {
      await page.keyboard.press('Tab');
      visited.push((await activeStop(page))?.token ?? 'outside');
    }
    expect(visited).toEqual(SHOWCASE_STOPS);
    await page.keyboard.press('Tab');
    const next = await activeStop(page);
    expect(next?.inShowcase ?? false, `the eleventh stop (${next?.token}) is outside`).toBe(false);
  });

  test('AC-L49 When the switch, the chip and the slider are changed and then Dark is selected in the Theme control, Then the re-render keeps what the user changed', async ({
    page,
    request,
  }) => {
    const preview = await openManager(page, request, LANDING, 'theme:default');
    const frame = previewFrame(page);
    await settle(frame);
    const state = (): Promise<{ checked: boolean; selected: boolean; volume: number }> =>
      frame.evaluate((selector) => {
        const figure = document.querySelector(selector) as Element;
        return {
          checked: Boolean(
            (figure.querySelector('au-switch') as HTMLElement & { checked?: boolean }).checked,
          ),
          selected: Boolean(
            (figure.querySelector('au-chip[selectable]') as HTMLElement & { selected?: boolean })
              .selected,
          ),
          volume: Number(
            (figure.querySelector('au-slider') as HTMLElement & { value?: number }).value,
          ),
        };
      }, SHOWCASE);
    expect(await state()).toEqual({ checked: true, selected: false, volume: 60 });

    await heroTitle(preview).click();
    await tabUntil(page, frame, 'switch:Notifications');
    await page.keyboard.press('Space');
    await page.keyboard.press('Tab');
    expect((await activeStop(frame))?.token).toBe('slider:Volume');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    expect((await activeStop(frame))?.token).toBe('chip:Design');
    await page.keyboard.press('Space');
    await expect.poll(state, POLL).toEqual({ checked: false, selected: true, volume: 61 });

    await control(preview, 'theme').locator('au-segmented-option[value="dark"]').click();
    await expect.poll(() => htmlAttribute(frame, 'data-aurora-theme'), POLL).toBe('dark');
    await settle(frame);
    expect(await state()).toEqual({ checked: false, selected: true, volume: 61 });
  });

  test('AC-L50 When the Overview tab is focused, ArrowRight and Enter are pressed, Then Changes is selected with its three items, and the two tablists are named differently', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    await settle(page);
    await heroTitle(page).click();
    await tabUntil(page, page, 'tab:Overview');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');

    const release = page.locator(`${SHOWCASE} au-tabs`);
    await expect(release.locator('au-tab[value="changes"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const panel = release.locator('au-tab-panel[value="changes"]');
    await expect(panel).toBeVisible();
    await expect(panel.locator('li')).toHaveCount(3);

    const names = await page.evaluate(() =>
      Array.from(document.querySelectorAll('au-tabs')).map((tabs) =>
        tabs.shadowRoot?.querySelector('[role="tablist"]')?.getAttribute('aria-label'),
      ),
    );
    expect(names).toEqual(['Release views', 'Package manager']);
  });
});

// ---------------------------------------------------------------------------------------------
// Appearances: canvas, panels, axe (AC-L23, L24, L40, L43, L44)
// ---------------------------------------------------------------------------------------------

test.describe('Given the eight appearances', () => {
  for (const appearance of APPEARANCES) {
    test.describe(`Given the ${appearance.name} appearance`, () => {
      if (appearance.emulated) test.use({ colorScheme: appearance.emulated });

      test(`AC-L23 ${appearance.name}: When the landing root is read, Then its background, canvas image and text color are the canvas and text tokens`, async ({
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
        const images = await canvasImages(page);
        expect(images.root).toBe(images.probe);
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

      test(`AC-L40 ${appearance.name}: When the landing root is read, Then the theme canvas paints it, fixed to the viewport`, async ({
        page,
        request,
      }) => {
        await openLanding(page, request, appearance.globals);
        await settle(page);
        const root = await page.evaluate((rootSelector) => {
          const style = getComputedStyle(document.querySelector(rootSelector) as Element);
          return { image: style.backgroundImage, attachment: style.backgroundAttachment };
        }, ROOT);
        const themed =
          appearance.globals.startsWith('theme:dark') ||
          appearance.globals.startsWith('theme:glass');
        if (themed) expect(root.image).toContain('radial-gradient');
        else expect(root.image).toBe('none');
        // The computed value lists one entry per background layer (glass paints three gradients).
        expect([...new Set(root.attachment.split(',').map((layer) => layer.trim()))]).toEqual([
          'fixed',
        ]);
      });
    });
  }

  test('AC-L43 When every panel is read, Then glass blurs it in both schemes and default, dark and minimal dark do not', async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const backdrops = (): Promise<string[]> =>
      page.evaluate(
        (selector) =>
          Array.from(document.querySelectorAll(selector)).map(
            (panel) => getComputedStyle(panel).backdropFilter,
          ),
        PANEL,
      );
    for (const [globals, blurs] of [
      ['theme:glass;colorScheme:light', true],
      ['theme:glass;colorScheme:dark', true],
      ['theme:default', false],
      ['theme:dark', false],
      ['theme:minimal;colorScheme:dark', false],
    ] as const) {
      await openLanding(page, request, globals);
      await settle(page);
      const values = await backdrops();
      expect(values.length, `${globals} has panels`).toBeGreaterThan(10);
      for (const value of values) {
        if (blurs) expect(value, `${globals} blurs its panels`).toContain('blur(');
        else expect(value, `${globals} does not blur`).toBe('none');
      }
    }
  });

  test.describe('Given forced colors under glass dark', () => {
    test.use({ forcedColors: 'active' });

    test('AC-L44 When every panel and the root are read, Then there is no backdrop filter and no canvas image', async ({
      page,
      request,
    }) => {
      await openLanding(page, request, 'theme:glass;colorScheme:dark');
      await settle(page);
      const read = await page.evaluate(
        ([rootSelector, panelSelector]) => ({
          panels: Array.from(document.querySelectorAll(panelSelector as string)).map(
            (panel) => getComputedStyle(panel).backdropFilter,
          ),
          image: getComputedStyle(document.querySelector(rootSelector as string) as Element)
            .backgroundImage,
        }),
        [ROOT, PANEL] as const,
      );
      expect(read.panels.length, 'the landing has panels').toBeGreaterThan(10);
      expect(read.panels.filter((value) => value !== 'none')).toEqual([]);
      expect(read.image).toBe('none');
    });
  });
});

// ---------------------------------------------------------------------------------------------
// Themes section (AC-L45)
// ---------------------------------------------------------------------------------------------

test.describe('Given the themes section', () => {
  test('AC-L45 When it is read under theme:glass, Then the four theme cards hold their sentence and only Glass is Active; under theme:system none is', async ({
    page,
    request,
  }) => {
    await openLanding(page, request, 'theme:glass');
    await settle(page);
    const cards = await themeCards(page);
    expect(cards.map(({ heading }) => heading)).toEqual(THEME_CARDS.map(({ heading }) => heading));
    THEME_CARDS.forEach(({ heading, sentence }, position) => {
      expect(cards[position]?.text, `the ${heading} card holds its sentence`).toContain(sentence);
    });
    expect(cards.map(({ active }) => active)).toEqual([0, 0, 1, 0]);
    await expect(
      page.locator('section#themes au-badge').filter({ hasText: /^\s*Active\s*$/ }),
    ).toHaveCount(1);

    await openLanding(page, request, 'theme:system');
    await settle(page);
    await expect(
      page.locator('section#themes au-badge').filter({ hasText: /^\s*Active\s*$/ }),
    ).toHaveCount(0);
  });

  test('AC-L45 When the theme cards are read, Then each has a decorative icon of table 2.5', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const icons = await page.evaluate(
      ([sectionSelector, panelSelector]) =>
        Array.from(document.querySelectorAll(`${sectionSelector} ${panelSelector}`)).map(
          (panel) => {
            const icon = panel.querySelector('au-icon') as
              (HTMLElement & { icon?: string; name?: string }) | null;
            return {
              decorative: icon?.hasAttribute('decorative') ?? false,
              name:
                icon?.icon ??
                icon?.name ??
                icon?.getAttribute('icon') ??
                icon?.getAttribute('name'),
            };
          },
        ),
      ['section#themes', PANEL] as const,
    );
    expect(icons).toEqual(THEME_CARDS.map(({ icon }) => ({ decorative: true, name: icon })));
  });
});

// ---------------------------------------------------------------------------------------------
// Component map (AC-L51, AC-L52)
// ---------------------------------------------------------------------------------------------

test.describe('Given the component map', () => {
  test('AC-L51 When each domain panel is read, Then it has its decorative icon, a count badge outside the h3 and its description, and the lede states the totals', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const domains = await page.evaluate(
      ([sectionSelector, panelSelector]) => {
        const section = document.querySelector(sectionSelector as string) as Element;
        return {
          lede: (section.querySelector('p')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
          panels: Array.from(section.querySelectorAll(panelSelector as string)).map((panel) => {
            const icons = Array.from(panel.querySelectorAll('au-icon')) as Array<
              HTMLElement & { icon?: string; name?: string }
            >;
            const heading = panel.querySelector('h3');
            const badges = Array.from(panel.querySelectorAll('au-badge'));
            return {
              heading: (heading?.textContent ?? '').trim(),
              icons: icons.map((icon) => ({
                decorative: icon.hasAttribute('decorative'),
                name:
                  icon.icon ?? icon.name ?? icon.getAttribute('icon') ?? icon.getAttribute('name'),
              })),
              badges: badges.map((badge) => ({
                text: (badge.textContent ?? '').replace(/\s+/g, ' ').trim(),
                insideHeading: heading?.contains(badge) ?? false,
              })),
              links: panel.querySelectorAll('a[href*="?path=/story/"]').length,
              text: (panel.textContent ?? '').replace(/\s+/g, ' '),
            };
          }),
        };
      },
      ['section#components', PANEL] as const,
    );

    expect(domains.panels.map(({ heading }) => heading)).toEqual(
      COMPONENT_GROUPS.map(({ heading }) => heading),
    );
    for (const panel of domains.panels) {
      const detail = DOMAIN_DETAILS[panel.heading] as { icon: string; description: string };
      expect(panel.icons, `${panel.heading} has one decorative icon`).toEqual([
        { decorative: true, name: detail.icon },
      ]);
      const count = `${panel.links} ${panel.links === 1 ? 'component' : 'components'}`;
      expect(panel.badges, `${panel.heading} has its count badge outside the h3`).toEqual([
        { text: count, insideHeading: false },
      ]);
      expect(panel.text, `${panel.heading} holds its description`).toContain(detail.description);
    }
    const total = domains.panels.reduce((sum, { links }) => sum + links, 0);
    expect(domains.lede).toContain(`${total} components`);
    expect(domains.lede).toContain('8 domains');
  });

  test('AC-L52 When the landing has loaded and settled, Then no icon is unregistered and every au-icon has an svg in its shadow root', async ({
    page,
    request,
  }) => {
    const messages: string[] = [];
    page.on('console', (message) => messages.push(message.text()));
    await openLanding(page, request);
    await settle(page);
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              Array.from(document.querySelectorAll('au-icon')).filter(
                (icon) => !icon.shadowRoot?.querySelector('svg'),
              ).length,
          ),
        POLL,
      )
      .toBe(0);
    expect(await page.locator('au-icon').count(), 'the page renders icons').toBeGreaterThan(10);
    await page.waitForLoadState('networkidle');
    expect(messages.filter((message) => message.includes('au-icon:unregistered'))).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Install (AC-L54 to AC-L56)
// ---------------------------------------------------------------------------------------------

test.describe('Given the install section', () => {
  test('AC-L54 When it is read, Then it has three steps, and the first holds the four package-manager tabs with their terminal blocks', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    await settle(page);
    await expect(page.locator('section#install h3')).toHaveText([
      'Add the package',
      'Import the styles and a component',
      'Use it in markup',
    ]);
    const tabs = page.locator('section#install au-tabs[aria-label="Package manager"]');
    await expect(tabs).toHaveCount(1);
    expect(
      await tabs
        .locator('au-tab')
        .evaluateAll((nodes) =>
          nodes.map(
            (node) => (node.getAttribute('value') ?? '') + ':' + (node.textContent ?? '').trim(),
          ),
        ),
    ).toEqual(INSTALL_TABS.map(([name]) => `${name}:${name}`));
    expect(
      await tabs.evaluate((element) => (element as HTMLElement & { selected?: string }).selected),
    ).toBe('npm');
    await expect(tabs.locator('au-tab[selected]')).toHaveCount(1);
    await expect(tabs.locator('au-tab[value="npm"]')).toHaveAttribute('aria-selected', 'true');

    const panels = await tabs.locator('au-tab-panel').evaluateAll((nodes) =>
      nodes.map((node) => ({
        value: node.getAttribute('value'),
        noTabStop: node.hasAttribute('no-tab-stop'),
        blocks: Array.from(node.querySelectorAll('au-code-block')).map((block) => ({
          language: block.getAttribute('language'),
          label: block.getAttribute('label'),
          code: String((block as CodeBlockHost).code),
        })),
      })),
    );
    expect(panels).toEqual(
      INSTALL_TABS.map(([name, command]) => ({
        value: name,
        noTabStop: true,
        blocks: [{ language: 'bash', label: 'Terminal', code: command }],
      })),
    );
  });

  test('AC-L55 When the npm tab is focused by Tab and ArrowRight, Enter and Tab are pressed, Then focus moves to pnpm without selecting it, Enter selects it, and Tab reaches its copy button', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    await settle(page);
    await installTabsReady(page);
    await page.locator('section#install h3', { hasText: 'Add the package' }).click();
    await page.keyboard.press('Tab');
    expect((await activeStop(page))?.token).toBe('tab:npm');

    const tabs = page.locator('section#install au-tabs[aria-label="Package manager"]');
    const selected = (): Promise<string | undefined> =>
      tabs.evaluate((element) => (element as HTMLElement & { selected?: string }).selected);
    await page.keyboard.press('ArrowRight');
    expect((await activeStop(page))?.token).toBe('tab:pnpm');
    expect(await selected(), 'manual activation: npm is still selected').toBe('npm');

    await page.keyboard.press('Enter');
    await expect.poll(selected, POLL).toBe('pnpm');
    await expect(tabs.locator('au-tab-panel[value="pnpm"]')).toBeVisible();

    await page.keyboard.press('Tab');
    const copy = await activeStop(page);
    expect(copy?.token).toBe('copy:Terminal');
    expect(
      await page.evaluate(
        () => document.activeElement?.closest('au-tab-panel')?.getAttribute('value') ?? null,
      ),
    ).toBe('pnpm');
  });

  test('AC-L56 When pnpm is selected and its copy button is activated with Enter, Then the clipboard holds the pnpm command', async ({
    page,
    request,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await openLanding(page, request);
    await settle(page);
    await installTabsReady(page);
    await page.locator('section#install h3', { hasText: 'Add the package' }).click();
    await page.keyboard.press('Tab');
    expect((await activeStop(page))?.token).toBe('tab:npm');
    await page.keyboard.press('ArrowRight');
    expect((await activeStop(page))?.token).toBe('tab:pnpm');
    await page.keyboard.press('Enter');
    await expect(page.locator('section#install au-tab-panel[value="pnpm"]')).toBeVisible();
    await page.keyboard.press('Tab');
    expect((await activeStop(page))?.token).toBe('copy:Terminal');
    await page.keyboard.press('Enter');
    await expect.poll(() => readClipboard(page), POLL).toBe('pnpm add @re-code/aurora');
  });
});

// ---------------------------------------------------------------------------------------------
// Principles, status and docs (AC-L53, AC-L57, AC-L58)
// ---------------------------------------------------------------------------------------------

test.describe('Given the principles, status and docs sections', () => {
  test('AC-L53 When each principle is read, Then a decorative icon of table 2.5 comes before its h3', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const items = await page.evaluate(
      ([sectionSelector, panelSelector]) =>
        Array.from(document.querySelectorAll(`${sectionSelector} ${panelSelector}`)).map(
          (panel) => {
            const icon = panel.querySelector('au-icon') as
              (HTMLElement & { icon?: string; name?: string }) | null;
            const heading = panel.querySelector('h3');
            return {
              heading: (heading?.textContent ?? '').trim(),
              decorative: icon?.hasAttribute('decorative') ?? false,
              name:
                icon?.icon ??
                icon?.name ??
                icon?.getAttribute('icon') ??
                icon?.getAttribute('name'),
              before: Boolean(
                icon &&
                heading &&
                icon.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
              ),
            };
          },
        ),
      ['section#principles', PANEL] as const,
    );
    expect(items).toEqual(
      PRINCIPLE_ICONS.map(([heading, name]) => ({ heading, decorative: true, name, before: true })),
    );
  });

  test('AC-L57 When the status section is read, Then one ordered list holds the three milestones, each with its label and state badge', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const lists = await page.evaluate(() =>
      Array.from(document.querySelectorAll('section#status ol')).map((list) => ({
        timeline: list.classList.contains('aurora-introduction__timeline'),
        items: Array.from(list.querySelectorAll(':scope > li')).map((item) => ({
          text: (item.textContent ?? '').replace(/\s+/g, ' ').trim(),
          badge: (item.querySelector('au-badge')?.textContent ?? '').trim(),
          color: item.querySelector('au-badge')?.getAttribute('color'),
        })),
      })),
    );
    expect(lists).toHaveLength(1);
    expect(lists[0]?.timeline).toBe(true);
    expect(lists[0]?.items).toHaveLength(MILESTONES.length);
    MILESTONES.forEach(([label, color, state], position) => {
      const item = lists[0]?.items[position];
      expect(item?.text, `milestone ${position + 1} has its label`).toContain(label);
      expect(item?.badge).toBe(state);
      expect(item?.color).toBe(color);
    });
  });

  test('AC-L58 When the docs section is read, Then it is the last section, has its two h3, ends with the version line, and the page has one nav and no footer', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const docs = await page.evaluate((rootSelector) => {
      const root = document.querySelector(rootSelector) as Element;
      const sections = Array.from(root.querySelectorAll('section'));
      const last = sections.at(-1);
      // The last line is the deepest last element of the section.
      let line: Element | undefined = last;
      while (line?.lastElementChild) line = line.lastElementChild;
      return {
        lastId: last?.id,
        headings: Array.from(last?.querySelectorAll('h3') ?? []).map((h) =>
          (h.textContent ?? '').trim(),
        ),
        lastLine: (line?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        footers: document.querySelectorAll('footer').length,
        navs: document.querySelectorAll('nav').length,
      };
    }, ROOT);
    expect(docs.lastId).toBe('docs');
    expect(docs.headings).toEqual(['Repository files', 'Foundations stories']);
    expect(docs.lastLine).toContain(packageJson.version);
    expect(docs.footers).toBe(0);
    expect(docs.navs).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------------------------

test.describe('Given the landing as a keyboard target', () => {
  test('AC-L25 When Tab is pressed from the document start, Then focus visits the stops of spec 2.3 and 3 in order, never twice in a row, shows the focus ring on links, and leaves the page', async ({
    page,
    request,
  }) => {
    // Glass enables the Color scheme control, so both controls are tab stops.
    await openLanding(page, request, 'theme:glass');
    await settle(page);
    const expected = [
      ...SECTIONS.map(({ id }) => `link:#${id}`),
      'button:Browse components',
      'button:Install',
      'segmented:Theme',
      'segmented:Color scheme',
      ...SHOWCASE_STOPS,
      ...COMPONENT_GROUPS.flatMap(({ links }) => links.map(([, id]) => `link:${storyHref(id)}`)),
      'tab:npm',
      'copy:Terminal',
      'copy:main.ts',
      'copy:index.html',
      ...FOUNDATIONS_LINKS.map(([, id]) => `link:${storyHref(id)}`),
    ];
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
        expect(stop.token, 'a stop is not focused twice in a row').not.toBe(
          (visits[position - 1] as Stop).token,
        );
      }
    });
    // A code block's scroll region may follow its copy button, only while it is `scrollable`.
    const tokens = visits
      .filter(
        (stop, position) =>
          !(
            stop.token.startsWith('scroll:') &&
            stop.scrollable &&
            visits[position - 1]?.token === `copy:${stop.token.slice('scroll:'.length)}`
          ),
      )
      .map(({ token }) => token);
    expect(tokens).toEqual(expected);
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
      // Tab panels are lazy: the content of a panel that was never selected has no computed style.
      // Select every tab once, so that all the page's light DOM is rendered and read.
      const tabs = page.locator(`${ROOT} au-tab`);
      for (let position = 0; position < (await tabs.count()); position += 1) {
        await tabs.nth(position).click();
      }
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
// Responsive, layout and network
// ---------------------------------------------------------------------------------------------

/** Grid tracks, gap and the panel of one domain, for the component map. */
const mapGrid = (page: Page) =>
  page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('section#components h3'));
    // The grid is the lowest element that contains all the group headings.
    let grid: Element | null = headings[0]?.parentElement ?? null;
    while (grid && !headings.every((heading) => grid?.contains(heading))) grid = grid.parentElement;
    const style = grid ? getComputedStyle(grid) : null;
    const tracks = (style?.gridTemplateColumns ?? '').split(' ').filter(Boolean).map(parseFloat);
    const forms = headings
      .find((heading) => (heading.textContent ?? '').trim() === 'Forms')
      ?.closest('.aurora-introduction__panel');
    return {
      display: style?.display ?? 'none',
      count: tracks.length,
      track: tracks[0] ?? 0,
      gap: parseFloat(style?.columnGap ?? '0'),
      gridWidth: grid?.getBoundingClientRect().width ?? 0,
      formsWidth: forms?.getBoundingClientRect().width ?? 0,
    };
  });

test.describe('Given the landing at four viewport widths', () => {
  const widths = [320, 375, 768, 1280];
  const layouts = [
    { name: 'default', globals: 'theme:default' },
    { name: 'glass dark', globals: 'theme:glass;colorScheme:dark' },
    { name: 'minimal light', globals: 'theme:minimal;colorScheme:light' },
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
        await expectNoOverflow(page, width);
      });
    }
  }

  test('AC-L31 When the component map grid is read, Then it has one track at 320px and 375px, two at 768px and twelve at 1280px, with Forms spanning eight', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openLanding(page, request);
    await settle(page);
    expect(await mapGrid(page)).toMatchObject({ display: 'grid', count: 1 });

    for (const [width, count] of [
      [375, 1],
      [768, 2],
      [1280, 12],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(async () => (await mapGrid(page)).count, POLL).toBe(count);
    }
    const grid = await mapGrid(page);
    // Eight of twelve tracks and the seven gaps between them.
    expect(grid.formsWidth).toBeCloseTo(8 * grid.track + 7 * grid.gap, 0);
    await page.setViewportSize({ width: 768, height: 800 });
    await expect.poll(async () => (await mapGrid(page)).count, POLL).toBe(2);
    const medium = await mapGrid(page);
    expect(medium.formsWidth, 'Forms spans both tracks at md').toBeCloseTo(medium.gridWidth, 0);
  });

  test('AC-L41 When the hero is read, Then the showcase sits beside the copy at 1280px and under it at 375px and 768px', async ({
    page,
    request,
  }) => {
    const boxes = async () => ({
      copy: await boxOf(page.locator(COPY)),
      showcase: await boxOf(page.locator(SHOWCASE)),
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openLanding(page, request);
    await settle(page);
    const wide = await boxes();
    expect(wide.showcase.top, 'side by side: the showcase starts above the copy ends').toBeLessThan(
      wide.copy.bottom,
    );
    expect(wide.showcase.left, 'the showcase is after the copy').toBeGreaterThanOrEqual(
      wide.copy.right,
    );

    for (const width of [375, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(async () => {
          const stacked = await boxes();
          return stacked.showcase.top >= stacked.copy.bottom - 0.5;
        }, POLL)
        .toBe(true);
    }
  });

  test('AC-L42 When the content wrapper is read at 1440px, Then it is as wide as --aurora-size-wide, unpadded and centered; at 320px the page padding is at most 16px', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openLanding(page, request);
    await settle(page);
    const wide = await page.evaluate((rootSelector) => {
      const content = document.querySelector('.aurora-introduction__content') as Element;
      const reference = document.createElement('div');
      reference.style.cssText = 'width: var(--aurora-size-wide)';
      (document.querySelector(rootSelector) as Element).append(reference);
      const expectedWidth = parseFloat(getComputedStyle(reference).width);
      reference.remove();
      const rect = content.getBoundingClientRect();
      const style = getComputedStyle(content);
      return {
        expectedWidth,
        width: rect.width,
        paddingStart: style.paddingInlineStart,
        paddingEnd: style.paddingInlineEnd,
        before: rect.left,
        after: document.documentElement.clientWidth - rect.right,
      };
    }, ROOT);
    expect(wide.expectedWidth).toBeGreaterThan(0);
    expect(wide.width).toBeCloseTo(wide.expectedWidth, 0);
    expect(wide.paddingStart).toBe('0px');
    expect(wide.paddingEnd).toBe('0px');
    expect(Math.abs(wide.before - wide.after)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 320, height: 800 });
    await expect
      .poll(
        () =>
          page.evaluate(
            (rootSelector) =>
              parseFloat(
                getComputedStyle(document.querySelector(rootSelector) as Element)
                  .paddingInlineStart,
              ),
            ROOT,
          ),
        POLL,
      )
      .toBeLessThanOrEqual(16);
  });

  test('AC-L59 When every top-level section is read, Then its margin-block-start is the double-extra-large spacing', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const read = await page.evaluate((rootSelector) => {
      const root = document.querySelector(rootSelector) as Element;
      const reference = document.createElement('div');
      reference.style.cssText = 'margin-block-start: var(--aurora-spacing-double-extra-large)';
      root.append(reference);
      const expectedMargin = getComputedStyle(reference).marginBlockStart;
      reference.remove();
      return {
        expectedMargin,
        margins: Array.from(root.querySelectorAll('section'))
          .filter((section) => section.parentElement?.closest('section') === null)
          .map((section) => getComputedStyle(section).marginBlockStart),
      };
    }, ROOT);
    expect(read.expectedMargin).not.toBe('0px');
    expect(read.margins).toHaveLength(SECTIONS.length);
    expect(read.margins.filter((margin) => margin !== read.expectedMargin)).toEqual([]);
  });

  for (const width of [375, 1280]) {
    test(`AC-L60 dir=rtl at ${width}px: When the landing has rendered, Then nothing overflows and the layout mirrors`, async ({
      page,
      request,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await openLanding(page, request);
      await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
      await settle(page);
      await expectNoOverflow(page, width);
      if (width < 1280) return;

      const copy = await boxOf(page.locator(COPY));
      const showcase = await boxOf(page.locator(SHOWCASE));
      expect(showcase.right, 'the showcase is before the copy in RTL').toBeLessThanOrEqual(
        copy.left + 0.5,
      );
      const link = await boxOf(page.locator(`${ROOT} nav[aria-label="On this page"] a`).first());
      const brand = await boxOf(page.locator(`${ROOT} .aurora-introduction__brand`));
      expect(link.right, 'the links sit at the inline end, left of the brand').toBeLessThanOrEqual(
        brand.left + 0.5,
      );
    });
  }

  test('AC-L61 When the au-* elements are counted in the light DOM, Then there are at most 90', async ({
    page,
    request,
  }) => {
    await openLanding(page, request);
    const count = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll('*')).filter((element) =>
          element.localName.startsWith('au-'),
        ).length,
    );
    expect(count).toBeLessThanOrEqual(90);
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
