import AxeBuilder from '@axe-core/playwright';
import { expect, test, type ElementHandle, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import { grantClipboard, readClipboard, removeAsyncClipboard } from './helpers/clipboard';
import { announcerContent, announcerElement } from './helpers/live-announcer';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  applyTheme,
  axSubtree,
  expectNoSeriousViolations,
  flattenAx,
  focusChain,
  openStoryAt,
  probe,
  shadowStyle,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/Code Block';
const POLL = { timeout: 2000 };

declare global {
  interface Window {
    __cbEvents?: Array<{ target: string; origin: string; ok: boolean }>;
    __cbHighlight?: (request: { code: string }) => unknown;
  }
}

/** Every `au-copy` that reaches the document, with its target and its composed-path origin. */
const recordCopyEvents = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.__cbEvents = [];
    document.addEventListener('au-copy', (event) => {
      const describe = (node: EventTarget | undefined): string =>
        node instanceof Element ? node.tagName.toLowerCase() : '#other';
      window.__cbEvents?.push({
        target: describe(event.target ?? undefined),
        origin: describe(event.composedPath()[0]),
        ok: (event as CustomEvent<{ ok: boolean }>).detail.ok,
      });
    });
  });

/** The element in a block's shadow root that has this part. */
async function inner(page: Page, host: string, part: string): Promise<ElementHandle<HTMLElement>> {
  const handle = await page.evaluateHandle(
    ([hostSelector, partName]) =>
      document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(`[part="${partName as string}"]`),
    [host, part] as const,
  );
  const element = handle.asElement() as ElementHandle<HTMLElement> | null;
  if (!element) throw new Error(`${host} has no [part="${part}"]`);
  return element;
}

/** An attribute of an element in a block's shadow root, or null. */
const innerAttribute = (
  page: Page,
  host: string,
  part: string,
  name: string,
): Promise<string | null> =>
  page.evaluate(
    ([hostSelector, partName, attribute]) =>
      document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(`[part="${partName as string}"]`)
        ?.getAttribute(attribute as string) ?? null,
    [host, part, name] as const,
  );

const hostHas = (page: Page, host: string, name: string): Promise<boolean> =>
  page.evaluate(
    ([selector, attribute]) =>
      document.querySelector(selector as string)?.hasAttribute(attribute as string) ?? false,
    [host, name] as const,
  );

/** The text of the shadow `code` element: what is displayed, and what a copy must hold. */
const displayedCode = (page: Page, host = 'au-code-block'): Promise<string> =>
  page.evaluate(
    (selector) =>
      document.querySelector(selector)?.shadowRoot?.querySelector('[part="code"]')?.textContent ??
      '',
    host,
  );

const openCodeStory = (
  page: Page,
  request: Parameters<typeof openStoryAt>[1],
  name: string,
): Promise<void> => openStoryAt(page, request, TITLE, name, 'au-code-block >> nth=0');

/** Waits for the fixture's own script, which sets `window.__ready`. */
const fixtureReady = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => window.__ready === true);

/** Runs in the page once `au-code-block` is defined, then marks the fixture ready. */
const fixtureScript = (setup: string): string => `
<script type="module">
  await customElements.whenDefined('au-code-block');
  ${setup}
  window.__ready = true;
</script>`;

const LONG_LINE = 'x'.repeat(200);

const OVERFLOW_MARKUP = `
  <button id="before">before</button>
  <div id="box" style="inline-size: 320px"><au-code-block id="b" code-label="  " code="${LONG_LINE}"></au-code-block></div>
  <button id="after">after</button>`;

test.describe('Given au-code-block in the Playground story', () => {
  test('AC-6.CB23 When the copy button is clicked, Then the clipboard, au-copy, the status and the announcer agree', async ({
    page,
    request,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await openCodeStory(page, request, 'Playground');
    await recordCopyEvents(page);

    await page.locator('au-code-block [part="copy-button"]').click();

    expect(await readClipboard(page)).toBe(await displayedCode(page));
    expect(await readClipboard(page)).not.toBe('');
    await expect.poll(() => page.evaluate(() => window.__cbEvents?.length ?? 0), POLL).toBe(1);
    expect(await page.evaluate(() => window.__cbEvents)).toEqual([
      { target: 'au-code-block', origin: 'au-code-block', ok: true },
    ]);
    const status = page.locator('au-code-block [part="copy-status"]');
    await expect(status).toBeVisible();
    await expect(status).toHaveText('Copied');
    await expect.poll(() => announcerContent(page), POLL).toBe('Copied');
    const node = await axNode(page, await announcerElement(page));
    expect(node.role).toBe('status');
    expect(node.ignored).toBe(false);
  });
});

test.describe('Given au-code-block as a keyboard target', () => {
  test('AC-6.CB24 When Tab is pressed through an overflowing block, Then the button then the named scroll region take focus and the keys work', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await openModuleFixture(page, ['au-code-block'], OVERFLOW_MARKUP);
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(true);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#b > button');
    const outline = await shadowStyle(page, '#b', '[part="copy-button"]', 'outline-style');
    const outlineWidth = await shadowStyle(page, '#b', '[part="copy-button"]', 'outline-width');
    expect(outline).not.toBe('none');
    expect(parseFloat(outlineWidth)).toBeGreaterThan(0);

    await page.keyboard.press('Enter');
    await expect.poll(() => readClipboard(page), POLL).toBe(LONG_LINE);
    await page.evaluate(() => navigator.clipboard.writeText('stale'));
    await page.keyboard.press('Space');
    await expect.poll(() => readClipboard(page), POLL).toBe(LONG_LINE);

    await page.keyboard.press('Tab');
    expect(await innerAttribute(page, '#b', 'scroller', 'tabindex')).toBe('0');
    expect(
      await page.evaluate(() =>
        document.querySelector('#b')?.shadowRoot?.activeElement?.getAttribute('part'),
      ),
    ).toBe('scroller');
    const scroller = await inner(page, '#b', 'scroller');
    const scrollerNode = await axNode(page, scroller);
    expect(scrollerNode.role).toBe('group');
    expect(scrollerNode.name).toBe('Code');

    await page.keyboard.press('ArrowRight');
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollLeft), POLL)
      .toBeGreaterThan(0);
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#after');

    await page.locator('#b').evaluate((host) => {
      (host as HTMLElement & { label?: string }).label = 'install.sh';
    });
    await expect
      .poll(async () => (await axNode(page, await inner(page, '#b', 'scroller'))).name, POLL)
      .toBe('install.sh');
  });

  test('AC-6.CB24 When the line is short, Then the scroller is not a tab stop and has no role or name', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-code-block'],
      `<button id="before">before</button><au-code-block id="b" code="short"></au-code-block><button id="after">after</button>`,
    );
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#b > button');
    for (const attribute of ['tabindex', 'role', 'aria-label']) {
      expect(await innerAttribute(page, '#b', 'scroller', attribute)).toBeNull();
    }
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#after');
  });

  test('AC-6.CB25 When the size, the wrap or the code changes, Then the focusable region follows the overflow, and keeps while focused', async ({
    page,
  }) => {
    await openModuleFixture(page, ['au-code-block'], OVERFLOW_MARKUP);
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(true);

    await page.locator('#box').evaluate((box) => {
      (box as HTMLElement).style.inlineSize = '2000px';
    });
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(false);
    expect(await innerAttribute(page, '#b', 'scroller', 'tabindex')).toBeNull();

    await page.locator('#box').evaluate((box) => {
      (box as HTMLElement).style.inlineSize = '320px';
    });
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(true);

    await page.locator('#b').evaluate((host) => {
      (host as HTMLElement & { wrap: boolean }).wrap = true;
    });
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(false);
    expect(await innerAttribute(page, '#b', 'scroller', 'tabindex')).toBeNull();

    // The code element is observed: the scroller does not change size when the code grows.
    await page.locator('#b').evaluate((host) => {
      const block = host as HTMLElement & { wrap: boolean; code: string };
      block.wrap = false;
      block.code = 'short';
    });
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(false);
    await page.locator('#b').evaluate((host) => {
      (host as HTMLElement & { code: string }).code = 'y'.repeat(300);
    });
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(true);
    expect(await innerAttribute(page, '#b', 'scroller', 'tabindex')).toBe('0');

    // Focused: the attributes stay when the overflow ends, and go when focus leaves.
    await (await inner(page, '#b', 'scroller')).evaluate((element) => element.focus());
    await page.locator('#b').evaluate((host) => {
      (host as HTMLElement & { wrap: boolean }).wrap = true;
    });
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(await innerAttribute(page, '#b', 'scroller', 'tabindex')).toBe('0');
    await page.keyboard.press('Tab');
    await expect.poll(() => innerAttribute(page, '#b', 'scroller', 'tabindex'), POLL).toBeNull();
    expect(await hostHas(page, '#b', 'scrollable')).toBe(false);
  });
});

const TABS_MARKUP = (second: string): string => `
  <au-tabs aria-label="Package manager">
    <au-tab slot="tab" value="npm">npm</au-tab>
    <au-tab slot="tab" value="pnpm">pnpm</au-tab>
    <au-tab-panel value="npm" no-tab-stop>
      <au-code-block id="first" code="${'a'.repeat(300)}"></au-code-block>
    </au-tab-panel>
    <au-tab-panel value="pnpm" no-tab-stop>${second}</au-tab-panel>
  </au-tabs>`;

test.describe('Given au-code-block inside au-tabs', () => {
  test('AC-6.CB26 When the second tab is selected, Then its block measures, copies its own code and axe is clean', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    const secondCode = 'b'.repeat(300);
    await openModuleFixture(
      page,
      ['au-tabs', 'au-tab', 'au-tab-panel', 'au-code-block'],
      TABS_MARKUP(`<au-code-block id="second" code="${secondCode}"></au-code-block>`),
    );
    await expect.poll(() => innerAttribute(page, '#first', 'scroller', 'tabindex'), POLL).toBe('0');

    const hiddenBox = await page.locator('#second').evaluate((host) => {
      const rect = host.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(hiddenBox).toEqual({ width: 0, height: 0 });
    expect(await innerAttribute(page, '#second', 'scroller', 'tabindex')).toBeNull();

    await page.locator('au-tab[value="pnpm"]').click();
    await expect
      .poll(() => innerAttribute(page, '#second', 'scroller', 'tabindex'), POLL)
      .toBe('0');
    await page.locator('#second [part="copy-button"]').click();
    await expect.poll(() => readClipboard(page), POLL).toBe(secondCode);
    // A module fixture has no document title or language: axe covers the tab set only.
    const results = await new AxeBuilder({ page })
      .include('au-tabs')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);

    await page.locator('au-tab[value="npm"]').click();
    await expect.poll(() => innerAttribute(page, '#first', 'scroller', 'tabindex'), POLL).toBe('0');
  });

  test('AC-6.CB26 When the second block is wrapped in a template, Then it does not exist before selection and measures after', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-tabs', 'au-tab', 'au-tab-panel', 'au-code-block'],
      TABS_MARKUP(
        `<template><au-code-block id="second" code="${'b'.repeat(300)}"></au-code-block></template>`,
      ),
    );
    const count = (): Promise<number> =>
      page.evaluate(
        () => document.querySelectorAll('au-tab-panel[value="pnpm"] au-code-block').length,
      );
    expect(await count()).toBe(0);
    await page.locator('au-tab[value="pnpm"]').click();
    await expect.poll(count, POLL).toBe(1);
    await expect
      .poll(() => innerAttribute(page, '#second', 'scroller', 'tabindex'), POLL)
      .toBe('0');
  });
});

/** A page-script highlighter: `const` is a keyword. It returns tokens for the whole code. */
const PAGE_HIGHLIGHTER = `
  const highlight = ({ code }) => {
    const tokens = [];
    let rest = code;
    while (rest.length > 0) {
      const found = rest.indexOf('const');
      if (found < 0) { tokens.push({ text: rest }); break; }
      if (found > 0) tokens.push({ text: rest.slice(0, found) });
      tokens.push({ text: 'const', scope: 'keyword' });
      rest = rest.slice(found + 5);
    }
    return tokens;
  };`;

const SELECTION_SOURCE = 'const a = 1;\n\tconst b = 2;\n\n  return a + b;';

const SELECTION_FIXTURE = `<au-code-block id="b" line-numbers highlight-lines="2"></au-code-block>${fixtureScript(`
  ${PAGE_HIGHLIGHTER}
  const block = document.querySelector('#b');
  block.code = ${JSON.stringify(SELECTION_SOURCE)};
  block.highlighter = highlight;
`)}`;

test.describe('Given au-code-block with line numbers, copied by selection', () => {
  test('AC-6.CB27 When the code is selected by a range or a drag and copied, Then the clipboard holds the source and the gutter is shown', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await openModuleFixture(page, ['au-code-block'], SELECTION_FIXTURE);
    await fixtureReady(page);
    await expect.poll(() => hostHas(page, '#b', 'highlighted'), POLL).toBe(true);
    expect(await displayedCode(page, '#b')).toBe(SELECTION_SOURCE);

    await page.evaluate(() => navigator.clipboard.writeText('stale'));
    await page.evaluate(() => {
      const code = document.querySelector('#b')?.shadowRoot?.querySelector('[part="code"]');
      if (!code) throw new Error('no code element');
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = document.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    });
    await page.keyboard.press('ControlOrMeta+C');
    await expect.poll(() => readClipboard(page), POLL).toBe(SELECTION_SOURCE);

    await page.evaluate(() => {
      document.getSelection()?.removeAllRanges();
      return navigator.clipboard.writeText('stale');
    });
    const points = await page.evaluate(() => {
      const code = document.querySelector('#b')?.shadowRoot?.querySelector('[part="code"]');
      if (!code) throw new Error('no code element');
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if ((node.textContent ?? '').replace(/\n/g, '') !== '') texts.push(node as Text);
      }
      const first = texts[0] as Text;
      const last = texts[texts.length - 1] as Text;
      const start = document.createRange();
      start.setStart(first, 0);
      start.setEnd(first, 1);
      const end = document.createRange();
      end.setStart(last, last.data.length - 1);
      end.setEnd(last, last.data.length);
      const a = start.getBoundingClientRect();
      const b = end.getBoundingClientRect();
      return {
        from: { x: a.left + 1, y: a.top + a.height / 2 },
        to: { x: b.right - 1, y: b.top + b.height / 2 },
      };
    });
    await page.mouse.move(points.from.x, points.from.y);
    await page.mouse.down();
    await page.mouse.move(points.to.x, points.to.y, { steps: 10 });
    await page.mouse.up();
    await page.keyboard.press('ControlOrMeta+C');
    await expect.poll(() => readClipboard(page), POLL).toBe(SELECTION_SOURCE);

    const gutter = await shadowStyle(page, '#b', '[part~="line"]', 'content', '::before');
    expect(gutter).not.toBe('none');
    expect(gutter).not.toBe('normal');
  });

  test('AC-6.CB28 When the AX tree is walked depth first, Then no line number is read and token spans add no role', async ({
    page,
  }) => {
    await openModuleFixture(page, ['au-code-block'], SELECTION_FIXTURE);
    await fixtureReady(page);
    await expect.poll(() => hostHas(page, '#b', 'highlighted'), POLL).toBe(true);

    const root = await axSubtree(page, 'code');
    expect(root).not.toBeNull();
    const nodes = flattenAx(root as NonNullable<typeof root>).filter((node) => !node.ignored);
    const below = nodes.slice(1);
    const texts = below.filter((node) => node.role === 'StaticText').map((node) => node.name);
    for (const name of texts) expect(name).not.toMatch(/^\d+$/);
    expect(texts.join('').replace(/\n/g, '')).toBe(SELECTION_SOURCE.replace(/\n/g, ''));
    const roles = new Set(below.map((node) => node.role));
    for (const role of roles) expect(['StaticText', 'InlineTextBox', 'mark']).toContain(role);
    expect(below.filter((node) => node.role === 'mark')).toHaveLength(1);
  });
});

/** WCAG contrast of two computed colors (`rgb()`, `rgba()` or `color(srgb ...)`). */
function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (value.startsWith('color(srgb')) {
    const [r = 0, g = 0, b = 0, a = 1] = numbers;
    return [r * 255, g * 255, b * 255, a];
  }
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return [r, g, b, a];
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

/** The scopes of the spec section 4 palette that have a default color. */
const COLORED_SCOPES = [
  'comment',
  'keyword',
  'tag',
  'string',
  'inserted',
  'number',
  'constant',
  'regexp',
  'attribute',
  'deleted',
] as const;

test.describe('Given au-code-block in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-6.CB29 When the Variants story is shown in the ${name} theme, Then axe is clean and the palette reaches 4.5:1`, async ({
      page,
      request,
    }) => {
      await openCodeStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await expect(page.locator('au-code-block')).toHaveCount(10);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
      await expect.poll(() => page.locator('au-code-block[highlighted]').count(), POLL).toBe(6);
      await expectNoSeriousViolations(page);

      const colors = await page.evaluate((scopes) => {
        const style = (element: Element | null | undefined, pseudo?: string) =>
          element ? getComputedStyle(element, pseudo) : null;
        const blocks = Array.from(document.querySelectorAll('au-code-block'));
        const palette = document.querySelector('[data-variant="palette"] au-code-block');
        const root = palette?.shadowRoot;
        const mark = root?.querySelector('mark[part~="line-highlighted"]');
        const tokens: Record<string, string> = {};
        for (const block of blocks) {
          for (const scope of scopes) {
            const token = block.shadowRoot?.querySelector(`[part~="token-${scope}"]`);
            if (token) tokens[scope] = getComputedStyle(token).color;
          }
        }
        const labeled = blocks.find((block) => block.shadowRoot?.querySelector('[part="label"]'));
        const numbered = blocks.find((block) => block.hasAttribute('line-numbers'));
        const numberedRoot = numbered?.shadowRoot;
        return {
          surface: style(root?.querySelector('[part="base"]'))?.backgroundColor ?? '',
          text: style(root?.querySelector('[part="code"]'))?.color ?? '',
          highlight: style(mark)?.backgroundColor ?? '',
          label: style(labeled?.shadowRoot?.querySelector('[part="label"]'))?.color ?? '',
          header:
            style(labeled?.shadowRoot?.querySelector('[part="header"]'))?.backgroundColor ?? '',
          lineNumber: style(numberedRoot?.querySelector('[part~="line"]'), '::before')?.color ?? '',
          tokens,
        };
      }, COLORED_SCOPES);

      expect(channels(colors.surface)[3]).toBe(1);
      expect(channels(colors.highlight)[3]).toBe(1);
      expect(contrast(colors.text, colors.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colors.text, colors.highlight)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colors.label, colors.header)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colors.lineNumber, colors.surface)).toBeGreaterThanOrEqual(4.5);
      expect(Object.keys(colors.tokens).sort()).toEqual([...COLORED_SCOPES].sort());
      for (const scope of COLORED_SCOPES) {
        const color = colors.tokens[scope] as string;
        expect(contrast(color, colors.surface), `${scope} on the surface`).toBeGreaterThanOrEqual(
          4.5,
        );
        expect(
          contrast(color, colors.highlight),
          `${scope} on the highlight`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

test.describe('Given the other au-code-block stories', () => {
  for (const name of ['Playground', 'Usage']) {
    test(`AC-6.CB29 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openCodeStory(page, request, name);
      await expect(page.locator('au-code-block')).not.toHaveCount(0);
      await expectNoSeriousViolations(page);
    });
  }
});

test.describe('Given au-code-block under user preferences', () => {
  test('AC-6.CB30 When forced colors are active, Then the highlight uses Mark, the bar stays and tokens and focus use system colors', async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 380, height: 800 });
    await page.emulateMedia({ forcedColors: 'active' });
    await openCodeStory(page, request, 'Playground');
    await expect.poll(() => hostHas(page, 'au-code-block', 'highlighted'), POLL).toBe(true);

    const mark = '[part~="line-highlighted"]';
    expect(await shadowStyle(page, 'au-code-block', mark, 'background-color')).toBe(
      await probe(page, 'background', 'Mark'),
    );
    expect(
      parseFloat(await shadowStyle(page, 'au-code-block', mark, 'border-inline-start-width')),
    ).toBeGreaterThan(0);
    expect(await shadowStyle(page, 'au-code-block', '[part~="token-keyword"]', 'color')).toBe(
      await shadowStyle(page, 'au-code-block', '[part="code"]', 'color'),
    );

    await expect.poll(() => hostHas(page, 'au-code-block', 'scrollable'), POLL).toBe(true);
    await page.locator('au-code-block [part="copy-button"]').focus();
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() =>
        document.querySelector('au-code-block')?.shadowRoot?.activeElement?.getAttribute('part'),
      ),
    ).toBe('scroller');
    expect(await shadowStyle(page, 'au-code-block', '[part="scroller"]', 'outline-color')).toBe(
      await probe(page, 'color', 'Highlight'),
    );
  });

  test('AC-6.CB39 When reduced motion is requested and a copy succeeds, Then no transition or animation runs', async ({
    page,
    request,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openCodeStory(page, request, 'Playground');
    await page.locator('au-code-block [part="copy-button"]').click();
    await expect(page.locator('au-code-block [part="copy-status"]')).toHaveText('Copied');

    const motion = await page.evaluate(() => {
      const root = document.querySelector('au-code-block')?.shadowRoot;
      const durations = (element: Element | null | undefined): string[] =>
        element
          ? getComputedStyle(element)
              .transitionDuration.split(',')
              .map((value) => value.trim())
          : ['missing'];
      return {
        status: durations(root?.querySelector('[part="copy-status"]')),
        icon: durations(root?.querySelector('[part="copy-button"] au-icon')),
        animations: Array.from(
          root?.querySelectorAll('*') ?? [],
          (element) => getComputedStyle(element).animationName,
        ).filter((animation) => animation !== 'none'),
      };
    });
    expect(motion.status.length).toBeGreaterThan(0);
    for (const value of [...motion.status, ...motion.icon]) expect(value).toBe('0s');
    expect(motion.animations).toEqual([]);
  });

  test('AC-6.CB31 When printing, Then nothing is clipped and the copy control is hidden', async ({
    page,
  }) => {
    const lines = Array.from({ length: 30 }, (_, index) => `line ${index}`);
    lines[3] = 'z'.repeat(300);
    await openModuleFixture(
      page,
      ['au-code-block'],
      `<au-code-block id="b" label="print" style="--aurora-code-block-max-block-size: 4rem" code="${lines.join('&#10;')}"></au-code-block>`,
    );
    await expect.poll(() => hostHas(page, '#b', 'scrollable'), POLL).toBe(true);
    await page.emulateMedia({ media: 'print' });

    expect(await shadowStyle(page, '#b', '[part="copy-button"]', 'display')).toBe('none');
    expect(await shadowStyle(page, '#b', '[part="copy-status"]', 'display')).toBe('none');
    expect(await shadowStyle(page, '#b', '[part="scroller"]', 'max-block-size')).toBe('none');
    expect(await shadowStyle(page, '#b', '[part="scroller"]', 'overflow')).toBe('visible');
    expect(await shadowStyle(page, '#b', '[part="pre"]', 'white-space')).toBe('pre-wrap');
    const pre = await inner(page, '#b', 'pre');
    const sizes = await pre.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }));
    expect(sizes.scroll).toBeLessThanOrEqual(sizes.client + 1);
    expect(await shadowStyle(page, '#b', '[part="label"]', 'display')).not.toBe('none');
  });
});

test.describe('Given au-code-block layout rules', () => {
  test('AC-6.CB32 When an ancestor is right to left, Then the code stays left to right and the header mirrors', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-code-block'],
      `<div dir="rtl" style="inline-size: 600px"><au-code-block id="b" label="install.sh" line-numbers code="first line&#10;second line"></au-code-block></div>`,
    );
    await expect.poll(() => displayedCode(page, '#b'), POLL).toBe('first line\nsecond line');
    expect(await shadowStyle(page, '#b', '[part="pre"]', 'direction')).toBe('ltr');

    const geometry = await page.evaluate(() => {
      const root = document.querySelector('#b')?.shadowRoot;
      const rect = (selector: string) => root?.querySelector(selector)?.getBoundingClientRect();
      const scroller = rect('[part="scroller"]');
      const line = rect('[part~="line"]');
      const label = rect('[part="label"]');
      const button = rect('[part="copy-button"]');
      const text = root?.querySelector('[part~="line"]')?.lastChild;
      const range = document.createRange();
      if (text) range.selectNodeContents(text);
      const textRect = range.getBoundingClientRect();
      return {
        scrollerLeft: scroller?.left ?? NaN,
        lineLeft: line?.left ?? NaN,
        textLeft: textRect.left,
        labelCenter: label ? label.left + label.width / 2 : NaN,
        buttonCenter: button ? button.left + button.width / 2 : NaN,
      };
    });
    expect(geometry.lineLeft - geometry.scrollerLeft).toBeLessThan(2);
    expect(geometry.textLeft).toBeGreaterThan(geometry.lineLeft + 10);
    expect(geometry.buttonCenter).toBeLessThan(geometry.labelCenter);
  });

  test('AC-6.CB40 When a maximum block size is set, Then the scroller scrolls vertically from the keyboard', async ({
    page,
  }) => {
    const lines = Array.from({ length: 30 }, (_, index) => `line ${index}`).join('&#10;');
    await openModuleFixture(
      page,
      ['au-code-block'],
      `<au-code-block id="b" style="--aurora-code-block-max-block-size: 6rem" code="${lines}"></au-code-block>`,
    );
    await expect.poll(() => innerAttribute(page, '#b', 'scroller', 'tabindex'), POLL).toBe('0');
    const scroller = await inner(page, '#b', 'scroller');
    const sizes = await scroller.evaluate((element) => ({
      block: element.getBoundingClientRect().height,
      scroll: element.scrollHeight,
      client: element.clientHeight,
    }));
    expect(sizes.block).toBeLessThanOrEqual(96);
    expect(sizes.scroll).toBeGreaterThan(sizes.client);

    await scroller.evaluate((element) => element.focus());
    await page.keyboard.press('ArrowDown');
    await expect
      .poll(() => scroller.evaluate((element) => element.scrollTop), POLL)
      .toBeGreaterThan(0);
  });

  test('AC-6.CB41 When wrap and line numbers are set, Then long lines wrap with one counter per line and the copy has no extra newline', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    const source = `short&#10;${'w'.repeat(200)}&#10;end`;
    await openModuleFixture(
      page,
      ['au-code-block'],
      `<div style="inline-size: 300px"><au-code-block id="b" wrap line-numbers code="${source}"></au-code-block></div>`,
    );
    await expect.poll(() => displayedCode(page, '#b'), POLL).toContain('end');
    const scroller = await inner(page, '#b', 'scroller');
    const overflow = await scroller.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client + 1);

    const lines = await page.evaluate(() => {
      const items = Array.from(
        document.querySelector('#b')?.shadowRoot?.querySelectorAll('[part~="line"]') ?? [],
      );
      return items.map((line) => ({
        height: line.getBoundingClientRect().height,
        counter: getComputedStyle(line, '::before').content,
      }));
    });
    expect(lines).toHaveLength(3);
    expect(lines[1]?.height ?? 0).toBeGreaterThan(lines[0]?.height ?? Infinity);
    for (const line of lines) {
      expect(line.counter).not.toBe('none');
      expect(line.counter).not.toBe('normal');
    }

    await page.locator('#b [part="copy-button"]').click();
    await expect.poll(() => readClipboard(page), POLL).toContain('end');
    expect((await readClipboard(page)).split('\n')).toHaveLength(3);
  });
});

test.describe('Given au-code-block theming and packaging', () => {
  test('AC-6.CB33 When custom properties and ::part rules are applied, Then they reach the pre, a token and the parts', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-code-block'],
      `<style>
        au-code-block::part(copy-button) { outline: 1px solid rgb(7, 8, 9); }
        au-code-block::part(token-keyword) { border-block-end: 2px solid rgb(13, 14, 15); }
        au-code-block::part(line-highlighted) { outline: 2px dotted rgb(10, 11, 12); }
      </style>
      <au-code-block id="b" highlight-lines="1" style="--aurora-code-block-background: rgb(1, 2, 3); --aurora-code-block-token-keyword: rgb(4, 5, 6)"></au-code-block>${fixtureScript(`
        ${PAGE_HIGHLIGHTER}
        const block = document.querySelector('#b');
        block.code = 'const a = 1;';
        block.highlighter = highlight;
      `)}`,
    );
    await fixtureReady(page);
    await expect.poll(() => hostHas(page, '#b', 'highlighted'), POLL).toBe(true);

    expect(await shadowStyle(page, '#b', '[part="pre"]', 'background-color')).toBe('rgb(1, 2, 3)');
    expect(await shadowStyle(page, '#b', '[part~="token-keyword"]', 'color')).toBe('rgb(4, 5, 6)');
    expect(await shadowStyle(page, '#b', '[part="copy-button"]', 'outline-color')).toBe(
      'rgb(7, 8, 9)',
    );
    expect(await shadowStyle(page, '#b', '[part~="token-keyword"]', 'border-block-end-color')).toBe(
      'rgb(13, 14, 15)',
    );
    expect(await shadowStyle(page, '#b', '[part~="line-highlighted"]', 'outline-color')).toBe(
      'rgb(10, 11, 12)',
    );
  });

  test('AC-6.CB34 When only the au-code-block module is imported, Then it defines au-icon, renders the icon and copies', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await openModuleFixture(
      page,
      ['au-code-block'],
      '<au-code-block id="b" code="npm i x"></au-code-block>',
    );
    expect(
      await page.evaluate(() => [
        customElements.get('au-code-block') !== undefined,
        customElements.get('au-icon') !== undefined,
      ]),
    ).toEqual([true, true]);
    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Boolean(
              document
                .querySelector('#b')
                ?.shadowRoot?.querySelector('[part="copy-button"] au-icon')
                ?.shadowRoot?.querySelector('svg'),
            ),
          ),
        POLL,
      )
      .toBe(true);
    await page.locator('#b [part="copy-button"]').click();
    await expect.poll(() => readClipboard(page), POLL).toBe('npm i x');
  });

  test('AC-6.CB34 When the module has not loaded yet, Then the light-DOM code is visible, and after loading only the shadow code is', async ({
    page,
  }) => {
    await page.route('**/late-fixture.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><body>
          <button id="load">load</button>
          <au-code-block id="b"><pre id="light"><code>npm i late</code></pre></au-code-block>
          <script>document.querySelector('#load').addEventListener('click', () => import('/dist/components/au-code-block.js'));</script>
        </body></html>`,
      }),
    );
    await page.goto('/late-fixture.html');
    await expect(page.locator('#light')).toBeVisible();
    await expect(page.locator('#light')).toHaveText('npm i late');

    await page.locator('#load').click();
    await expect.poll(() => displayedCode(page, '#b'), POLL).toBe('npm i late');
    const box = await page.locator('#light').evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(box).toEqual({ width: 0, height: 0 });
  });

  test('AC-6.CB35 When the block is in a modal au-dialog without navigator.clipboard, Then it copies, returns focus and is announced', async ({
    page,
    context,
  }) => {
    await grantClipboard(context, 'both');
    await page.addInitScript(removeAsyncClipboard);
    await openModuleFixture(
      page,
      ['au-dialog', 'au-code-block'],
      `<button id="open">Open</button>
       <au-dialog id="dlg" label="Install"><au-code-block id="cb" code="npm i dialog"></au-code-block></au-dialog>
       <script type="module">document.querySelector('#open').addEventListener('click', () => document.querySelector('#dlg').show());</script>`,
    );
    await page.locator('#open').click();
    await expect
      .poll(() => page.evaluate(() => document.querySelector('#dlg')?.hasAttribute('open')), POLL)
      .toBe(true);

    await page.locator('#cb [part="copy-button"]').click();
    await expect.poll(() => readClipboard(page), POLL).toBe('npm i dialog');
    expect(await focusChain(page)).toBe('#cb > button');
    await expect.poll(() => announcerContent(page), POLL).toBe('Copied');
    const node = await axNode(page, await announcerElement(page));
    expect(node.role).toBe('status');
    expect(node.ignored).toBe(false);
    expect(node.ignoredReasons).toEqual([]);
  });
});

test.describe('Given the global code tokens (Step 8, TK-D6)', () => {
  const STYLES = '<link rel="stylesheet" href="/dist/styles.css">';
  const BLOCK = '<au-code-block id="b" code="const a = 1;"></au-code-block>';

  test('AC-8.TK6 When the code surface and code font tokens are set on the root, Then the block base and code font follow them', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-code-block'],
      `${STYLES}<style>:root { --aurora-color-code-surface: rgb(1, 2, 3); --aurora-font-family-code: monospace; }</style>${BLOCK}`,
    );
    expect(await shadowStyle(page, '#b', '[part="base"]', 'background-color')).toBe('rgb(1, 2, 3)');
    expect(await shadowStyle(page, '#b', '[part="pre"]', 'font-family')).toBe('monospace');
  });

  test('AC-8.TK6 When the text, border, muted and size code tokens are set on the root, Then the block follows each of them', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-code-block'],
      `${STYLES}<style>:root { --aurora-color-code-text: rgb(2, 3, 4); --aurora-color-code-border: rgb(5, 6, 7); --aurora-color-code-muted: rgb(8, 9, 10); --aurora-font-size-code: 11px; }</style>${BLOCK}`,
    );
    expect(await shadowStyle(page, '#b', '[part="base"]', 'color')).toBe('rgb(2, 3, 4)');
    expect(await shadowStyle(page, '#b', '[part="base"]', 'border-top-color')).toBe('rgb(5, 6, 7)');
    expect(await shadowStyle(page, '#b', '[part="header"]', 'color')).toBe('rgb(8, 9, 10)');
    expect(await shadowStyle(page, '#b', '[part="pre"]', 'font-size')).toBe('11px');
  });

  test('AC-8.TK6 When a component property is also set on the host, Then the host value wins', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-code-block'],
      `${STYLES}<style>:root { --aurora-color-code-surface: rgb(1, 2, 3); --aurora-font-family-code: monospace; }</style><au-code-block id="b" code="const a = 1;" style="--aurora-code-block-background: rgb(4, 5, 6); --aurora-code-block-font-family: serif"></au-code-block>`,
    );
    expect(await shadowStyle(page, '#b', '[part="base"]', 'background-color')).toBe('rgb(4, 5, 6)');
    expect(await shadowStyle(page, '#b', '[part="pre"]', 'font-family')).toBe('serif');
  });
});

test.describe('Given the au-code-block stories', () => {
  test('AC-6.CB36 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="source"]');
    for (const section of [
      'source',
      'language',
      'copy',
      'line-numbers',
      'highlight-lines',
      'wrap',
      'max-height',
      'highlighter',
      'tabs',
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
