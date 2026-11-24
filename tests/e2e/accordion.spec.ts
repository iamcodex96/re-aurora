import { expect, test, type ElementHandle, type Page } from '@playwright/test';
import { axNode, axSubtreeOf, flattenAxTree } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  applyTheme,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
  shadowStyle,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/Accordion';
const POLL = { timeout: 5000 };
const MODULES = ['au-accordion', 'au-accordion-item'];

const panel = (n: number): string =>
  `<p>Text ${n}</p><button id="b${n}" type="button">Action ${n}</button>`;

const item = (n: number, attributes = ''): string =>
  `<au-accordion-item id="i${n}" ${attributes}><span slot="heading">Heading ${n}</span>${panel(n)}</au-accordion-item>`;

/** The focus ring a site gives its own controls: 2px solid with a 2px offset, as the foundations do. */
const SITE_STYLE =
  '<style>button:focus-visible{outline:2px solid #2458c6;outline-offset:2px}</style>';

const ROW = (accordionAttributes: string, items: string): string =>
  `${SITE_STYLE}<button id="before" type="button">Before</button>
   <au-accordion id="acc" ${accordionAttributes}>${items}</au-accordion>
   <button id="after" type="button">After</button>`;

const THREE = (attributes: [string, string, string] = ['', '', '']): string =>
  `${item(1, attributes[0])}${item(2, attributes[1])}${item(3, attributes[2])}`;

/** Gives the bare fixture page what axe expects of a page: a language and a title. */
const preparePage = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.documentElement.lang = 'en';
    document.title = 'Accordion';
  });

/**
 * The deep active element as `<host id>:<local name>` (or the element's own id outside a shadow
 * root), and whether it shows a keyboard focus ring.
 */
const focused = (page: Page): Promise<{ at: string; ring: boolean }> =>
  page.evaluate(() => {
    let element: Element | null = document.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    if (!element) return { at: 'none', ring: false };
    const host = (element.getRootNode() as ShadowRoot).host as Element | undefined;
    const style = getComputedStyle(element);
    return {
      at: host ? `${host.id}:${element.localName}` : element.id,
      ring:
        element.matches(':focus-visible') &&
        style.outlineStyle !== 'none' &&
        parseFloat(style.outlineWidth) > 0,
    };
  });

interface ToggleLog {
  target: string;
  tag: string;
  detail: unknown;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
}

/** Records the `au-toggle` events of the document, with their (retargeted) target. */
const recordToggles = (page: Page): Promise<void> =>
  page.evaluate(() => {
    const log: ToggleLog[] = [];
    (window as unknown as { __toggles: ToggleLog[] }).__toggles = log;
    document.addEventListener('au-toggle', (event) => {
      const target = event.target as Element;
      log.push({
        target: target.id,
        tag: target.localName,
        detail: (event as CustomEvent).detail,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
      });
    });
  });

const toggles = (page: Page): Promise<ToggleLog[]> =>
  page.evaluate(() => (window as unknown as { __toggles: ToggleLog[] }).__toggles);

/** The `open` attribute of each item, by id. */
const openState = (page: Page, ids: string[]): Promise<boolean[]> =>
  page.evaluate(
    (list) => list.map((id) => document.getElementById(id)?.hasAttribute('open') === true),
    ids,
  );

/** A handle on an element inside an item's shadow root. */
async function inner(page: Page, host: string, selector: string): Promise<ElementHandle<Element>> {
  const handle = await page.evaluateHandle(
    ([hostSelector, innerSelector]) =>
      document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(innerSelector as string),
    [host, selector] as const,
  );
  const element = handle.asElement();
  if (!element) throw new Error(`${host} has no ${selector}`);
  return element;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const box = (page: Page, host: string, selector: string): Promise<Box> =>
  page.evaluate(
    ([hostSelector, innerSelector]) => {
      const target = document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(innerSelector as string);
      if (!target) throw new Error(`not found: ${hostSelector} ${innerSelector}`);
      const { x, y, width, height } = target.getBoundingClientRect();
      return { x, y, width, height };
    },
    [host, selector] as const,
  );

const centerX = (rect: Box): number => rect.x + rect.width / 2;

function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return value.startsWith('color(srgb') ? [r * 255, g * 255, b * 255, a] : [r, g, b, a];
}

function luminance([r, g, b]: [number, number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(channels(foreground));
  const b = luminance(channels(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const durations = (value: string): string[] => value.split(',').map((entry) => entry.trim());

test.describe('Given a single-mode accordion in the keyboard order', () => {
  test('AC-6.AD13 When Tab walks the page, Then it visits the three summaries then #after, Enter and Space open items, single mode closes the other and au-toggle targets the item', async ({
    page,
  }) => {
    await openModuleFixture(page, MODULES, ROW('mode="single"', THREE()));
    await recordToggles(page);
    await page.locator('#before').focus();

    for (const expected of ['i1:summary', 'i2:summary', 'i3:summary', 'after']) {
      await page.keyboard.press('Tab');
      const state = await focused(page);
      expect(state.at).toBe(expected);
      expect(state.ring, `${expected} must show a focus ring`).toBe(true);
    }

    await page.locator('#i2 summary').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#i2')).toHaveAttribute('open', '', POLL);
    await page.keyboard.press('Tab');
    expect((await focused(page)).at).toBe('b2');

    await page.keyboard.press('Tab');
    const third = await focused(page);
    expect(third).toEqual({ at: 'i3:summary', ring: true });
    await page.keyboard.press('Space');
    await expect(page.locator('#i3')).toHaveAttribute('open', '', POLL);
    await expect(page.locator('#i2')).not.toHaveAttribute('open', '', POLL);
    expect(await openState(page, ['i1', 'i2', 'i3'])).toEqual([false, false, true]);

    expect(await toggles(page)).toEqual([
      expect.objectContaining({ target: 'i2', tag: 'au-accordion-item', detail: { open: true } }),
      expect.objectContaining({ target: 'i3', tag: 'au-accordion-item', detail: { open: true } }),
      expect.objectContaining({ target: 'i2', tag: 'au-accordion-item', detail: { open: false } }),
    ]);
    for (const entry of await toggles(page)) {
      expect(entry).toMatchObject({ bubbles: true, composed: true, cancelable: false });
    }
  });
});

test.describe('Given the accessibility tree of an accordion', () => {
  test('AC-6.AD14 When item 1 is open with heading-level 2, Then its summary is an expanded DisclosureTriangle over a level 2 heading, item 2 hides its panel and axe is clean', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      MODULES,
      ROW('mode="single"', THREE(['open heading-level="2"', '', ''])),
    );
    await preparePage(page);

    const summary1 = await axNode(page, await inner(page, '#i1', 'summary'));
    expect(summary1).toMatchObject({
      role: 'DisclosureTriangle',
      name: 'Heading 1',
      expanded: true,
    });
    const subtree = await axSubtreeOf(page, await inner(page, '#i1', 'summary'));
    expect(subtree).not.toBeNull();
    const headings = flattenAxTree(subtree as NonNullable<typeof subtree>).filter(
      (node) => node.role === 'heading' && !node.ignored,
    );
    expect(headings.map((node) => node.properties['level'])).toEqual([2]);

    const summary2 = await axNode(page, await inner(page, '#i2', 'summary'));
    expect(summary2).toMatchObject({ role: 'DisclosureTriangle', expanded: false });
    const host2 = (await page.evaluateHandle(() => document.getElementById('i2'))).asElement();
    expect(host2, '#i2 must exist').not.toBeNull();
    const tree2 = await axSubtreeOf(page, host2 as ElementHandle);
    const visibleText = tree2
      ? flattenAxTree(tree2)
          .filter((node) => !node.ignored)
          .map((node) => node.name)
          .join(' | ')
      : '';
    expect(visibleText).not.toContain('Text 2');
    expect(visibleText).not.toContain('Action 2');

    await expectNoSeriousViolations(page);
  });
});

test.describe('Given a disabled item', () => {
  const FIXTURE = ROW(
    'mode="single"',
    `${item(1, 'open')}<au-accordion-item id="d" disabled><span slot="heading">Disabled</span><p id="deep">Deep text</p></au-accordion-item>`,
  );

  test('AC-6.AD15 When the disabled summary is read and activated, Then it is disabled and focusable and a click, Enter and Space leave it closed', async ({
    page,
  }) => {
    await openModuleFixture(page, MODULES, FIXTURE);
    const node = await axNode(page, await inner(page, '#d', 'summary'));
    expect(node).toMatchObject({ role: 'DisclosureTriangle', disabled: true });
    // `axNode` has no `focusable`; the CDP property is read from the node's own subtree entry.
    const tree = await axSubtreeOf(page, await inner(page, '#d', 'summary'));
    expect(tree?.properties['focusable']).toBe(true);

    await page.locator('#d summary').focus();
    expect((await focused(page)).at).toBe('d:summary');

    await page.locator('#d summary').click();
    await frames(page, 3);
    expect(await openState(page, ['d'])).toEqual([false]);
    await page.keyboard.press('Enter');
    await frames(page, 3);
    expect(await openState(page, ['d'])).toEqual([false]);
    await page.keyboard.press('Space');
    await frames(page, 3);
    expect(await openState(page, ['d'])).toEqual([false]);
    expect(await openState(page, ['i1'])).toEqual([true]);
  });

  test('AC-6.AD15 When a link targets an id inside the disabled panel, Then it opens, au-toggle is recorded and the previously open item closes', async ({
    page,
  }) => {
    await openModuleFixture(page, MODULES, FIXTURE);
    await recordToggles(page);
    await page.evaluate(() => {
      location.hash = 'deep';
    });
    await expect(page.locator('#d')).toHaveAttribute('open', '', POLL);
    await expect(page.locator('#i1')).not.toHaveAttribute('open', '', POLL);
    const recorded = await toggles(page);
    expect(recorded.map((entry) => `${entry.target}:${JSON.stringify(entry.detail)}`)).toEqual([
      'd:{"open":true}',
      'i1:{"open":false}',
    ]);
  });
});

test.describe('Given items open at load in single mode', () => {
  test('AC-6.AD9 When i2 and i3 are open in the markup of a single accordion, Then in the browser only i2 stays open and one au-toggle reports i3 closing', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const log: Array<{ target: string; detail: unknown }> = [];
      (window as unknown as { __loadToggles: typeof log }).__loadToggles = log;
      document.addEventListener('au-toggle', (event) => {
        log.push({
          target: (event.target as Element).id,
          detail: (event as CustomEvent).detail,
        });
      });
    });
    await openModuleFixture(page, MODULES, ROW('mode="single"', THREE(['', 'open', 'open'])));
    await expect(page.locator('#i3')).not.toHaveAttribute('open', '', POLL);
    expect(await openState(page, ['i1', 'i2', 'i3'])).toEqual([false, true, false]);
    expect(
      await page.evaluate(() => (window as unknown as { __loadToggles: unknown[] }).__loadToggles),
    ).toEqual([{ target: 'i3', detail: { open: false } }]);
  });
});

test.describe('Given the accordion animation and its motion preferences', () => {
  const ONE = ROW('', item(1));

  test('AC-6.AD16 When no preference is set, Then ::details-content transitions block-size and content-visibility for 0.18s and a custom duration overrides it', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openModuleFixture(page, MODULES, ONE);
    const read = (property: string): Promise<string> =>
      shadowStyle(page, '#i1', 'details', property, '::details-content');

    expect(await read('transition-property')).toContain('block-size');
    expect(await read('transition-property')).toContain('content-visibility');
    expect(await read('transition-behavior')).toContain('allow-discrete');
    expect(await read('overflow')).toBe('clip');
    for (const duration of durations(await read('transition-duration'))) {
      expect(duration).toBe('0.18s');
    }

    await page.evaluate(() =>
      document.getElementById('acc')?.style.setProperty('--aurora-accordion-duration', '250ms'),
    );
    for (const duration of durations(await read('transition-duration'))) {
      expect(duration).toBe('0.25s');
    }
  });

  test('AC-6.AD16 When reduced motion is requested, Then every duration is 0s even with a custom duration, and so is the chevron', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openModuleFixture(page, MODULES, ONE);
    await page.evaluate(() =>
      document.getElementById('acc')?.style.setProperty('--aurora-accordion-duration', '250ms'),
    );
    const readContent = (): Promise<string> =>
      shadowStyle(page, '#i1', 'details', 'transition-duration', '::details-content');
    const readChevron = (): Promise<string> =>
      shadowStyle(page, '#i1', '[part="chevron"]', 'transition-duration');
    // Control: without the preference the same custom duration is in force, so the 0s below is the
    // query's doing and not an absent transition.
    for (const duration of durations(await readContent())) expect(duration).toBe('0.25s');
    expect(Math.max(...durations(await readChevron()).map(parseFloat))).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(durations(await readContent()).length).toBeGreaterThan(0);
    for (const duration of durations(await readContent())) expect(duration).toBe('0s');
    for (const duration of durations(await readChevron())) expect(duration).toBe('0s');
  });

  test('AC-6.AD16 When the duration is 0s and an item opens, Then its details reaches its full block size in the next frames', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openModuleFixture(page, MODULES, `${ONE}<div id="slow-host">${item(2)}</div>`);
    const settled = (id: string): Promise<{ details: number; full: number }> =>
      page.evaluate((hostId) => {
        const root = document.getElementById(hostId)?.shadowRoot;
        const height = (selector: string): number =>
          (root?.querySelector(selector) as HTMLElement).getBoundingClientRect().height;
        return { details: height('details'), full: height('summary') + height('[part="content"]') };
      }, id);

    await page.evaluate(() => {
      document.getElementById('acc')?.style.setProperty('--aurora-accordion-duration', '0s');
      (document.getElementById('i1') as HTMLElement & { open: boolean }).open = true;
    });
    await frames(page, 3);
    const instant = await settled('i1');
    expect(instant.full).toBeGreaterThan(40);
    expect(instant.details).toBeGreaterThanOrEqual(instant.full - 1);

    // Control: a long duration is still far from full a few frames in, so the instant result above
    // comes from the 0s switch-off and not from an absent transition.
    await page.evaluate(() => {
      document.getElementById('slow-host')?.style.setProperty('--aurora-accordion-duration', '4s');
      (document.getElementById('i2') as HTMLElement & { open: boolean }).open = true;
    });
    await frames(page, 3);
    const slow = await settled('i2');
    expect(slow.details).toBeLessThan(slow.full - 10);
  });
});

test.describe('Given focus rings inside open panels', () => {
  test('AC-6.AD17 When buttons at the first edge, the last edge and full width are focused from the keyboard, Then every side of the ring lies inside [part=content]', async ({
    page,
  }) => {
    const items = [
      `<au-accordion-item id="i1" open><span slot="heading">One</span><button id="first" type="button">First</button><p>Text</p></au-accordion-item>`,
      `<au-accordion-item id="i2" open><span slot="heading">Two</span><p>Text</p><button id="last" type="button">Last</button></au-accordion-item>`,
      `<au-accordion-item id="i3" open><span slot="heading">Three</span><button id="wide" type="button" style="inline-size:100%">Wide</button></au-accordion-item>`,
    ].join('');
    await openModuleFixture(page, MODULES, ROW('', items));
    await page.locator('#before').focus();

    const reached = new Set<string>();
    for (let press = 0; press < 12 && reached.size < 3; press += 1) {
      await page.keyboard.press('Tab');
      const state = await focused(page);
      if (!['first', 'last', 'wide'].includes(state.at)) continue;
      reached.add(state.at);
      expect(state.ring, `${state.at} must show a focus ring`).toBe(true);
      const sides = await page.evaluate((id) => {
        const button = document.getElementById(id) as HTMLElement;
        const content = button
          .closest('au-accordion-item')
          ?.shadowRoot?.querySelector('[part="content"]') as HTMLElement;
        const style = getComputedStyle(button);
        const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        const b = button.getBoundingClientRect();
        const c = content.getBoundingClientRect();
        return {
          ring,
          top: b.top - ring - c.top,
          bottom: c.bottom - (b.bottom + ring),
          start: b.left - ring - c.left,
          end: c.right - (b.right + ring),
        };
      }, state.at);
      expect(sides.ring, `${state.at} ring size`).toBeGreaterThanOrEqual(4);
      for (const side of ['top', 'bottom', 'start', 'end'] as const) {
        expect(sides[side], `${state.at} ${side}`).toBeGreaterThanOrEqual(-0.5);
      }
    }
    expect([...reached].sort()).toEqual(['first', 'last', 'wide']);
  });
});

test.describe('Given the Variants story in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-6.AD18 When the Variants story is shown in the ${name} theme, Then axe is clean and the enabled and disabled headings reach 4.5:1`, async ({
      page,
      request,
    }) => {
      await openStoryAt(page, request, TITLE, 'Variants', 'au-accordion-item >> nth=0');
      await applyTheme(page, theme, scheme);
      await frames(page, 3);
      expect(await page.locator('au-accordion-item').count()).toBeGreaterThanOrEqual(3);
      await expectNoSeriousViolations(page);

      const canvas = await probe(page, 'background', 'var(--aurora-color-canvas)');
      for (const variant of ['enabled', 'disabled']) {
        const color = await page.evaluate((value) => {
          const heading = document
            .querySelector(`au-accordion-item[data-variant="${value}"]`)
            ?.shadowRoot?.querySelector('[part="heading"]');
          return heading ? getComputedStyle(heading).color : null;
        }, variant);
        expect(color, `[data-variant="${variant}"] must be in the Variants story`).not.toBeNull();
        expect(
          contrast(color as string, canvas),
          `${variant} heading contrast`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  for (const name of ['Playground', 'Usage']) {
    test(`AC-6.AD18 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openStoryAt(page, request, TITLE, name, 'au-accordion-item >> nth=0');
      await frames(page, 3);
      await expectNoSeriousViolations(page);
    });
  }
});

test.describe('Given forced colors', () => {
  test('AC-6.AD19 When forced colors are active, Then the summary is CanvasText, the disabled one GrayText, the item border CanvasText and the focus outline Highlight', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openModuleFixture(
      page,
      MODULES,
      ROW(
        '',
        `${item(1)}<au-accordion-item id="d" disabled><span slot="heading">Disabled</span><p>Text</p></au-accordion-item>`,
      ),
    );
    expect(await shadowStyle(page, '#i1', 'summary', 'color')).toBe(
      await probe(page, 'color', 'CanvasText'),
    );
    expect(await shadowStyle(page, '#d', 'summary', 'color')).toBe(
      await probe(page, 'color', 'GrayText'),
    );
    expect(await shadowStyle(page, '#i1', 'details', 'border-block-end-color')).toBe(
      await probe(page, 'color', 'CanvasText'),
    );
    expect(
      parseFloat(await shadowStyle(page, '#i1', 'details', 'border-block-end-width')),
    ).toBeGreaterThanOrEqual(1);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect((await focused(page)).at).toBe('i1:summary');
    expect(await shadowStyle(page, '#i1', 'summary', 'outline-color')).toBe(
      await probe(page, 'color', 'Highlight'),
    );
  });
});

test.describe('Given right-to-left text', () => {
  test('AC-6.AD20 When the page is right-to-left, Then the chevron sits before the heading and rotates open; in LTR it sits after', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      MODULES,
      `<div dir="rtl" id="rtl"><au-accordion id="acc">${item(1)}</au-accordion></div>
       <div dir="ltr" id="ltr"><au-accordion id="lacc">${item(2)}</au-accordion></div>`,
    );
    await page.evaluate(() => {
      for (const id of ['acc', 'lacc'])
        document.getElementById(id)?.style.setProperty('--aurora-accordion-duration', '0s');
    });
    await expect
      .poll(async () => (await box(page, '#i1', '[part="chevron"]')).width, POLL)
      .toBeGreaterThan(0);

    const rtl = {
      chevron: centerX(await box(page, '#i1', '[part="chevron"]')),
      heading: centerX(await box(page, '#i1', '[part="heading"]')),
    };
    expect(rtl.chevron).toBeLessThan(rtl.heading);
    const ltr = {
      chevron: centerX(await box(page, '#i2', '[part="chevron"]')),
      heading: centerX(await box(page, '#i2', '[part="heading"]')),
    };
    expect(ltr.chevron).toBeGreaterThan(ltr.heading);

    const closed = await shadowStyle(page, '#i1', '[part="chevron"]', 'transform');
    await page.evaluate(() => {
      (document.getElementById('i1') as HTMLElement & { open: boolean }).open = true;
    });
    await expect
      .poll(() => shadowStyle(page, '#i1', '[part="chevron"]', 'transform'), POLL)
      .not.toBe(closed);
  });
});

test.describe('Given accordion packaging', () => {
  test('AC-6.AD21 When only the two accordion modules are imported, Then both are defined, au-icon is not and single mode works with real clicks', async ({
    page,
  }) => {
    await openModuleFixture(page, MODULES, ROW('mode="single"', THREE()));
    expect(
      await page.evaluate(() => ({
        accordion: customElements.get('au-accordion') !== undefined,
        item: customElements.get('au-accordion-item') !== undefined,
        icon: customElements.get('au-icon'),
      })),
    ).toEqual({ accordion: true, item: true, icon: undefined });

    await page.locator('#i1 summary').click();
    await expect(page.locator('#i1')).toHaveAttribute('open', '', POLL);
    await page.locator('#i2 summary').click();
    await expect(page.locator('#i2')).toHaveAttribute('open', '', POLL);
    await expect(page.locator('#i1')).not.toHaveAttribute('open', '', POLL);
  });

  test('AC-6.AD21 When only au-accordion-item is imported, Then a standalone item opens and closes with clicks', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-accordion-item', item(1));
    expect(await page.evaluate(() => customElements.get('au-accordion'))).toBeUndefined();
    await page.locator('#i1 summary').click();
    await expect(page.locator('#i1')).toHaveAttribute('open', '', POLL);
    await page.locator('#i1 summary').click();
    await expect(page.locator('#i1')).not.toHaveAttribute('open', '', POLL);
  });
});

test.describe('Given the au-accordion stories', () => {
  test('AC-6.AD22 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
    expect(await listStoryNames(request, 'Data Display/Accordion Item')).toEqual([]);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="multiple"]');
    for (const section of [
      'multiple',
      'single',
      'heading-level',
      'disabled',
      'deep-link',
      'nested',
      'standalone-item',
      'animation',
      'events',
      'rtl',
      'theming',
    ]) {
      await expect(page.locator(`[data-section="${section}"]`)).toHaveCount(1);
    }
    const disabled = await page.evaluate(() => {
      const preview = (
        window as unknown as {
          __STORYBOOK_PREVIEW__?: {
            currentRender?: { story?: { parameters?: { controls?: { disable?: boolean } } } };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      return preview?.currentRender?.story?.parameters?.controls?.disable;
    });
    expect(disabled).toBe(true);
  });
});
