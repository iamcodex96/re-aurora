import { expect, test, type Page } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  BUTTON_THEMES,
  applyTheme,
  centreOfLocator,
  focusByKeyboard,
  focusPath,
  innerAttribute,
  innerControl,
  innerStyle,
  locationHash,
  recordClicks,
  recordedClicks,
  seriousAxeViolations,
} from './helpers/button';
import { openModuleFixture } from './helpers/module-fixture';
import { openStory, probeColor, settle } from './helpers/overlay';

const TITLE = 'Actions/Button';
const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'] as const;

const fixture = (attributes = '', wrap: (inner: string) => string = (inner) => inner): string =>
  `<button id="before">B</button>${wrap(`<au-button id="t" href="#dest" ${attributes}>Docs</au-button>`)}<button id="after">A</button><div id="dest">Dest</div>`;

/** Focus `#before` and press Tab, so the next focus target is the one after it in tab order. */
async function tabFromBefore(page: Page): Promise<void> {
  await page.locator('#before').focus();
  await page.keyboard.press('Tab');
}

test.describe('au-button link mode in the browser', () => {
  test('AC-5.L11 Given a link, When Tab is pressed from the previous control, Then the inner a is focused with one ring, and the next Tab reaches #after', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-button', fixture());
    await tabFromBefore(page);

    expect(await focusPath(page)).toEqual(['au-button#t', 'a']);
    expect(await innerStyle(page, '#t', 'outline-style', 'a')).not.toBe('none');
    expect(await page.locator('#t').evaluate((host) => getComputedStyle(host).outlineStyle)).toBe(
      'none',
    );
    const node = await axNode(page, await innerControl(page, '#t', 'a'));
    expect(node.role).toBe('link');
    expect(node.name).toBe('Docs');

    await page.keyboard.press('Tab');
    expect(await focusPath(page)).toEqual(['button#after']);
  });

  test('AC-5.L12 Given a focused link, When Space then Enter are pressed, Then only Enter activates it', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-button', fixture());
    await recordClicks(page);
    await tabFromBefore(page);

    await page.keyboard.press('Space');
    expect(await recordedClicks(page)).toEqual([]);
    expect(await locationHash(page)).toBe('');

    await page.keyboard.press('Enter');
    const clicks = await recordedClicks(page);
    expect(clicks).toHaveLength(1);
    expect(clicks[0]?.target).toBe('au-button');
    expect(await locationHash(page)).toBe('#dest');
  });

  test('AC-5.L13 Given a target=_blank link, Then it has a new-tab name, safe rel and a visible icon, and the opened page has no opener', async ({
    page,
    context,
  }) => {
    await context.route('**/new-tab-target', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Target</title>' }),
    );
    await openModuleFixture(
      page,
      'au-button',
      '<au-button id="t" href="/new-tab-target" target="_blank">Docs</au-button>',
    );
    const inner = await innerControl(page, '#t', 'a');

    await expect
      .poll(async () => (await axNode(page, inner)).name)
      .toBe('Docs (opens in a new tab)');
    expect(await innerAttribute(page, '#t', 'rel', 'a')).toBe('noopener noreferrer');
    const icon = await page.locator('#t [part="new-tab-icon"]').boundingBox();
    expect(icon?.width ?? 0).toBeGreaterThan(0);
    expect(icon?.height ?? 0).toBeGreaterThan(0);

    const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('#t').click()]);
    expect(await popup.evaluate(() => window.opener)).toBeNull();

    await page.evaluate(() => document.getElementById('t')?.setAttribute('aria-label', 'GitHub'));
    await expect
      .poll(async () => (await axNode(page, inner)).name)
      .toBe('GitHub (opens in a new tab)');
  });

  for (const state of ['disabled', 'loading']) {
    test(`AC-5.L14 Given a ${state} link, Then Tab skips it, a click does nothing, and its AX node is a disabled link`, async ({
      page,
    }) => {
      await openModuleFixture(page, 'au-button', fixture(state));
      await recordClicks(page);
      await tabFromBefore(page);
      expect(await focusPath(page)).toEqual(['button#after']);

      const { x, y } = await centreOfLocator(page.locator('#t'));
      await page.mouse.click(x, y);
      await settle(page);
      expect(await recordedClicks(page)).toEqual([]);
      expect(await locationHash(page)).toBe('');

      const node = await axNode(page, await innerControl(page, '#t', 'a'));
      expect(node.role).toBe('link');
      expect(node.name).toBe('Docs');
      expect(node.disabled).toBe(true);
    });
  }

  test('AC-5.L15 Given a link inside a disabled fieldset, Then it is skipped and inert, and it works once the fieldset is enabled', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      fixture('', (inner) => `<fieldset id="fs" disabled>${inner}</fieldset>`),
    );
    await tabFromBefore(page);
    expect(await focusPath(page)).toEqual(['button#after']);

    const { x, y } = await centreOfLocator(page.locator('#t'));
    await page.mouse.click(x, y);
    await settle(page);
    expect(await locationHash(page)).toBe('');

    await page.evaluate(() => {
      (document.getElementById('fs') as HTMLFieldSetElement).disabled = false;
    });
    // The host re-renders as a link one task after the browser reports the fieldset change.
    await expect.poll(() => innerAttribute(page, '#t', 'href', 'a')).toBe('#dest');
    await tabFromBefore(page);
    expect(await focusPath(page)).toEqual(['au-button#t', 'a']);
    await page.keyboard.press('Enter');
    expect(await locationHash(page)).toBe('#dest');
  });

  test('AC-5.L16 Given a host click listener that cancels the event, When the link is clicked, Then it does not navigate and the event was composed and cancelable', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-button', fixture());
    await page.evaluate(() => {
      (window as unknown as { __seen: unknown }).__seen = null;
      document.getElementById('t')?.addEventListener('click', (event) => {
        (window as unknown as { __seen: unknown }).__seen = {
          composed: event.composed,
          cancelable: event.cancelable,
        };
        event.preventDefault();
      });
    });

    await page.locator('#t').click();
    await settle(page);

    expect(await locationHash(page)).toBe('');
    expect(await page.evaluate(() => (window as unknown as { __seen: unknown }).__seen)).toEqual({
      composed: true,
      cancelable: true,
    });
  });

  test('AC-5.L17 Given type=submit with href inside a form, When it is clicked, Then it navigates and submits nothing', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<form id="f"><au-button id="t" type="submit" href="#dest">Go</au-button></form><div id="dest">Dest</div>',
    );
    await page.evaluate(() => {
      window.__buttonSubmits = 0;
      document.getElementById('f')?.addEventListener('submit', (event) => {
        event.preventDefault();
        window.__buttonSubmits = (window.__buttonSubmits ?? 0) + 1;
      });
    });

    await page.locator('#t').click();
    await settle(page);

    expect(await page.evaluate(() => window.__buttonSubmits)).toBe(0);
    expect(await locationHash(page)).toBe('#dest');
  });

  test('AC-5.L18 Given aria-current="page" on a link, Then the inner a has it, and setting "false" removes it', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<au-button id="t" href="#x" aria-current="page">Home</au-button>',
    );
    await expect.poll(() => innerAttribute(page, '#t', 'aria-current', 'a')).toBe('page');

    await page.evaluate(() => document.getElementById('t')?.setAttribute('aria-current', 'false'));
    await expect.poll(() => innerAttribute(page, '#t', 'aria-current', 'a')).toBeNull();
  });
});

test.describe('au-button link styles', () => {
  test('AC-5.L19 Given the links section of the Usage story in the default theme, Then each link matches its button twin and a disabled link is inert', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Usage', '#button-links');
    const properties = [
      'background-color',
      'color',
      'border-top-color',
      'padding-top',
      'min-height',
    ];

    for (const variant of VARIANTS) {
      for (const property of properties) {
        expect(
          await innerStyle(page, `#pair-link-${variant}`, property, 'a'),
          `${variant} ${property}`,
        ).toBe(await innerStyle(page, `#pair-button-${variant}`, property));
      }
      expect(await innerStyle(page, `#pair-link-${variant}`, 'text-decoration-line', 'a')).toBe(
        'none',
      );
    }

    expect(await innerStyle(page, '#link-disabled', 'opacity', 'a')).toBe(
      await innerStyle(page, '#button-disabled', 'opacity'),
    );
    const before = await innerStyle(page, '#link-disabled', 'background-color', 'a');
    await page.locator('#link-disabled').hover();
    await page.waitForTimeout(300);
    expect(await innerStyle(page, '#link-disabled', 'background-color', 'a')).toBe(before);
  });

  test('AC-5.L20 Given forced colors, Then a disabled link is GrayText, the new-tab icon follows the text color and a focused link uses Highlight', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, TITLE, 'Usage', '#button-links');

    expect(await innerStyle(page, '#link-disabled', 'color', 'a')).toBe(
      await probeColor(page, 'color', 'GrayText'),
    );
    const iconStroke = await page
      .locator('#link-new-tab [part="new-tab-icon"]')
      .evaluate((icon) => getComputedStyle(icon).stroke);
    expect(iconStroke).toBe(await innerStyle(page, '#link-new-tab', 'color', 'a'));

    await focusByKeyboard(page, '#link-primary', 'a');
    expect(await focusPath(page)).toEqual(['au-button#link-primary', 'a']);
    expect(await innerStyle(page, '#link-primary', 'outline-color', 'a')).toBe(
      await probeColor(page, 'color', 'Highlight'),
    );
  });

  test('AC-5.L20 Given reduced motion, Then a loading link has no spinner animation', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, request, TITLE, 'Usage', '#button-links');

    const animation = await page
      .locator('#link-loading [part="spinner"]')
      .evaluate((spinner) => getComputedStyle(spinner).animationName);
    expect(animation).toBe('none');
  });

  test('AC-5.L20 Given the new-tab text, Then it is visually hidden but present', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Usage', '#button-links');
    const size = await page.evaluate(() => {
      const anchor = document.getElementById('link-new-tab')?.shadowRoot?.querySelector('a');
      const hidden = Array.from(anchor?.querySelectorAll('span') ?? []).find(
        (span) => span.textContent === '(opens in a new tab)',
      );
      const rect = hidden?.getBoundingClientRect();
      return rect ? { width: rect.width, height: rect.height } : null;
    });

    expect(size).not.toBeNull();
    expect(size?.width).toBeLessThanOrEqual(1);
    expect(size?.height).toBeLessThanOrEqual(1);
  });

  for (const theme of BUTTON_THEMES) {
    test(`AC-5.L21 When axe runs on the links section of the Usage story in the ${theme.name} theme, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, TITLE, 'Usage', '#button-links');
      await applyTheme(page, theme);
      await page.waitForTimeout(300);

      expect(await seriousAxeViolations(page, '[data-section="links"]')).toEqual([]);
    });
  }
});
