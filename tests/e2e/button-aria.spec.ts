import { expect, test } from '@playwright/test';
import { axNode } from './helpers/ax';
import {
  BUTTON_THEMES,
  applyTheme,
  focusPath,
  innerControl,
  innerStyle,
  seriousAxeViolations,
} from './helpers/button';
import { openModuleFixture } from './helpers/module-fixture';
import { expectStoryIndexed } from './helpers/storybook';
import { openStory, probeColor } from './helpers/overlay';

const TITLE = 'Actions/Button';
const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'] as const;

test.describe('au-button ARIA states in the browser', () => {
  test('Given the Toggle, Menu Trigger and Links stories, Then they are indexed', async ({
    request,
  }) => {
    await expectStoryIndexed(
      request,
      ['Toggle', 'Menu Trigger', 'Links'].map((name) => ({ title: TITLE, name })),
    );
  });

  test('AC-5.A10 Given aria-pressed on the host, When it changes by script, Then the inner button AX node follows true, false and mixed', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<au-button id="t" aria-pressed="true">Bold</au-button>',
    );
    const inner = await innerControl(page, '#t');

    await expect.poll(async () => (await axNode(page, inner)).role).toBe('button');
    expect((await axNode(page, inner)).name).toBe('Bold');
    await expect.poll(async () => (await axNode(page, inner)).pressed).toBe('true');

    await page.evaluate(() => document.getElementById('t')?.setAttribute('aria-pressed', 'false'));
    await expect.poll(async () => (await axNode(page, inner)).pressed).toBe('false');

    await page.evaluate(() => document.getElementById('t')?.setAttribute('aria-pressed', 'mixed'));
    await expect.poll(async () => (await axNode(page, inner)).pressed).toBe('mixed');
  });

  test('AC-5.A11 Given aria-expanded, aria-haspopup and aria-controls, Then the inner button AX node reports expanded, hasPopup and controls, and expanded follows script', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<au-button id="t" aria-expanded="false" aria-haspopup="menu" aria-controls="m">Actions</au-button><ul id="m"><li>One</li></ul>',
    );
    const inner = await innerControl(page, '#t');

    await expect.poll(async () => (await axNode(page, inner)).expanded).toBe(false);
    const node = await axNode(page, inner);
    expect(node.hasPopup).toBe('menu');
    expect(node.controls).toEqual(['m']);

    await page.evaluate(() => document.getElementById('t')?.setAttribute('aria-expanded', 'true'));
    await expect.poll(async () => (await axNode(page, inner)).expanded).toBe(true);
  });

  test('AC-5.A12 Given a popover invoker that also writes aria-expanded, When it is clicked and Escape is pressed, Then the platform owns the expanded state', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      ['au-button', 'au-popover'],
      '<au-button id="t" popovertarget="p" aria-expanded="false">Open</au-button><au-popover id="p">Hi</au-popover>',
    );
    const inner = await innerControl(page, '#t');

    await page.locator('#t').click();
    await expect
      .poll(() => page.evaluate(() => document.getElementById('p')?.matches(':popover-open')))
      .toBe(true);
    await expect.poll(async () => (await axNode(page, inner)).expanded).toBe(true);

    await page.keyboard.press('Escape');
    await expect
      .poll(() => page.evaluate(() => document.getElementById('p')?.matches(':popover-open')))
      .toBe(false);
    await expect.poll(async () => (await axNode(page, inner)).expanded).toBe(false);
  });

  test('AC-5.A13 Given aria-current="page", Then the inner button carries the attribute and axe reports no serious violation', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<au-button id="t" aria-current="page">Home</au-button>',
    );

    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .getElementById('t')
            ?.shadowRoot?.querySelector('button')
            ?.getAttribute('aria-current'),
        ),
      )
      .toBe('page');
    expect(await seriousAxeViolations(page, '#t')).toEqual([]);
  });
});

test.describe('au-button pressed visuals', () => {
  for (const theme of BUTTON_THEMES) {
    test(`AC-5.A14 When the Toggle story renders in the ${theme.name} theme, Then pressed controls have an inset ring, unpressed none, and mixed differs from both`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, TITLE, 'Toggle', '#button-toggle');
      await applyTheme(page, theme);

      const shadowOf = (id: string) => innerStyle(page, `#${id}`, 'box-shadow');
      for (const variant of VARIANTS) {
        await expect.poll(() => shadowOf(`toggle-${variant}-on`)).toContain('inset');
        await expect.poll(() => shadowOf(`toggle-${variant}-off`)).toBe('none');
      }
      const pressed = await shadowOf('toggle-secondary-on');
      const mixed = await shadowOf('toggle-mixed');
      expect(mixed).not.toBe('none');
      expect(mixed).not.toBe(pressed);
    });
  }

  test('AC-5.A14 When forced colors are active, Then a pressed control uses SelectedItem and SelectedItemText while an unpressed one does not', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, TITLE, 'Toggle', '#button-toggle');
    const selectedItem = await probeColor(page, 'color', 'SelectedItem');
    const selectedText = await probeColor(page, 'color', 'SelectedItemText');

    await expect
      .poll(() => innerStyle(page, '#toggle-primary-on', 'background-color'))
      .toBe(selectedItem);
    expect(await innerStyle(page, '#toggle-primary-on', 'color')).toBe(selectedText);
    expect(await innerStyle(page, '#toggle-primary-off', 'background-color')).not.toBe(
      selectedItem,
    );
  });

  test('AC-5.A14 When a pressed toggle is focused by keyboard, Then it shows the focus outline and keeps its inset ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, TITLE, 'Toggle', '#button-toggle');

    for (let presses = 0; presses < 4; presses += 1) {
      await page.keyboard.press('Tab');
      if ((await focusPath(page))[0] === 'au-button#toggle-primary-on') break;
    }
    expect(await focusPath(page)).toEqual(['au-button#toggle-primary-on', 'button']);

    expect(await innerStyle(page, '#toggle-primary-on', 'outline-style')).not.toBe('none');
    expect(await innerStyle(page, '#toggle-primary-on', 'box-shadow')).toContain('inset');
  });
});

test.describe('au-button ARIA stories accessibility', () => {
  for (const theme of BUTTON_THEMES) {
    for (const [story, ready] of [
      ['Toggle', '#button-toggle'],
      ['Menu Trigger', '#button-menu'],
    ] as const) {
      test(`AC-5.A15 When axe runs on the ${story} story in the ${theme.name} theme, Then it reports no serious or critical violations`, async ({
        page,
        request,
      }) => {
        await openStory(page, request, TITLE, story, ready);
        await applyTheme(page, theme);
        await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 300)));

        expect(await seriousAxeViolations(page)).toEqual([]);
      });
    }
  }
});
