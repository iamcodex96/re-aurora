import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  THEMES,
  applyTheme,
  expectNoViolationsIn,
  focusChain,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames } from './helpers/storybook';

/**
 * Phase 5 Step 8, section 10 (CD-D1 to CD-D4): the stretched-link card. One native `<a>` in the
 * card's heading carries the class `aurora-card-link`; its `::after` covers the card, so the whole
 * card is one link with one accessible name and one tab stop. The fixture is the `link-card` section
 * of the `Data Display/Card` `Usage` story. The link points at a fragment, so a click does not leave
 * the page.
 */
const TITLE = 'Data Display/Card';
const SECTION = '[data-section="link-card"]';
const CARD = `${SECTION} au-card`;
const LINK = `${SECTION} .aurora-card-link`;
const HEADING = 'Quarterly report';

async function openLinkCard(page: Page, request: Parameters<typeof openStoryAt>[1]): Promise<void> {
  await openStoryAt(page, request, TITLE, 'Usage', SECTION);
  await page.locator(CARD).scrollIntoViewIfNeeded();
  await expect(page.locator(CARD)).toBeVisible();
  await frames(page, 3);
}

/** Puts sequential focus navigation just before the card: the section's own heading, made focusable. */
async function focusBeforeCard(page: Page): Promise<void> {
  await page.evaluate((selector) => {
    const heading = document.querySelector<HTMLElement>(`${selector} .card-usage__heading h2`);
    if (!heading) throw new Error('The link-card section has no heading.');
    heading.tabIndex = -1;
    heading.focus();
  }, SECTION);
}

/** What `document.elementFromPoint` finds at a point, as a description of the page element. */
const hitAt = (page: Page, x: number, y: number): Promise<string> =>
  page.evaluate(
    ([px, py]) => {
      const element = document.elementFromPoint(px as number, py as number);
      if (!element) return 'none';
      if (element.classList.contains('aurora-card-link')) return 'link';
      return element.tagName.toLowerCase();
    },
    [x, y] as const,
  );

/** The card's `[part=container]` box, in page coordinates. */
const containerBox = (page: Page) =>
  page.locator(CARD).evaluate((host) => {
    const rect = host.shadowRoot?.querySelector('[part="container"]')?.getBoundingClientRect();
    if (!rect) throw new Error('No container part.');
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  });

test.describe('Given the link card', () => {
  test('AC-8.CD1 When elementFromPoint is read inside the card, Then the edges and the center hit the link, the footer button hits the button and a point outside does not hit the link', async ({
    page,
    request,
  }) => {
    await openLinkCard(page, request);
    const { x, y, width, height } = await containerBox(page);
    const inset = 4;
    const points = {
      top: [x + width / 2, y + inset],
      bottom: [x + width / 2, y + height - inset],
      start: [x + inset, y + height / 2],
      end: [x + width - inset, y + height / 2],
      center: [x + width / 2, y + height / 2],
    } as const;

    for (const [name, [px, py]] of Object.entries(points)) {
      expect(await hitAt(page, px, py), `the ${name} of the card`).toBe('link');
    }

    const button = await page.locator(`${CARD} au-button`).boundingBox();
    if (!button) throw new Error('The footer button is not visible.');
    expect(await hitAt(page, button.x + button.width / 2, button.y + button.height / 2)).toBe(
      'au-button',
    );
    expect(await hitAt(page, x - 8, y + height / 2)).not.toBe('link');
  });

  test('AC-8.CD2 When the accessibility tree is read, Then the card has one link named by its heading, the host is generic with no tabindex, and Tab goes link then footer button', async ({
    page,
    request,
  }) => {
    await openLinkCard(page, request);
    expect(await page.locator(`${CARD} a[href]`).count()).toBe(1);

    const link = await page.locator(LINK).elementHandle();
    if (!link) throw new Error('No link.');
    const node = await axNode(page, link);
    expect(node.role).toBe('link');
    expect(node.name).toBe(HEADING);

    const host = await page.locator(CARD).elementHandle();
    if (!host) throw new Error('No card host.');
    // Chromium reports an element with no role as `generic`, or as `none` when it leaves it out of the tree.
    expect(['generic', 'none']).toContain((await axNode(page, host)).role);
    expect(await page.locator(CARD).getAttribute('tabindex')).toBeNull();

    await focusBeforeCard(page);
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toMatch(/\ba$/);
    expect(
      await page.evaluate(() => document.activeElement?.classList.contains('aurora-card-link')),
    ).toBe(true);
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('au-button > button');
  });

  test('AC-8.CD3 When the link is focused by Tab, Then its ::after has a solid, inset ring in the focus color, the container is positioned, and a mouse click shows no ring', async ({
    page,
    request,
  }) => {
    await openLinkCard(page, request);
    expect(
      await page
        .locator(CARD)
        .evaluate(
          (host) =>
            getComputedStyle(host.shadowRoot?.querySelector('[part="container"]') as Element)
              .position,
        ),
    ).toBe('relative');

    await focusBeforeCard(page);
    await page.keyboard.press('Tab');
    const ring = await page.locator(LINK).evaluate((link) => {
      const style = getComputedStyle(link, '::after');
      return {
        style: style.outlineStyle,
        color: style.outlineColor,
        offset: parseFloat(style.outlineOffset),
        width: parseFloat(style.outlineWidth),
        own: getComputedStyle(link).outlineStyle,
      };
    });
    expect(ring.style).toBe('solid');
    expect(ring.color).toBe(await probe(page, 'color', 'var(--aurora-focus-ring-color)'));
    expect(ring.offset).toBeLessThan(0);
    expect(ring.width).toBeGreaterThan(0);
    // The ring is drawn on the overlay, not on the link's own box.
    expect(ring.own).toBe('none');

    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    // A fragment navigation moves focus away from the link, so keep the page where it is for this check.
    await page
      .locator(LINK)
      .evaluate((link) => link.addEventListener('click', (e) => e.preventDefault()));
    const { x, y, width, height } = await containerBox(page);
    await page.mouse.click(x + width / 2, y + height / 2);
    const state = await page.locator(LINK).evaluate((link) => ({
      focus: link.matches(':focus'),
      visible: link.matches(':focus-visible'),
      outline: getComputedStyle(link, '::after').outlineStyle,
    }));
    expect(state).toEqual({ focus: true, visible: false, outline: 'none' });
  });

  test('AC-8.CD4 When forced colors are active and the link is focused by Tab, Then the ::after ring is Highlight', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openLinkCard(page, request);
    await focusBeforeCard(page);
    await page.keyboard.press('Tab');

    const reference = await page.evaluate(() => {
      const probeElement = document.createElement('div');
      probeElement.style.cssText = 'outline: 2px solid; outline-color: Highlight';
      document.body.append(probeElement);
      const color = getComputedStyle(probeElement).outlineColor;
      probeElement.remove();
      return color;
    });
    const ring = await page.locator(LINK).evaluate((link) => {
      const style = getComputedStyle(link, '::after');
      return { style: style.outlineStyle, color: style.outlineColor };
    });
    expect(ring.style).toBe('solid');
    expect(ring.color).toBe(reference);
  });

  for (const { name, theme, scheme } of THEMES) {
    test(`AC-8.CD5 When the link-card section is shown in the ${name} theme, Then axe reports no violation`, async ({
      page,
      request,
    }) => {
      await openLinkCard(page, request);
      await applyTheme(page, theme, scheme);
      await frames(page, 3);
      await expectNoViolationsIn(page, SECTION);
    });
  }

  test('AC-8.CD6 When the card stories are listed and Usage is opened, Then there are three stories and the link-card section exists', async ({
    page,
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
    await openLinkCard(page, request);
    await expect(page.locator(SECTION)).toHaveCount(1);
  });
});
