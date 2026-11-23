import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { axSubtreeFlat } from './helpers/navigation';
import {
  THEMES,
  applyTheme,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  focusChain,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';

const TITLE = 'Navigation/TOC';
const TOC = '#toc';

const STORIES = ['Article', 'Sticky Sidebar', 'Empty', 'Custom Root Margin', 'RTL'] as const;
type StoryName = (typeof STORIES)[number];

const open = (page: Page, request: APIRequestContext, name: StoryName) =>
  openStoryAt(page, request, TITLE, name, name === 'Empty' ? '#stage' : TOC);

/** Scrolls so that the heading's top is `top` px from the viewport top. Instant, whatever the CSS. */
const scrollHeadingTo = (page: Page, id: string, top: number): Promise<void> =>
  page.evaluate(
    ([headingId, offset]) => {
      const heading = document.getElementById(headingId as string) as HTMLElement;
      window.scrollTo({
        top: window.scrollY + heading.getBoundingClientRect().top - (offset as number),
        behavior: 'instant',
      });
    },
    [id, top] as const,
  );

/** Scrolls so that the heading's top is `fraction` of the viewport height from the top. */
const scrollHeadingToFraction = (page: Page, id: string, fraction: number): Promise<void> =>
  page.evaluate(
    ([headingId, ratio]) => {
      const heading = document.getElementById(headingId as string) as HTMLElement;
      window.scrollTo({
        top:
          window.scrollY +
          heading.getBoundingClientRect().top -
          (ratio as number) * window.innerHeight,
        behavior: 'instant',
      });
    },
    [id, fraction] as const,
  );

/** The `href` of every link of the TOC that has `aria-current`. */
const currentLinks = (page: Page): Promise<string[]> =>
  page.evaluate(
    (selector) =>
      Array.from(
        document.querySelector(selector)?.shadowRoot?.querySelectorAll('a[aria-current]') ?? [],
      ).map((link) => link.getAttribute('href') ?? ''),
    TOC,
  );

/** A computed property of a TOC link, found by its `href`. */
const linkStyle = (page: Page, href: string, property: string): Promise<string> =>
  page.evaluate(
    ([target, prop]) => {
      const link = document
        .querySelector('#toc')
        ?.shadowRoot?.querySelector(`a[href="${target as string}"]`);
      if (!link) throw new Error(`no TOC link ${target as string}`);
      return getComputedStyle(link).getPropertyValue(prop as string);
    },
    [href, property] as const,
  );

const scrollY = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

/** Opens `Article` scrolled so section `b` is being read. */
async function openArticleAtB(page: Page, request: APIRequestContext, name: StoryName = 'Article') {
  await open(page, request, name);
  await frames(page, 2);
  await scrollHeadingTo(page, 'b', 100);
  await frames(page, 3);
  await expect.poll(() => currentLinks(page)).toEqual(['#b']);
}

test.describe('Given the Article story', () => {
  test('AC-5.TC9 When the page is scrolled, Then the link of the heading at or above the middle of the viewport is current', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);
    expect(await currentLinks(page)).toEqual([]);

    await scrollHeadingTo(page, 'b', 100);
    await frames(page, 2);
    expect(await currentLinks(page)).toEqual(['#b']);

    await scrollHeadingToFraction(page, 'c', 0.45);
    await frames(page, 2);
    expect(await currentLinks(page)).toEqual(['#c']);
  });

  test('AC-5.TC10 When the page is scrolled to its end, Then the last link is current although its heading is below the line', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
    );
    await frames(page, 2);

    expect(await currentLinks(page)).toEqual(['#e']);
    const below = await page.evaluate(
      () => (document.getElementById('e') as HTMLElement).getBoundingClientRect().top,
    );
    expect(below).toBeGreaterThan((await page.evaluate(() => window.innerHeight)) / 2);
  });

  test('AC-5.TC11 When a link is clicked, Then the hash changes, that link is current at once and no other before the scroll ends, and Tab continues from the heading', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);
    await page.evaluate(() => {
      const w = window as unknown as {
        __changes: Array<{ href: string; current: boolean }>;
        __scrollEnded: Promise<void>;
      };
      w.__changes = [];
      const root = document.querySelector('#toc')?.shadowRoot as ShadowRoot;
      new MutationObserver((records) => {
        for (const record of records) {
          const target = record.target as Element;
          w.__changes.push({
            href: target.getAttribute('href') ?? '',
            current: target.hasAttribute('aria-current'),
          });
        }
      }).observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
      w.__scrollEnded = new Promise<void>((resolve) =>
        window.addEventListener('scrollend', () => resolve(), { once: true }),
      );
    });

    await page.locator('#toc a[href="#d"]').click();
    expect(await page.evaluate(() => location.hash)).toBe('#d');
    await page.evaluate(
      () => (window as unknown as { __scrollEnded: Promise<void> }).__scrollEnded,
    );
    await frames(page, 2);

    const changes = await page.evaluate(
      () =>
        (window as unknown as { __changes: Array<{ href: string; current: boolean }> }).__changes,
    );
    const becameCurrent = changes.filter((change) => change.current);
    expect(becameCurrent[0]?.href).toBe('#d');
    expect(becameCurrent.filter((change) => change.href !== '#d')).toEqual([]);
    expect(await currentLinks(page)).toEqual(['#d']);
    expect(await scrollY(page)).toBeGreaterThan(0);

    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#d-link');
  });

  test('AC-5.TC12 When reduced motion is requested, Then a link click jumps at once and the scroll behavior is auto', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, request, 'Article');
    await frames(page, 2);

    await page.locator('#toc a[href="#d"]').click();
    await frames(page, 1);
    const first = await scrollY(page);
    await frames(page, 12);
    const final = await scrollY(page);
    expect(final).toBeGreaterThan(0);
    expect(first).toBe(final);
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior),
    ).toBe('auto');
  });

  test('AC-5.TC12 When there is no motion preference, Then the page scroll behavior is smooth', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await open(page, request, 'Article');
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior),
    ).toBe('smooth');
  });

  test('AC-5.TC13 When a document click listener cancels the click, Then the hash, the scroll and the current link do not change', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);
    await page.evaluate(() =>
      document.addEventListener('click', (event) => event.preventDefault()),
    );
    const before = { hash: await page.evaluate(() => location.hash), y: await scrollY(page) };

    await page.locator('#toc a[href="#c"]').click();
    await new Promise<void>((resolve) => setTimeout(resolve, 300));
    await frames(page, 3);

    expect(await page.evaluate(() => location.hash)).toBe(before.hash);
    expect(await scrollY(page)).toBe(before.y);
    expect(await currentLinks(page)).toEqual([]);
  });

  test('AC-5.TC16 When the article content is replaced, Then the TOC lists exactly the new headings and tracks them', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);
    await page.evaluate(() => {
      const article = document.querySelector('#article') as HTMLElement;
      article.innerHTML = `<section style="min-block-size: 120vh;"><h2 id="x">Xray</h2></section>
        <section style="min-block-size: 120vh;"><h2 id="y">Yankee</h2></section>`;
    });
    await frames(page, 2);
    const listed = await page.evaluate(() =>
      Array.from(document.querySelector('#toc')?.shadowRoot?.querySelectorAll('a') ?? []).map(
        (link) => link.getAttribute('href'),
      ),
    );
    expect(listed).toEqual(['#x', '#y']);

    await scrollHeadingTo(page, 'y', 0);
    await frames(page, 3);
    expect(await currentLinks(page)).toEqual(['#y']);
  });

  test('AC-5.TC17 When read through the accessibility tree and the keyboard, Then a named navigation lists the links in order, nested for h3, each focusable with an outline', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);

    await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(1);
    const tree = await axSubtreeFlat(page, 'navigation', 'On this page');
    const live = (tree?.nodes ?? []).filter((node) => !node.ignored);
    expect(live.filter((node) => node.role === 'link').map((node) => node.name)).toEqual([
      'Alpha',
      'Alpha one',
      'Beta',
      'Gamma',
      'Delta',
      'Epsilon',
    ]);
    // The root list and the list nested under Alpha.
    expect(live.filter((node) => node.role === 'list')).toHaveLength(2);

    await page.locator('#before').focus();
    const visited: string[] = [];
    for (let index = 0; index < 6; index += 1) {
      await page.keyboard.press('Tab');
      expect(await focusChain(page)).toBe('#toc > a');
      visited.push(
        await page.evaluate(() => {
          const link = document.querySelector('#toc')?.shadowRoot?.activeElement as HTMLElement;
          return `${link.getAttribute('href')}|${getComputedStyle(link).outlineStyle}`;
        }),
      );
    }
    expect(visited.map((entry) => entry.split('|')[0])).toEqual([
      '#a',
      '#a1',
      '#b',
      '#c',
      '#d',
      '#e',
    ]);
    for (const entry of visited) expect(entry.split('|')[1]).not.toBe('none');
  });
});

test.describe('Given the Custom Root Margin and Sticky Sidebar stories and the Empty story', () => {
  test('AC-5.TC14 When the activation line is at 20% of the viewport, Then a heading at 30% is not current and one at 15% is', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Custom Root Margin');
    await frames(page, 2);

    await scrollHeadingToFraction(page, 'b', 0.3);
    await frames(page, 3);
    expect(await currentLinks(page)).not.toContain('#b');

    await scrollHeadingToFraction(page, 'b', 0.15);
    await frames(page, 3);
    expect(await currentLinks(page)).toEqual(['#b']);
  });

  test('AC-5.TC15 When a far heading becomes current, Then its link is revealed inside the aside and the page is not scrolled by the component', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Sticky Sidebar');
    await frames(page, 2);
    await page.evaluate(() => {
      const w = window as unknown as { __calls: string[]; __byTest: boolean };
      w.__calls = [];
      w.__byTest = false;
      const wrap = <T extends object>(target: T, name: string, label: string): void => {
        const original = (target as Record<string, unknown>)[name] as (
          ...args: unknown[]
        ) => unknown;
        (target as Record<string, unknown>)[name] = function (this: unknown, ...args: unknown[]) {
          if (!w.__byTest) w.__calls.push(label);
          return original.apply(this, args);
        };
      };
      wrap(window, 'scrollTo', 'window.scrollTo');
      wrap(window, 'scrollBy', 'window.scrollBy');
      wrap(Element.prototype, 'scrollIntoView', 'scrollIntoView');
      // The test's own scroll is marked, so only calls by the component are recorded.
      const scrollTo = window.scrollTo.bind(window);
      (window as unknown as { __scroll: (top: number) => void }).__scroll = (top: number) => {
        w.__byTest = true;
        try {
          scrollTo({ top, behavior: 'instant' });
        } finally {
          w.__byTest = false;
        }
      };
    });

    await page.evaluate(() => {
      const heading = document.getElementById('s28') as HTMLElement;
      (window as unknown as { __scroll: (top: number) => void }).__scroll(
        window.scrollY + heading.getBoundingClientRect().top - 100,
      );
    });
    await frames(page, 3);
    expect(await currentLinks(page)).toEqual(['#s28']);

    const geometry = await page.evaluate(() => {
      const aside = document.getElementById('aside') as HTMLElement;
      const link = document
        .querySelector('#toc')
        ?.shadowRoot?.querySelector('a[href="#s28"]') as HTMLElement;
      const box = aside.getBoundingClientRect();
      const item = link.getBoundingClientRect();
      return {
        scrollTop: aside.scrollTop,
        inside: item.top >= box.top - 0.5 && item.bottom <= box.bottom + 0.5,
        calls: (window as unknown as { __calls: string[] }).__calls,
      };
    });
    expect(geometry.scrollTop).toBeGreaterThan(0);
    expect(geometry.inside).toBe(true);
    expect(geometry.calls).toEqual([]);
  });

  test('AC-5.TC17 When no heading matches, Then there is no navigation and the host is not displayed', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Empty');
    await frames(page, 2);
    await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(0);
    expect(
      await page.evaluate(
        () => getComputedStyle(document.querySelector('#toc') as Element).display,
      ),
    ).toBe('none');
    await expect(page.locator('#toc')).toHaveAttribute('empty', '');
  });
});

test.describe('Given au-toc theming, forced colors, reduced motion and accessibility', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-5.TCT1 When the ${name} theme is active, Then link, current text and indicator use the semantic tokens and contrast passes`, async ({
      page,
      request,
    }) => {
      await openArticleAtB(page, request);
      await applyTheme(page, theme, scheme);

      await expect
        .poll(async () => {
          const color = await linkStyle(page, '#a', 'color');
          return color === (await probe(page, 'color', 'var(--aurora-color-text-muted)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const color = await linkStyle(page, '#b', 'color');
          return color === (await probe(page, 'color', 'var(--aurora-color-text)'));
        })
        .toBe(true);
      await expect
        .poll(async () => {
          const bar = await linkStyle(page, '#b', 'border-inline-start-color');
          return bar === (await probe(page, 'border', 'var(--aurora-color-primary)'));
        })
        .toBe(true);
      expect(
        Number.parseFloat(await linkStyle(page, '#b', 'border-inline-start-width')),
      ).toBeGreaterThan(0);
      expect(Number.parseInt(await linkStyle(page, '#b', 'font-weight'), 10)).toBeGreaterThan(
        Number.parseInt(await linkStyle(page, '#a', 'font-weight'), 10),
      );
      await expectNoContrastViolations(page);
    });
  }

  test('AC-5.TCT2 When public properties are set on the host, Then the indicator and a link compute them, and a part rule reaches only the current link', async ({
    page,
    request,
  }) => {
    await openArticleAtB(page, request);
    await page.locator(TOC).evaluate((element) => {
      element.style.setProperty('--aurora-toc-indicator-color', 'rgb(1, 2, 3)');
      element.style.setProperty('--aurora-toc-color', 'rgb(4, 5, 6)');
    });
    await page.addStyleTag({
      content: 'au-toc::part(link-current) { outline: 1px solid rgb(7, 8, 9); }',
    });

    await expect
      .poll(() => linkStyle(page, '#b', 'border-inline-start-color'))
      .toBe('rgb(1, 2, 3)');
    await expect.poll(() => linkStyle(page, '#a', 'color')).toBe('rgb(4, 5, 6)');
    expect(await linkStyle(page, '#b', 'outline-color')).toBe('rgb(7, 8, 9)');
    expect(await linkStyle(page, '#b', 'outline-style')).toBe('solid');
    expect(await linkStyle(page, '#a', 'outline-style')).toBe('none');
  });

  test('AC-5.TCT3 When forced colors are active, Then the indicator is Highlight with a width, links are LinkText and focus has an outline', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openArticleAtB(page, request);

    await expect
      .poll(async () => {
        const bar = await linkStyle(page, '#b', 'border-inline-start-color');
        return bar === (await probe(page, 'border', 'Highlight'));
      })
      .toBe(true);
    expect(
      Number.parseFloat(await linkStyle(page, '#b', 'border-inline-start-width')),
    ).toBeGreaterThan(0);
    await expect
      .poll(
        async () =>
          (await linkStyle(page, '#a', 'color')) === (await probe(page, 'color', 'LinkText')),
      )
      .toBe(true);

    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('#toc > a');
    const outline = await page.evaluate(
      () =>
        getComputedStyle(document.querySelector('#toc')?.shadowRoot?.activeElement as Element)
          .outlineStyle,
    );
    expect(outline).not.toBe('none');
  });

  test('AC-5.TCT4 When reduced motion is requested, Then every link transition duration is 0s', async ({
    page,
    request,
  }) => {
    await open(page, request, 'Article');
    await frames(page, 2);
    await page
      .locator(TOC)
      .evaluate((element) =>
        element.style.setProperty('--aurora-toc-transition-duration', '300ms'),
      );
    const durations = (): Promise<string[]> =>
      page.evaluate(() =>
        Array.from(document.querySelector('#toc')?.shadowRoot?.querySelectorAll('a') ?? []).map(
          (link) => getComputedStyle(link).transitionDuration,
        ),
      );
    const allZero = (values: string[]): boolean =>
      values.every((value) => value.split(',').every((duration) => duration.trim() === '0s'));
    expect(allZero(await durations())).toBe(false);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await durations();
    expect(reduced.length).toBeGreaterThan(0);
    expect(allZero(reduced), reduced.join(' | ')).toBe(true);
  });

  for (const story of STORIES) {
    test(`AC-5.TCT5 When axe runs on ${story}, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      if (story === 'Empty') {
        await open(page, request, story);
        await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(0);
      } else if (story === 'Sticky Sidebar') {
        await open(page, request, story);
        await frames(page, 2);
        await scrollHeadingTo(page, 's3', 100);
        await frames(page, 3);
        await expect.poll(() => currentLinks(page)).toEqual(['#s3']);
        await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(1);
      } else {
        await openArticleAtB(page, request, story);
        await expect(page.getByRole('navigation', { name: 'On this page' })).toHaveCount(1);
      }
      await expectNoSeriousViolations(page);
    });
  }

  test('AC-5.TCT5 When the layout is right-to-left, Then the current link indicator is on its right edge', async ({
    page,
    request,
  }) => {
    await openArticleAtB(page, request, 'RTL');
    expect(Number.parseFloat(await linkStyle(page, '#b', 'border-right-width'))).toBeGreaterThan(0);
    expect(Number.parseFloat(await linkStyle(page, '#b', 'border-left-width'))).toBe(0);
    // The indicator color eases in over the link transition, so wait for it to settle.
    await expect
      .poll(async () => {
        const bar = await linkStyle(page, '#b', 'border-right-color');
        return bar === (await probe(page, 'border', 'var(--aurora-color-primary)'));
      })
      .toBe(true);
  });
});
