import { expect, test, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';

/**
 * Phase 5 Step 8, section 5 (TK-D5): the overlays and the raised surfaces read the elevation
 * tokens, `--aurora-elevation-{raised,floating,overlay}`, between their component property and the
 * `--aurora-shadow-*` token. The default values equal the old tokens, so nothing changes visually.
 *
 * Module fixtures: a consumer page with the global stylesheet and only the component under test.
 * A value set on the root is compared with the computed `box-shadow` of a probe element given the
 * same value, because Chromium normalizes the serialization (`rgb(9, 9, 9) 0px 0px 0px 7px`).
 */
const STYLES = '<link rel="stylesheet" href="/dist/styles.css">';
const SERVICE_MODULE = '/dist/collection/components/feedback/au-toast/au-toast.service.js';

type Elevation = 'raised' | 'floating' | 'overlay';

const ROOT_VALUE = '0 0 0 7px rgb(9, 9, 9)';

/** The computed `box-shadow` a probe element gets from `value`. */
const expectedShadow = (page: Page, value: string): Promise<string> =>
  page.evaluate((shadow) => {
    const probe = document.createElement('div');
    probe.style.boxShadow = shadow;
    document.body.append(probe);
    const computed = getComputedStyle(probe).boxShadow;
    probe.remove();
    return computed;
  }, value);

/** Set `--aurora-elevation-<role>` on the root, as a consumer stylesheet would. */
const setElevation = (page: Page, role: Elevation, value: string): Promise<void> =>
  page.evaluate(
    ([name, shadow]) => document.documentElement.style.setProperty(name as string, shadow),
    [`--aurora-elevation-${role}`, value] as const,
  );

type Surface = 'dialog' | 'popover' | 'menu' | 'combobox' | 'navbar' | 'toast' | 'card';

/**
 * The computed `box-shadow` of the surface under test, read in the page. It throws when the surface
 * is missing, so a wrong selector cannot pass against an empty string.
 */
const shadowOf = (page: Page, surface: Surface): Promise<string> =>
  page.evaluate((name) => {
    const inShadow = (host: string, selector: string): Element | null | undefined =>
      document.querySelector(host)?.shadowRoot?.querySelector(selector);
    const surfaces: Record<string, () => Element | null | undefined> = {
      dialog: () => inShadow('au-dialog', '[part="dialog"]'),
      popover: () => document.querySelector('au-popover'),
      menu: () => document.querySelector('au-menu'),
      combobox: () => inShadow('au-combobox', '[part="popup"]'),
      navbar: () => inShadow('au-navbar', '[part="links"]'),
      toast: () => inShadow('au-toast-region', 'au-toast')?.shadowRoot?.querySelector('.toast'),
      card: () => inShadow('au-card', '[part="container"]'),
    };
    const element = surfaces[name]?.();
    if (!element) throw new Error(`The ${name} surface was not found.`);
    return getComputedStyle(element).boxShadow;
  }, surface);

test.describe('Given an overlay elevation token set on the root', () => {
  test('AC-8.TK7 When an au-dialog is open, Then its box-shadow is --aurora-elevation-overlay', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-dialog',
      `${STYLES}<au-dialog open label="D">Body</au-dialog>`,
    );
    await setElevation(page, 'overlay', ROOT_VALUE);
    expect(await shadowOf(page, 'dialog')).toBe(await expectedShadow(page, ROOT_VALUE));
  });

  test('AC-8.TK7 When an au-popover is open, Then its box-shadow is --aurora-elevation-overlay', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-popover', `${STYLES}<au-popover id="p">Text</au-popover>`);
    await page.evaluate(() =>
      (document.querySelector('au-popover') as HTMLElement & { show(): Promise<void> }).show(),
    );
    await expect(page.locator('au-popover:popover-open')).toHaveCount(1);
    await setElevation(page, 'overlay', ROOT_VALUE);
    expect(await shadowOf(page, 'popover')).toBe(await expectedShadow(page, ROOT_VALUE));
  });

  test('AC-8.TK7 When an au-menu is open, Then its box-shadow is --aurora-elevation-overlay', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-menu', 'au-menu-item'],
      `${STYLES}<au-menu id="m" label="Actions"><au-menu-item>One</au-menu-item></au-menu>`,
    );
    await page.evaluate(() =>
      (document.querySelector('au-menu') as HTMLElement & { show(): Promise<void> }).show(),
    );
    await expect(page.locator('au-menu:popover-open')).toHaveCount(1);
    await setElevation(page, 'overlay', ROOT_VALUE);
    expect(await shadowOf(page, 'menu')).toBe(await expectedShadow(page, ROOT_VALUE));
  });

  test('AC-8.TK7 When an au-combobox listbox is open, Then its popup box-shadow is --aurora-elevation-overlay', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-combobox',
      `${STYLES}<au-combobox label="Country" name="c"></au-combobox>`,
    );
    await page.evaluate(() => {
      const combobox = document.querySelector('au-combobox') as HTMLElement & {
        options: { value: string; label: string }[];
        open: boolean;
      };
      combobox.options = [{ value: 'a', label: 'Alpha' }];
      combobox.open = true;
    });
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .querySelector('au-combobox')
            ?.shadowRoot?.querySelector('[part="popup"]')
            ?.matches(':popover-open'),
        ),
      )
      .toBe(true);
    await setElevation(page, 'overlay', ROOT_VALUE);
    expect(await shadowOf(page, 'combobox')).toBe(await expectedShadow(page, ROOT_VALUE));
  });

  test('AC-8.TK7 When --aurora-dialog-shadow is also set on the dialog, Then the component property wins', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-dialog',
      `${STYLES}<au-dialog open label="D" style="--aurora-dialog-shadow: 0 0 0 3px rgb(1, 2, 3)">Body</au-dialog>`,
    );
    await setElevation(page, 'overlay', ROOT_VALUE);
    expect(await shadowOf(page, 'dialog')).toBe(
      await expectedShadow(page, '0 0 0 3px rgb(1, 2, 3)'),
    );
  });
});

test.describe('Given a floating elevation token set on the root', () => {
  test('AC-8.TK7 When an au-toast is shown, Then its box-shadow is --aurora-elevation-floating', async ({
    page,
  }) => {
    await openModuleFixture(page, [SERVICE_MODULE, 'au-toast-region'], `${STYLES}<p>Page</p>`);
    await page.evaluate(async (path) => {
      const service = await import(path);
      service.showToast({ message: 'Hi', duration: 0 });
    }, SERVICE_MODULE);
    await expect(page.locator('au-toast-region')).toHaveCount(1);
    await expect.poll(() => shadowOf(page, 'toast').catch(() => 'missing')).not.toBe('missing');
    await setElevation(page, 'floating', ROOT_VALUE);
    expect(await shadowOf(page, 'toast')).toBe(await expectedShadow(page, ROOT_VALUE));
  });

  test('AC-8.TK7 When a collapsed au-navbar panel is open, Then its box-shadow is --aurora-elevation-floating', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-navbar', 'au-nav-link'],
      `${STYLES}<au-navbar collapse="always" open label="Main"><a slot="brand" href="#">Brand</a><au-nav-link slot="links" href="#a">A</au-nav-link></au-navbar>`,
    );
    await expect(page.locator('au-navbar')).toHaveAttribute('open', '');
    await setElevation(page, 'floating', ROOT_VALUE);
    expect(await shadowOf(page, 'navbar')).toBe(await expectedShadow(page, ROOT_VALUE));
  });
});

test.describe('Given a raised elevation token set on the root', () => {
  test('AC-8.TK7 When an au-card has variant elevated, Then its box-shadow is --aurora-elevation-raised', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-card',
      `${STYLES}<au-card variant="elevated">Content</au-card>`,
    );
    await setElevation(page, 'raised', ROOT_VALUE);
    expect(await shadowOf(page, 'card')).toBe(await expectedShadow(page, ROOT_VALUE));
  });
});
