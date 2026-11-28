import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { axNode, axSubtreeOf, flattenAxTree } from './helpers/ax';
import { paintThemedCanvas } from './helpers/contrast';
import { openModuleFixture } from './helpers/module-fixture';
import {
  THEMES,
  analyze,
  applyTheme,
  expectNoSeriousViolations,
  focusChain,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Data Display/List';
const MODULES = ['au-list', 'au-list-item', 'au-icon'];
const POLL = { timeout: 5000 };

const openListStory = (page: Page, request: APIRequestContext, name: string): Promise<void> =>
  openStoryAt(page, request, TITLE, name, 'au-list-item >> nth=0');

/**
 * Opens the Playground (so the Aurora tokens and the components are there) and replaces the story
 * with `markup`, for the criteria that need the theme tokens and their own fixture.
 */
async function openFixture(
  page: Page,
  request: APIRequestContext,
  markup: string,
  attributes: { dir?: string } = {},
): Promise<void> {
  await openListStory(page, request, 'Playground');
  await page.evaluate(
    ([html, dir]) => {
      const root = document.querySelector('#storybook-root') as HTMLElement;
      if (dir) root.setAttribute('dir', dir);
      root.innerHTML = html as string;
    },
    [markup, attributes.dir ?? ''] as const,
  );
  await page.evaluate(() =>
    Promise.all(['au-list', 'au-list-item'].map((tag) => customElements.whenDefined(tag))),
  );
  await expect(page.locator('au-list-item >> nth=0')).toBeVisible();
  await frames(page, 2);
}

/** Playwright pierces open shadow roots in CSS selectors: `#id a` is the link inside the item. */
const linkOf = (page: Page, id: string) => page.locator(`#${id} a`);

/** The element under a point, followed through the shadow roots of the hosts on the way. */
const deepElementFromPoint = (
  page: Page,
  x: number,
  y: number,
): Promise<{ localName: string; part: string | null; host: string | null }> =>
  page.evaluate(
    ([px, py]) => {
      let root: Document | ShadowRoot = document;
      let hit = root.elementFromPoint(px as number, py as number);
      let host: string | null = null;
      while (hit?.shadowRoot) {
        host = hit.id || hit.localName;
        const inner: Element | null = hit.shadowRoot.elementFromPoint(px as number, py as number);
        if (!inner || inner === hit) break;
        root = hit.shadowRoot;
        hit = inner;
      }
      return {
        localName: hit?.localName ?? '',
        part: hit?.getAttribute('part') ?? null,
        host,
      };
    },
    [x, y] as const,
  );

const partRect = (page: Page, id: string, part: string) =>
  page.evaluate(
    ([hostId, partName]) => {
      const target = document
        .querySelector(`#${hostId as string}`)
        ?.shadowRoot?.querySelector(`[part~="${partName as string}"]`);
      if (!target) throw new Error(`not found: #${hostId as string} ${partName as string}`);
      const { left, right, top, bottom, width, height } = target.getBoundingClientRect();
      return {
        left,
        right,
        top,
        bottom,
        width,
        height,
        centerX: left + width / 2,
        centerY: top + height / 2,
      };
    },
    [id, part] as const,
  );

/** A computed property of a part inside an item, optionally of a pseudo-element. */
const partStyle = (
  page: Page,
  id: string,
  part: string,
  property: string,
  pseudo: string | null = null,
): Promise<string> =>
  page.evaluate(
    ([hostId, partName, prop, pseudoElement]) => {
      const target = document
        .querySelector(`#${hostId as string}`)
        ?.shadowRoot?.querySelector(`[part~="${partName as string}"]`);
      if (!target) throw new Error(`not found: #${hostId as string} ${partName as string}`);
      return getComputedStyle(
        target,
        (pseudoElement as string | null) ?? undefined,
      ).getPropertyValue(prop as string);
    },
    [id, part, property, pseudo] as const,
  );

const hostStyle = (page: Page, id: string, property: string): Promise<string> =>
  page.evaluate(
    ([hostId, prop]) =>
      getComputedStyle(document.querySelector(`#${hostId as string}`) as Element).getPropertyValue(
        prop as string,
      ),
    [id, property] as const,
  );

/** The computed value of a declaration, resolved on a probe element under the current page state. */
const resolved = (page: Page, property: string, value: string): Promise<string> =>
  page.evaluate(
    ([prop, expression]) => {
      const element = document.createElement('div');
      element.style.setProperty(prop as string, expression as string);
      document.body.append(element);
      const computed = getComputedStyle(element).getPropertyValue(prop as string);
      element.remove();
      return computed;
    },
    [property, value] as const,
  );

/** Channels 0..255 and alpha of a computed color (`rgb()`, `rgba()` or `color(srgb ...)`). */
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

function contrast(foreground: string, background: [number, number, number, number]): number {
  const a = luminance(channels(foreground));
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** `surface` composited over `canvas`, as an opaque color. */
function composite(
  surface: string,
  canvas: [number, number, number, number],
): [number, number, number, number] {
  const [r, g, b, a] = channels(surface);
  return [r * a + canvas[0] * (1 - a), g * a + canvas[1] * (1 - a), b * a + canvas[2] * (1 - a), 1];
}

/** The module fixture of AC-9.LS10 and LS11: a named list, a link row with every slot, a static row. */
const MODULE_LIST = `<button id="before">Before</button>
<h2 id="h">Modules</h2>
<au-list id="list" aria-labelledby="h">
  <au-list-item id="tween" href="#target-1">
    <au-icon slot="leading" icon="info" decorative></au-icon>
    Tween
    <span slot="description">Interpolates values</span>
    <span slot="trailing">3 min</span>
  </au-list-item>
  <au-list-item id="spring">Spring</au-list-item>
  <au-list-item id="easing" href="#target-2">Easing</au-list-item>
</au-list>
<button id="after">After</button>
<div id="target-1">One</div><div id="target-2">Two</div>`;

test.describe('Given au-list in a module fixture', () => {
  test('AC-9.LS10 When the list is named from a heading, Then the AX tree has a named list of two listitems, a link named by its title and described by the subtitle, and axe is clean', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      MODULES,
      MODULE_LIST.replace(/<au-list-item id="easing"[^]*?<\/au-list-item>\n/, ''),
    );
    await expect(page.locator('au-list-item')).toHaveCount(2);
    await expect(page.locator('#tween a')).toHaveCount(1);
    await page.evaluate(() => {
      document.title = 'List';
      document.documentElement.lang = 'en';
    });
    await frames(page, 2);

    const handle = (await page.evaluateHandle(() => document.querySelector('#list'))).asElement();
    if (!handle) throw new Error('no list');
    const tree = await axSubtreeOf(page, handle);
    if (!tree) throw new Error('no AX node for the list');
    expect(tree.role).toBe('list');
    expect(tree.name).toBe('Modules');
    const visible = flattenAxTree(tree).filter((node) => !node.ignored);
    const items = visible.filter((node) => node.role === 'listitem');
    expect(items).toHaveLength(2);
    const [first, second] = items;
    const links = (node: typeof tree) =>
      flattenAxTree(node).filter((candidate) => !candidate.ignored && candidate.role === 'link');
    expect(links(first as typeof tree).map((link) => link.name.trim())).toEqual(['Tween']);
    expect(links(second as typeof tree)).toEqual([]);

    const linkHandle = (await linkOf(page, 'tween').elementHandle()) as NonNullable<
      Awaited<ReturnType<ReturnType<typeof linkOf>['elementHandle']>>
    >;
    const link = await axNode(page, linkHandle);
    expect(link.role).toBe('link');
    expect(link.name).toBe('Tween');
    expect(link.description).toBe('Interpolates values');
    expect(link.name).not.toContain('3 min');
    expect(link.description).not.toContain('3 min');

    const results = await analyze(
      new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']),
    );
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
    expect(
      results.violations.filter((violation) =>
        ['list', 'listitem', 'label-content-name-mismatch'].includes(violation.id),
      ),
    ).toEqual([]);
  });

  test('AC-9.LS13 When a disabled link row sits between two buttons, Then Tab skips it, its AX node is a disabled link, and a forced click does not navigate', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      MODULES,
      `<button id="b1">One</button>
       <au-list aria-label="Modules">
         <au-list-item id="off" href="#nope" disabled>Off</au-list-item>
       </au-list>
       <button id="b2">Two</button>`,
    );
    await expect(page.locator('#off a')).toHaveCount(1);
    await page.locator('#b1').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#b2');

    const handle = (await linkOf(page, 'off').elementHandle()) as NonNullable<
      Awaited<ReturnType<ReturnType<typeof linkOf>['elementHandle']>>
    >;
    const node = await axNode(page, handle);
    expect(node.role).toBe('link');
    expect(node.disabled).toBe(true);

    await page.locator('#off').click({ force: true });
    expect(await page.evaluate(() => location.hash)).toBe('');
  });

  test('AC-9.LS20 When only au-list.js and au-list-item.js are imported, Then au-icon is not defined, a new-tab row draws its inline icon, and a link row navigates', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-list', 'au-list-item'],
      `<au-list aria-label="Modules">
         <au-list-item id="tab" href="#x" target="_blank">New tab</au-list-item>
         <au-list-item id="go" href="#go-target">Go</au-list-item>
       </au-list>`,
    );
    await expect(page.locator('#tab a')).toHaveCount(1);
    expect(
      await page.evaluate(() => ({
        list: customElements.get('au-list') !== undefined,
        item: customElements.get('au-list-item') !== undefined,
        icon: customElements.get('au-icon'),
      })),
    ).toEqual({ list: true, item: true, icon: undefined });

    const svg = await page.evaluate(() => {
      const icon = document
        .querySelector('#tab')
        ?.shadowRoot?.querySelector('svg[part="new-tab-icon"]');
      const box = icon?.getBoundingClientRect();
      return { found: icon !== null && icon !== undefined, width: box?.width ?? 0 };
    });
    expect(svg.found).toBe(true);
    expect(svg.width).toBeGreaterThan(0);

    await page.locator('#go').click();
    expect(await page.evaluate(() => location.hash)).toBe('#go-target');
  });

  test('AC-9.LS20 When only au-list-item.js is imported and the item is outside a list, Then it renders and warns no-parent', async ({
    page,
  }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning') warnings.push(message.text());
    });
    await openModuleFixture(page, 'au-list-item', '<au-list-item id="solo">Solo</au-list-item>');
    await expect.poll(() => page.locator('#solo [part="label"]').count(), POLL).toBe(1);
    await expect
      .poll(
        () =>
          warnings.filter((text) => /^au-list-item: .*not a child of au-list/.test(text)).length,
        POLL,
      )
      .toBe(1);
  });
});

test.describe('Given au-list rows in the real page', () => {
  test('AC-9.LS11 When Tab is pressed from before the list, Then focus visits only the two links, each with one inset focus ring on its overlay, and item.focus() reaches the link only', async ({
    page,
    request,
  }) => {
    await openFixture(page, request, MODULE_LIST);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#tween > a');
    const ring = async () =>
      page.evaluate(() => {
        const host = document.activeElement as HTMLElement;
        const link = host.shadowRoot?.activeElement as HTMLElement;
        const style = getComputedStyle(link, '::after');
        return {
          style: style.outlineStyle,
          color: style.outlineColor,
          offset: parseFloat(style.outlineOffset),
          own: getComputedStyle(link).outlineStyle,
        };
      });
    const expectedColor = await probe(page, 'color', 'var(--aurora-focus-ring-color)');
    let state = await ring();
    expect(state.style).toBe('solid');
    expect(state.color).toBe(expectedColor);
    expect(state.offset).toBeLessThan(0);
    expect(state.own).toBe('none');

    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#easing > a');
    state = await ring();
    expect(state.style).toBe('solid');
    expect(state.color).toBe(expectedColor);
    expect(state.offset).toBeLessThan(0);

    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#after');

    await page.locator('#before').focus();
    await page.evaluate(() => (document.querySelector('#tween') as HTMLElement).focus());
    expect(await focusChain(page)).toBe('#tween > a');

    await page.locator('#before').focus();
    await page.evaluate(() => (document.querySelector('#spring') as HTMLElement).focus());
    expect(await focusChain(page)).toBe('#before');
  });

  test('AC-9.LS12 When any part of a link row is hit, Then the link receives it even under a positioned trailing element, a click or Enter navigates, and a router can cancel it', async ({
    page,
    request,
  }) => {
    await openFixture(
      page,
      request,
      `<au-list aria-label="Modules">
         <au-list-item id="row" href="#target-1">
           <au-icon slot="leading" icon="info" decorative></au-icon>
           Tween
           <span slot="description">Interpolates values</span>
           <span slot="trailing" style="position: relative">New</span>
         </au-list-item>
         <au-list-item id="second" href="#target-2">Second</au-list-item>
       </au-list>`,
    );

    const base = await partRect(page, 'row', 'base');
    const points: Array<[string, number, number]> = [];
    for (const part of ['leading', 'description', 'trailing']) {
      const rect = await partRect(page, 'row', part);
      points.push([part, rect.centerX, rect.centerY]);
    }
    points.push(['inline-end edge', base.right - 4, base.top + base.height / 2]);
    for (const [name, x, y] of points) {
      const hit = await deepElementFromPoint(page, x, y);
      expect(hit, `${name} hit`).toMatchObject({ localName: 'a', part: 'link', host: 'row' });
    }

    const trailing = await partRect(page, 'row', 'trailing');
    await page.mouse.click(trailing.centerX, trailing.centerY);
    expect(await page.evaluate(() => location.hash)).toBe('#target-1');

    await page.locator('#second a').focus();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => location.hash)).toBe('#target-2');

    await page.evaluate(() => {
      history.replaceState(null, '', '#start');
      (window as unknown as { __clicks: string[] }).__clicks = [];
      document.addEventListener('click', (event) => {
        event.preventDefault();
        (window as unknown as { __clicks: string[] }).__clicks.push(
          (event.target as HTMLElement).localName,
        );
      });
    });
    await page.mouse.click(trailing.centerX, trailing.centerY);
    expect(await page.evaluate(() => location.hash)).toBe('#start');
    expect(
      await page.evaluate(() => (window as unknown as { __clicks: string[] }).__clicks),
    ).toEqual(['au-list-item']);
  });

  test('AC-9.LS14 When dividers is set, Then every item but the first draws a border above it; size small is denser than medium', async ({
    page,
    request,
  }) => {
    const items = `<au-list-item id="a" href="#a">A</au-list-item>
      <au-list-item id="b" href="#b">B</au-list-item>
      <au-list-item id="c" href="#c">C</au-list-item>`;
    await openFixture(page, request, `<au-list aria-label="Divided" dividers>${items}</au-list>`);
    const border = await probe(page, 'border', 'var(--aurora-color-border)');
    expect(await hostStyle(page, 'a', 'border-block-start-width')).toBe('0px');
    for (const id of ['b', 'c']) {
      expect(
        parseFloat(await hostStyle(page, id, 'border-block-start-width')),
      ).toBeGreaterThanOrEqual(1);
      expect(await hostStyle(page, id, 'border-block-start-color')).toBe(border);
    }

    await openFixture(page, request, `<au-list aria-label="Plain">${items}</au-list>`);
    for (const id of ['a', 'b', 'c']) {
      expect(await hostStyle(page, id, 'border-block-start-width')).toBe('0px');
    }

    await openFixture(
      page,
      request,
      `<au-list aria-label="Medium"><au-list-item id="m" href="#m">M</au-list-item></au-list>
       <au-list aria-label="Small" size="small"><au-list-item id="s" href="#s">S</au-list-item></au-list>`,
    );
    expect(await partStyle(page, 's', 'base', 'padding-block-start')).toBe(
      await resolved(page, 'padding-block-start', 'var(--aurora-spacing-extra-small)'),
    );
    const medium = await partRect(page, 'm', 'base');
    const small = await partRect(page, 's', 'base');
    expect(small.height).toBeLessThan(medium.height);
  });

  test('AC-9.LS15 When an item is current, Then it has an inline-start indicator of the configured thickness in the primary color and a semibold title; others have neither', async ({
    page,
    request,
  }) => {
    await openFixture(
      page,
      request,
      `<au-list aria-label="Modules">
         <au-list-item id="now" href="#now" current="page">Now</au-list-item>
         <au-list-item id="other" href="#other">Other</au-list-item>
       </au-list>`,
    );
    const primary = await probe(page, 'color', 'var(--aurora-color-primary)');
    expect(await partStyle(page, 'now', 'base', 'border-inline-start-width')).toBe('3px');
    expect(await partStyle(page, 'now', 'base', 'border-inline-start-color')).toBe(primary);
    expect(
      parseInt(await partStyle(page, 'now', 'link', 'font-weight'), 10),
    ).toBeGreaterThanOrEqual(600);

    // The other item reserves the same width, so becoming current shifts nothing, but paints nothing.
    expect(channels(await partStyle(page, 'other', 'base', 'border-inline-start-color'))[3]).toBe(
      0,
    );
    expect(parseInt(await partStyle(page, 'other', 'link', 'font-weight'), 10)).toBeLessThan(600);
    const now = await partRect(page, 'now', 'link');
    const other = await partRect(page, 'other', 'link');
    expect(now.left).toBe(other.left);
  });

  test('AC-9.LS19 When the list is right to left, Then leading is on the right, trailing on the left and the indicator on the right edge', async ({
    page,
    request,
  }) => {
    await openFixture(
      page,
      request,
      `<au-list aria-label="Modules">
         <au-list-item id="row" href="#row" current="page">
           <span slot="leading">L</span>
           Title
           <span slot="trailing">T</span>
         </au-list-item>
       </au-list>`,
      { dir: 'rtl' },
    );
    const title = await partRect(page, 'row', 'link');
    const leading = await partRect(page, 'row', 'leading');
    const trailing = await partRect(page, 'row', 'trailing');
    expect(leading.centerX).toBeGreaterThan(title.centerX);
    expect(trailing.centerX).toBeLessThan(title.centerX);
    // The bar is the logical inline-start border of the row: it must be the right-hand one.
    expect(await partStyle(page, 'row', 'base', 'border-right-width')).toBe('3px');
    expect(await partStyle(page, 'row', 'base', 'border-left-width')).toBe('0px');
  });
});

test.describe('Given au-list under user preferences', () => {
  test('AC-9.LS17 When forced colors are active, Then link, text, disabled, indicator, divider and focus ring use system colors', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openFixture(
      page,
      request,
      `<au-list aria-label="Modules" dividers>
         <au-list-item id="link" href="#link">Link<span slot="description">About</span></au-list-item>
         <au-list-item id="current" href="#current" current="page">Current</au-list-item>
         <au-list-item id="off" href="#off" disabled>Off</au-list-item>
       </au-list>`,
    );
    const system = (color: string) => probe(page, 'color', color);
    expect(await partStyle(page, 'link', 'link', 'color')).toBe(await system('LinkText'));
    expect(await partStyle(page, 'link', 'description', 'color')).toBe(await system('CanvasText'));
    expect(await partStyle(page, 'off', 'link', 'color')).toBe(await system('GrayText'));
    expect(await partStyle(page, 'current', 'base', 'border-inline-start-color')).toBe(
      await system('Highlight'),
    );
    expect(
      parseFloat(await partStyle(page, 'current', 'base', 'border-inline-start-width')),
    ).toBeGreaterThan(0);
    expect(await hostStyle(page, 'current', 'border-block-start-color')).toBe(
      await system('CanvasText'),
    );

    await page.evaluate(() => (document.querySelector('#link') as HTMLElement).focus());
    const ring = await page.evaluate(() => {
      const host = document.activeElement as HTMLElement;
      const link = host.shadowRoot?.activeElement as HTMLElement;
      return getComputedStyle(link, '::after').outlineColor;
    });
    expect(ring).toBe(await system('Highlight'));
  });

  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    test(`AC-9.LS18 When reduced motion is ${reducedMotion}, Then the transition duration follows the preference and nothing animates`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await openFixture(
        page,
        request,
        `<au-list aria-label="Modules">
           <au-list-item id="row" href="#row" style="--aurora-list-item-transition-duration: 300ms">Row</au-list-item>
         </au-list>`,
      );
      const expected = reducedMotion === 'reduce' ? '0s' : '0.3s';
      expect(await partStyle(page, 'row', 'base', 'transition-duration')).toBe(expected);
      if (reducedMotion === 'reduce') {
        expect(await partStyle(page, 'row', 'link', 'transition-duration')).toBe('0s');
      }
      const animations = await page.evaluate(() =>
        Array.from(
          document.querySelector('#row')?.shadowRoot?.querySelectorAll('*') ?? [],
          (element) => getComputedStyle(element).animationName,
        ),
      );
      expect(animations.length).toBeGreaterThan(3);
      for (const name of animations) expect(name).toBe('none');
    });
  }
});

test.describe('Given au-list in every theme', () => {
  for (const appearance of THEMES) {
    test(`AC-9.LS16 When the Variants story is shown in ${appearance.name}, Then axe is clean and titles and descriptions reach 4.5:1, also on a hovered row`, async ({
      page,
      request,
    }) => {
      await openListStory(page, request, 'Variants');
      await applyTheme(page, appearance.theme, appearance.scheme);
      await paintThemedCanvas(page);
      await frames(page, 2);
      await expectNoSeriousViolations(page);

      const canvasColor = await probe(page, 'background', 'var(--aurora-color-canvas)');
      const canvas = composite(canvasColor, [255, 255, 255, 1]);
      const colors = () =>
        page.evaluate(() => {
          const color = (selector: string, part: string): string => {
            const target = document
              .querySelector(selector)
              ?.shadowRoot?.querySelector(`[part="${part}"]`);
            if (!target) throw new Error(`not found: ${selector} ${part}`);
            return getComputedStyle(target).color;
          };
          return {
            link: color('[data-variant="links"] au-list-item[href]', 'link'),
            linkDescription: color('[data-variant="links"] au-list-item[href]', 'description'),
            staticTitle: color('[data-variant="static"] au-list-item', 'label'),
            staticDescription: color('[data-variant="static"] au-list-item', 'description'),
            current: color('[data-variant="current"] au-list-item[current]', 'link'),
          };
        });
      for (const [name, color] of Object.entries(await colors())) {
        expect(contrast(color, canvas), `${name} on the canvas`).toBeGreaterThanOrEqual(4.5);
      }

      const hovered = page.locator('[data-variant="links"] au-list-item[href]').first();
      await hovered.hover();
      await frames(page, 3);
      const background = await hovered.evaluate(
        (host) =>
          getComputedStyle(host.shadowRoot?.querySelector('[part="base"]') as Element)
            .backgroundColor,
      );
      const surface = composite(background, canvas);
      const measured = await colors();
      for (const name of ['link', 'linkDescription'] as const) {
        expect(
          contrast(measured[name], surface),
          `${name} on the hovered row`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  for (const name of ['Playground', 'Usage']) {
    test(`AC-9.LS16 When the ${name} story is shown in the default theme, Then axe is clean`, async ({
      page,
      request,
    }) => {
      await openListStory(page, request, name);
      await frames(page, 2);
      await expectNoSeriousViolations(page);
    });
  }
});

test.describe('Given the au-list stories', () => {
  test('AC-9.LS21 When the catalogue is read, Then List has exactly Playground, Usage and Variants, au-list-item has none, and Usage has every section with its controls disabled', async ({
    page,
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
    expect(await listStoryNames(request, 'Data Display/List Item')).toEqual([]);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="static"]');
    for (const section of [
      'static',
      'leading-trailing',
      'description',
      'links',
      'current',
      'disabled',
      'new-tab',
      'navigation',
      'settings-control',
      'log',
      'dividers',
      'sizes',
      'naming',
      'router',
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
