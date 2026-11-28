import {
  expect,
  test,
  type APIRequestContext,
  type ElementHandle,
  type Locator,
  type Page,
} from '@playwright/test';
import { recordAnnouncements, type AnnouncementRecord } from '../helpers/live-announcer';
import { contrastRatio } from './helpers/button';
import {
  BACKFORWARD_CACHE_DISABLED,
  leaveAndReturnThroughHistory,
  openRestoreFixture,
} from './helpers/form-restore';
import { announcerContent } from './helpers/live-announcer';
import {
  THEMES,
  applyTheme,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Combobox';
const POLL = { timeout: 5000 };
const F5 = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France', disabled: true },
  { value: 'fi', label: 'Finland' },
  { value: 'ie', label: 'Éire' },
];

// AC-7.CX15 needs real history navigation, so keep the back/forward cache out of the picture.
test.use({ launchOptions: BACKFORWARD_CACHE_DISABLED });

type ComboboxHost = HTMLElement & { value: string; query: string; open: boolean };

interface RecordedEvent {
  type: string;
  /** True when the event target, seen at the document, is the combobox host itself. */
  onHost: boolean;
  value: string;
  entries: string[][];
}

declare global {
  interface Window {
    __comboboxEvents?: RecordedEvent[];
    __recorder?: { records: AnnouncementRecord[]; stop(): void };
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-combobox >> nth=0',
): Promise<void> {
  await openStoryAt(page, request, TITLE, name, readySelector);
  await expect(page.locator('au-combobox input').first()).toBeVisible();
}

const usage = (page: Page, request: APIRequestContext, section: string) =>
  openStory(page, request, 'Usage', `[data-section="${section}"] au-combobox >> nth=0`);

/** Record `input` and `change` from au-combobox hosts, and form submit and reset, at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__comboboxEvents = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === 'AU-COMBOBOX') {
          window.__comboboxEvents?.push({
            type,
            onHost: true,
            value: (target as ComboboxHost).value,
            entries: [],
          });
        }
      });
    }
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const entries: string[][] = [];
        if (type === 'submit') {
          new FormData(event.target as HTMLFormElement).forEach((value, key) =>
            entries.push([key, String(value)]),
          );
        }
        window.__comboboxEvents?.push({ type, onHost: false, value: '', entries });
      });
    }
  });
}

const events = (page: Page, ...types: string[]): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__comboboxEvents ?? []).filter((event) => wanted.includes(event.type)),
    types,
  );

/** Start the shared announcement recorder (`tests/helpers/live-announcer.ts`) in the page. */
async function recordAnnouncementsInPage(page: Page): Promise<void> {
  await page.evaluate((source) => {
    const recordAnnouncementsInPage = new Function(`return (${source})`)() as (doc: Document) => {
      records: AnnouncementRecord[];
      stop(): void;
    };
    window.__recorder = recordAnnouncementsInPage(document);
  }, recordAnnouncements.toString());
}

const announced = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window.__recorder?.records ?? []).map((record) => record.text));

const combobox = (page: Page, selector = 'au-combobox'): Locator => page.locator(selector).first();
const inputOf = (host: Locator): Locator => host.locator('input[role="combobox"]');
const popupOf = (host: Locator): Locator => host.locator('[part="popup"]');
const optionsOf = (host: Locator): Locator => host.locator('[part~="option"]');
const hostValue = (host: Locator): Promise<string> =>
  host.evaluate((element) => (element as ComboboxHost).value);
const hostOpen = (host: Locator): Promise<boolean> =>
  host.evaluate((element) => (element as ComboboxHost).open);

const style = (locator: Locator, property: string): Promise<string> =>
  locator.evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

/** The combobox node in Chromium's accessibility tree (raw CDP: `activedescendant`). */
async function comboboxAx(
  page: Page,
  input: Locator,
): Promise<{
  role: string | undefined;
  name: string | undefined;
  expanded: boolean | undefined;
  activeDescendant: string | undefined;
}> {
  const handle = (await input.elementHandle()) as ElementHandle;
  const session = await page.context().newCDPSession(page);
  try {
    await handle.evaluate((element) => {
      (window as unknown as Record<string, unknown>).__comboboxAxProbe = element;
    });
    const { result } = await session.send('Runtime.evaluate', {
      expression: 'window.__comboboxAxProbe',
    });
    if (!result.objectId) throw new Error('Could not resolve the input in the browser.');
    const { node } = await session.send('DOM.describeNode', { objectId: result.objectId });
    await session.send('Runtime.releaseObject', { objectId: result.objectId });
    const { nodes } = (await session.send('Accessibility.getPartialAXTree', {
      backendNodeId: node.backendNodeId,
      fetchRelatives: false,
    })) as {
      nodes: Array<{
        role?: { value?: unknown };
        name?: { value?: unknown };
        properties?: Array<{
          name: string;
          value?: { value?: unknown; relatedNodes?: Array<{ idref?: string; text?: string }> };
        }>;
      }>;
    };
    const ax = nodes[0];
    const property = (name: string) => ax?.properties?.find((candidate) => candidate.name === name);
    const text = (value: unknown): string | undefined =>
      typeof value === 'string' ? value : undefined;
    const expanded = property('expanded')?.value?.value;
    const active = property('activedescendant')?.value?.relatedNodes?.[0];
    return {
      role: text(ax?.role?.value),
      name: text(ax?.name?.value),
      expanded: typeof expanded === 'boolean' ? expanded : undefined,
      activeDescendant: active?.idref ?? active?.text,
    };
  } finally {
    await handle.evaluate(() => {
      delete (window as unknown as Record<string, unknown>).__comboboxAxProbe;
    });
    await session.detach();
  }
}

/** `[x, y, width, height]` of an element, in CSS pixels of the viewport. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element has no box.');
  return box;
}

const alphaOfColor = (value: string): number => {
  const slash = /\/\s*([\d.]+%?)\s*\)$/.exec(value)?.[1];
  if (slash) return slash.endsWith('%') ? Number(slash.slice(0, -1)) / 100 : Number(slash);
  const rgba = /^rgba\(.*,\s*([\d.]+)\)$/.exec(value)?.[1];
  return rgba === undefined ? 1 : Number(rgba);
};

test.describe('Given au-combobox inside a modal au-dialog (CX-D14)', () => {
  test('AC-7.CX17 When the popup is open in a modal dialog and Escape is pressed, Then only the popup closes, a second Escape closes the dialog, and an option click works', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#in-dialog-open');
    await page.locator('#in-dialog-open').click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    const host = combobox(page, '#in-dialog-combobox');
    await inputOf(host).click();
    await expect(popupOf(host)).toBeVisible();
    expect(await hostOpen(host)).toBe(true);

    // The option click works while the dialog is open (the popup is not inert).
    await optionsOf(host).filter({ hasText: 'Finland' }).click();
    expect(await hostValue(host)).toBe('fi');
    await expect(popupOf(host)).toBeHidden();

    // Open again and press Escape: only the popup closes.
    await inputOf(host).focus();
    await page.keyboard.press('ArrowDown');
    await expect(popupOf(host)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popupOf(host)).toBeHidden();
    await expect(dialog).toBeVisible();
    expect(await hostOpen(host)).toBe(false);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('Given the au-combobox Playground', () => {
  test('AC-7.CX12 When the user types fi, Then the popup is below the field, the AX tree reports expanded with Finland active, 1 result is announced, and Enter commits with one change at the document', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = combobox(page);
    const input = inputOf(host);
    await input.click();
    await page.keyboard.type('fi');

    await expect(popupOf(host)).toBeVisible();
    const field = await boxOf(host.locator('[part="field"]'));
    const popup = await boxOf(popupOf(host));
    expect(popup.y).toBeGreaterThanOrEqual(field.y + field.height - 1);
    expect(popup.width).toBeGreaterThanOrEqual(field.width - 1);

    const ax = await comboboxAx(page, input);
    expect(ax.role).toBe('combobox');
    expect(ax.name).toBe('Country');
    expect(ax.expanded).toBe(true);
    const finland = optionsOf(host).filter({ hasText: 'Finland' });
    const finlandId = await finland.getAttribute('id');
    expect(ax.activeDescendant === finlandId || ax.activeDescendant === 'Finland').toBe(true);
    await expect.poll(() => announcerContent(page), { timeout: 8000 }).toContain('1 result');

    await page.keyboard.press('Enter');

    await expect(input).toHaveValue('Finland');
    expect(await hostValue(host)).toBe('fi');
    const changes = await events(page, 'change');
    expect(changes).toHaveLength(1);
    expect(changes[0]?.onHost).toBe(true);
    expect(changes[0]?.value).toBe('fi');
    expect(await events(page, 'input')).toHaveLength(2);
  });

  test('AC-7.CX13 When the user presses ArrowDown twice and clicks outside, Then the popup closes, no change fires and the focus is where the click landed', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = combobox(page);
    await inputOf(host).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(popupOf(host)).toBeVisible();

    await page.locator('#outside').click();

    await expect(popupOf(host)).toBeHidden();
    expect(await events(page, 'change')).toEqual([]);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('outside');
    expect(await hostValue(host)).toBe('');
  });

  test('AC-7.CX13 When the user types xyz and tabs away, Then the input reverts to the selected label, or to empty without a selection', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = combobox(page);
    const input = inputOf(host);
    await input.click();
    await page.keyboard.type('xyz');
    await page.keyboard.press('Tab');
    await expect(input).toHaveValue('');
    expect(await hostValue(host)).toBe('');

    await input.click();
    await page.keyboard.type('fi');
    await page.keyboard.press('Enter');
    await expect(input).toHaveValue('Finland');
    await page.keyboard.press('Control+a');
    await page.keyboard.type('xyz');
    await page.keyboard.press('Tab');

    await expect(input).toHaveValue('Finland');
    expect(await hostValue(host)).toBe('fi');
  });

  test('AC-7.CX16 When the combobox sits in a 100px overflow hidden container, Then the open popup is fully visible and anchored to the field', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.evaluate(() => {
      const host = document.querySelector('au-combobox') as HTMLElement;
      const box = document.createElement('div');
      box.id = 'clip';
      box.style.cssText = 'overflow: hidden; height: 100px; width: 20rem; padding: 0.5rem;';
      host.before(box);
      box.append(host);
    });
    const host = combobox(page);
    await inputOf(host).click();
    await page.keyboard.type('a');
    await expect(popupOf(host)).toBeVisible();

    const clip = await boxOf(page.locator('#clip'));
    const popup = await boxOf(popupOf(host));
    const field = await boxOf(host.locator('[part="field"]'));
    expect(popup.y + popup.height).toBeGreaterThan(clip.y + clip.height);
    // The point at the bottom of the popup hits the combobox, not the clipping container.
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x as number, y as number)?.tagName,
      [popup.x + popup.width / 2, popup.y + popup.height - 4] as const,
    );
    expect(hit).toBe('AU-COMBOBOX');
    expect(Math.abs(popup.x - field.x)).toBeLessThanOrEqual(2);
  });

  test('AC-7.CX16 When the combobox is near the bottom of the viewport, Then the popup flips above the field', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.evaluate(() => {
      const host = document.querySelector('au-combobox') as HTMLElement;
      const box = document.createElement('div');
      box.id = 'bottom';
      box.style.cssText =
        'position: fixed; inset-block-end: 0.5rem; inset-inline-start: 1rem; width: 20rem;';
      host.before(box);
      box.append(host);
    });
    const host = combobox(page);
    await inputOf(host).click();
    await page.keyboard.press('ArrowDown');
    await expect(popupOf(host)).toBeVisible();

    const popup = await boxOf(popupOf(host));
    const field = await boxOf(host.locator('[part="field"]'));
    expect(popup.y + popup.height).toBeLessThanOrEqual(field.y + 1);
  });
});

test.describe('Given au-combobox async options', () => {
  test('AC-7.CX14 When the user types ger into the async section, Then loading is shown and announced, the response renders one option, and 1 result is announced once', async ({
    page,
    request,
  }) => {
    await usage(page, request, 'async');
    await recordAnnouncementsInPage(page);
    const host = combobox(page, '#async-combobox');
    await inputOf(host).click();
    // Opening announces its own count. Wait for the region to settle, then look only at what typing adds.
    await expect.poll(() => announced(page), { timeout: 8000 }).not.toEqual([]);
    // The announcer writes a text at most every 500 ms, so let that interval pass before typing.
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      window.__recorder?.records.splice(0);
    });
    await page.keyboard.type('ger', { delay: 30 });

    await expect(host.locator('[part="status"]')).toHaveText('Loading…');
    await expect(host.locator('[part="listbox"]')).toHaveAttribute('aria-busy', 'true');
    await expect(optionsOf(host)).toHaveCount(1, { timeout: 5000 });
    await expect(optionsOf(host)).toHaveText(['Germany']);
    await expect(host.locator('[part="listbox"]')).not.toHaveAttribute('aria-busy', 'true');

    await expect.poll(() => announced(page), { timeout: 8000 }).toContain('1 result');
    const texts = await announced(page);
    expect(texts.filter((text) => text === 'Loading…')).toHaveLength(1);
    // Typing fast produces at most one count announcement.
    expect(texts.filter((text) => /result/.test(text))).toHaveLength(1);
  });
});

test.describe('Given au-combobox in a form', () => {
  const openForm = (page: Page, request: APIRequestContext) =>
    openStory(page, request, 'Usage', '#combobox-form au-combobox >> nth=0');

  test('AC-7.CX15 When the user selects Finland and the form is submitted, Then FormData has country fi and nothing from a disabled combobox or fieldset', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    await recordEvents(page);
    const country = combobox(page, 'au-combobox[name="country"]');
    await inputOf(country).click();
    await page.keyboard.type('fi');
    await page.keyboard.press('Enter');
    await expect(inputOf(country)).toHaveValue('Finland');
    await combobox(page, 'au-combobox[name="plan"]').evaluate((element) => {
      (element as ComboboxHost).value = 'pro';
    });
    // The required combobox needs a selection before the form can submit.
    await combobox(page, 'au-combobox[name="required-country"]').evaluate((element) => {
      (element as ComboboxHost).value = 'de';
    });

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length, POLL).toBe(1);
    const entries = (await events(page, 'submit'))[0]?.entries ?? [];
    expect(entries.find(([key]) => key === 'country')?.[1]).toBe('fi');
    expect(entries.find(([key]) => key === 'plan')?.[1]).toBe('pro');
    expect(entries.find(([key]) => key === 'required-country')?.[1]).toBe('de');
    expect(entries.some(([key]) => key === 'off')).toBe(false);
    expect(entries.some(([key]) => key === 'inside')).toBe(false);
  });

  test('AC-7.CX15 When the form is reset, Then the initial value and label are back and no change fires', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    const plan = combobox(page, 'au-combobox[name="plan"]');
    const initial = await hostValue(plan);
    await plan.evaluate((element) => {
      (element as ComboboxHost).value = 'team';
    });
    await recordEvents(page);

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect.poll(() => hostValue(plan), POLL).toBe(initial);
    await expect(inputOf(plan)).toHaveValue(initial === 'free' ? 'Free' : '');
    expect(await events(page, 'change')).toEqual([]);
  });

  test('AC-7.CX15 When a required combobox is empty, Then it is invalid, and after a failed submit the input has aria-invalid', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    const required = combobox(page, 'au-combobox[name="required-country"]');
    const formValid = () =>
      page.locator('#combobox-form').evaluate((form) => (form as HTMLFormElement).checkValidity());
    expect(await formValid()).toBe(false);

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect(inputOf(required)).toHaveAttribute('aria-invalid', 'true');
    await required.evaluate((element) => {
      (element as ComboboxHost).value = 'de';
    });
    expect(await formValid()).toBe(true);
  });

  test('AC-7.CX15 When an ancestor fieldset is disabled, Then the combobox cannot be focused or opened, and it works again when the fieldset is enabled', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    const inside = combobox(page, 'au-combobox[name="inside"]');
    await expect(inputOf(inside)).toBeDisabled();
    await inputOf(inside).click({ force: true });
    await expect(inputOf(inside)).not.toBeFocused();
    expect(await hostOpen(inside)).toBe(false);

    await page.locator('#combobox-disabled-fieldset').evaluate((element) => {
      (element as HTMLFieldSetElement).disabled = false;
    });

    await expect(inputOf(inside)).toBeEnabled();
    await inputOf(inside).click();
    await expect(popupOf(inside)).toBeVisible();
  });

  test('AC-7.CX15 When the user selects a value in a static form and history is traversed, Then the selection is restored', async ({
    page,
  }) => {
    // A static fixture is used because Chromium does not restore script-rendered controls.
    await openRestoreFixture(
      page,
      'au-combobox',
      '<au-combobox name="country" label="Country"></au-combobox>',
    );
    const setOptions = (): Promise<void> =>
      page.evaluate((options) => {
        (document.querySelector('au-combobox') as unknown as { options: unknown }).options =
          options;
      }, F5);
    await setOptions();
    const host = combobox(page);
    await inputOf(host).click();
    await page.keyboard.type('fi');
    await page.keyboard.press('Enter');
    expect(await hostValue(host)).toBe('fi');

    await leaveAndReturnThroughHistory(page, 'au-combobox');
    await setOptions();

    await expect.poll(() => hostValue(host), POLL).toBe('fi');
    await expect(inputOf(host)).toHaveValue('Finland');
  });
});

test.describe('Given au-combobox theming and accessibility', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-7.CXT1 When the Playground popup is open in the ${name} theme, Then axe reports no serious or critical violation`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await applyTheme(page, theme, scheme);
      await inputOf(combobox(page)).click();
      await page.keyboard.type('f');
      await expect(popupOf(combobox(page))).toBeVisible();
      await frames(page, 3);

      await expectNoSeriousViolations(page);
      await expectNoContrastViolations(page);
    });

    test(`AC-7.CXT2 When the popup is open in the ${name} theme, Then the active option text on its background is at least 4.5:1, the active bar at least 3:1 against the popup, and the popup has the overlay alpha`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Playground');
      await applyTheme(page, theme, scheme);
      const host = combobox(page);
      await inputOf(host).click();
      await page.keyboard.press('ArrowDown');
      await expect(popupOf(host)).toBeVisible();

      const activeOption = host.locator('[part~="active"]');
      await expect(activeOption).toHaveCount(1);
      const text = await style(activeOption, 'color');
      const background = await style(activeOption, 'background-color');
      expect(contrastRatio(text, background), `${text} on ${background}`).toBeGreaterThanOrEqual(
        4.5,
      );

      const overlayAlpha = await page.evaluate(() =>
        Number(
          getComputedStyle(document.documentElement)
            .getPropertyValue('--aurora-effect-overlay-alpha')
            .trim() || '1',
        ),
      );
      expect(alphaOfColor(await style(popupOf(host), 'background-color'))).toBe(overlayAlpha);

      // The 2px bar of the active option is not color alone (a background comes with it), and it
      // still needs 3:1 against the popup surface.
      const bar = await activeOption.evaluate(
        (element) => getComputedStyle(element, '::before').backgroundColor,
      );
      const surface = await style(popupOf(host), 'background-color');
      expect(contrastRatio(bar, surface), `${bar} on ${surface}`).toBeGreaterThanOrEqual(3);
    });
  }

  test('AC-7.CXT3 When forced colors are active, Then the field border is FieldText, the active option is Highlight on HighlightText, a disabled field is GrayText and an invalid one is Mark', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');
    const [fieldText, highlight, highlightText, grayText, mark] = (await Promise.all(
      ['FieldText', 'Highlight', 'HighlightText', 'GrayText', 'Mark'].map((color) =>
        probe(page, 'color', color),
      ),
    )) as [string, string, string, string, string];
    const variant = (name: string) => combobox(page, `[data-variant="${name}"]`);

    expect(await style(inputOf(variant('default')), 'border-top-color')).toBe(fieldText);
    expect(await style(inputOf(variant('disabled')), 'border-top-color')).toBe(grayText);
    expect(await style(inputOf(variant('invalid')), 'border-top-color')).toBe(mark);

    await inputOf(variant('default')).click();
    await page.keyboard.press('ArrowDown');
    const activeOption = variant('default').locator('[part~="active"]');
    await expect(activeOption).toHaveCount(1);
    expect(await style(activeOption, 'background-color')).toBe(highlight);
    expect(await style(activeOption, 'color')).toBe(highlightText);
    expect(await style(popupOf(variant('default')), 'border-top-color')).toBe(
      await probe(page, 'color', 'CanvasText'),
    );
  });

  test('AC-7.CXT4 When reduced motion is requested, Then the field and popup transitions are 0s, and they are greater than 0s otherwise', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = combobox(page);
    const seconds = (value: string): number[] =>
      value
        .split(',')
        .map((part) => (part.trim().endsWith('ms') ? parseFloat(part) / 1000 : parseFloat(part)));
    // A consumer's own duration token must not escape the reduced-motion policy.
    await host.evaluate((element) =>
      element.style.setProperty('--aurora-combobox-transition-duration', '300ms'),
    );
    expect(
      Math.max(...seconds(await style(host.locator('[part="input"]'), 'transition-duration'))),
    ).toBeGreaterThan(0);
    expect(Math.max(...seconds(await style(popupOf(host), 'transition-duration')))).toBeGreaterThan(
      0,
    );

    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect
      .poll(async () =>
        Math.max(...seconds(await style(host.locator('[part="input"]'), 'transition-duration'))),
      )
      .toBe(0);
    await expect
      .poll(async () => Math.max(...seconds(await style(popupOf(host), 'transition-duration'))))
      .toBe(0);
  });

  test('AC-7.CXT5 When the combobox is focused by keyboard, Then it shows a visible focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.keyboard.press('Tab');
    const input = inputOf(combobox(page));
    await expect(input).toBeFocused();

    expect(await style(input, 'outline-style')).not.toBe('none');
    expect(parseFloat(await style(input, 'outline-width'))).toBeGreaterThan(0);
  });

  test('AC-7.CXT6 When the Usage story is shown in the default theme, Then axe is clean', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage');
    await frames(page, 3);
    await expectNoSeriousViolations(page);
  });
});

test.describe('Given the au-combobox stories', () => {
  test('AC-7.CX18 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section in order with its controls disabled', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="basic"]');
    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([
      'basic',
      'filter',
      'async',
      'descriptions',
      'states',
      'localization',
      'in-dialog',
      'rtl',
      'form',
      'theming',
    ]);

    for (const section of sections) {
      // The dialog section shows its combobox only after the dialog opens.
      const shown =
        section === 'in-dialog'
          ? page.locator('#in-dialog-open')
          : page.locator(`[data-section="${section}"] au-combobox`).first();
      await expect(shown).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();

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
