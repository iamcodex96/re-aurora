import { expect, test, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';

/**
 * Themes with their own character (docs/specs/phase5-themes-identity.md, AC-T8, AC-T9): the overlay
 * and card surfaces read the one backdrop token, so the glass theme blurs them and the other themes
 * do not. Module fixtures: the global stylesheet plus the opt-in glass theme.
 */
const STYLES =
  '<link rel="stylesheet" href="/dist/styles.css"><link rel="stylesheet" href="/dist/themes/glass.css">';
const SERVICE_MODULE = '/dist/collection/components/feedback/au-toast/au-toast.service.js';

type Surface = 'dialog' | 'popover' | 'menu' | 'navbar' | 'toast' | 'card';

const backdropOf = (page: Page, surface: Surface): Promise<string> =>
  page.evaluate((name) => {
    const inShadow = (host: string, selector: string): Element | null | undefined =>
      document.querySelector(host)?.shadowRoot?.querySelector(selector);
    const surfaces: Record<string, () => Element | null | undefined> = {
      dialog: () => inShadow('au-dialog', '[part="dialog"]'),
      popover: () => document.querySelector('au-popover'),
      menu: () => document.querySelector('au-menu'),
      navbar: () => inShadow('au-navbar', '[part="links"]'),
      toast: () => inShadow('au-toast-region', 'au-toast')?.shadowRoot?.querySelector('.toast'),
      card: () => inShadow('au-card', '[part="container"]'),
    };
    const element = surfaces[name]?.();
    if (!element) throw new Error(`The ${name} surface was not found.`);
    return getComputedStyle(element).backdropFilter;
  }, surface);

const setTheme = (page: Page, theme: string | null, scheme: string | null = null): Promise<void> =>
  page.evaluate(
    ([t, s]) => {
      const root = document.documentElement;
      if (t) root.setAttribute('data-aurora-theme', t);
      else root.removeAttribute('data-aurora-theme');
      if (s) root.setAttribute('data-aurora-color-scheme', s);
      else root.removeAttribute('data-aurora-color-scheme');
    },
    [theme, scheme] as const,
  );

const open = async (page: Page, surface: Surface): Promise<void> => {
  const markup = {
    dialog: '<au-dialog open label="D">Body</au-dialog>',
    popover: '<au-popover id="p">Text</au-popover>',
    menu: '<au-menu id="m" label="Actions"><au-menu-item>One</au-menu-item></au-menu>',
    navbar:
      '<au-navbar collapse="always" open label="Main"><a slot="brand" href="#">Brand</a><au-nav-link slot="links" href="#a">A</au-nav-link></au-navbar>',
    toast: '<p>Page</p>',
    card: '<au-card variant="glass">Content</au-card>',
  }[surface];
  const modules: Record<Surface, string | string[]> = {
    dialog: 'au-dialog',
    popover: 'au-popover',
    menu: ['au-menu', 'au-menu-item'],
    navbar: ['au-navbar', 'au-nav-link'],
    toast: [SERVICE_MODULE, 'au-toast-region'],
    card: 'au-card',
  };
  await openModuleFixture(page, modules[surface], `${STYLES}${markup}`);
  if (surface === 'popover' || surface === 'menu') {
    await page.evaluate(
      (tag) => (document.querySelector(tag) as HTMLElement & { show(): Promise<void> }).show(),
      `au-${surface}`,
    );
    await expect(page.locator(`au-${surface}:popover-open`)).toHaveCount(1);
  }
  if (surface === 'toast') {
    await page.evaluate(async (path) => {
      const service = await import(path);
      service.showToast({ message: 'Hi', duration: 0 });
    }, SERVICE_MODULE);
    await expect.poll(() => backdropOf(page, 'toast').catch(() => 'missing')).not.toBe('missing');
  }
};

const SURFACES: Surface[] = ['dialog', 'popover', 'menu', 'navbar', 'toast', 'card'];

for (const surface of SURFACES) {
  test.describe(`Given an open ${surface}`, () => {
    test(`AC-T8 When the glass theme is on the root, Then its backdrop-filter blurs and saturates`, async ({
      page,
    }) => {
      await open(page, surface);
      await setTheme(page, 'glass');
      const value = await backdropOf(page, surface);
      expect(value).toContain('blur(24px)');
      expect(value).toContain('saturate(');
    });

    test(`AC-T8 When the glass dark theme is on the root, Then its backdrop-filter blurs`, async ({
      page,
    }) => {
      await open(page, surface);
      await setTheme(page, 'glass', 'dark');
      expect(await backdropOf(page, surface)).toContain('blur(24px)');
    });

    test(`AC-T8 When the default theme is on the root, Then it has no backdrop-filter (except the explicit glass card)`, async ({
      page,
    }) => {
      await open(page, surface);
      await setTheme(page, null);
      const value = await backdropOf(page, surface);
      if (surface === 'card') expect(value).toContain('blur(14px)');
      else expect(value).toBe('none');
    });
  });
}

test.describe('Given the glass theme on the root', () => {
  for (const scheme of [null, 'dark'] as const) {
    test(`AC-T9 When the scheme is ${scheme ?? 'light'}, Then the root paints the canvas effect`, async ({
      page,
    }) => {
      await openModuleFixture(page, 'au-card', `${STYLES}<au-card>x</au-card>`);
      await setTheme(page, 'glass', scheme);
      const image = await page.evaluate(
        () => getComputedStyle(document.documentElement).backgroundImage,
      );
      expect(image.match(/radial-gradient/g)?.length).toBe(3);
    });
  }
});

test.describe('Given the minimal theme on the root', () => {
  test('AC-T9 When the theme is applied, Then the root paints its own canvas color', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-card',
      `${STYLES}<link rel="stylesheet" href="/dist/themes/minimal.css"><au-card>x</au-card>`,
    );
    await setTheme(page, 'minimal');
    const paint = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return [root.backgroundColor, root.getPropertyValue('--aurora-color-canvas').trim()];
    });
    expect(paint[0]).toBe('rgb(244, 244, 244)');
    expect(paint[1]).toBe('#f4f4f4');
  });
});
