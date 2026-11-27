import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { openModuleFixture } from './helpers/module-fixture';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Feedback/Alert';
const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;
const USAGE_SECTIONS = [
  'variant',
  'title',
  'dismissible',
  'icon',
  'live',
  'dynamic',
  'keyboard',
] as const;

interface RecordedDismiss {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: unknown;
  target: string;
}

declare global {
  interface Window {
    __alertEvents?: RecordedDismiss[];
  }
}

type AlertHost = HTMLElement & { variant: string; live?: string; dismissed: boolean };

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector: string,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, TITLE, name));
  await waitForStoryContent(page, readySelector);
}

const openVariants = (page: Page, request: APIRequestContext) =>
  openStory(page, request, 'Variants', '#alert-variants au-alert >> nth=0');
const openKeyboard = (page: Page, request: APIRequestContext) =>
  openStory(page, request, 'Usage', '#alert-keyboard au-alert >> nth=0');
const openDynamic = (page: Page, request: APIRequestContext) =>
  openStory(page, request, 'Usage', '#alert-dynamic');

/** Record `au-before-dismiss` at the document, with the properties the contract documents. */
async function recordDismissEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__alertEvents = [];
    document.addEventListener('au-before-dismiss', (event) => {
      const target = event.target as HTMLElement;
      window.__alertEvents?.push({
        type: event.type,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        detail: (event as CustomEvent).detail,
        target: `${target.tagName.toLowerCase()}[${target.getAttribute('variant') ?? ''}]`,
      });
    });
  });
}

const recordedEvents = (page: Page) => page.evaluate(() => window.__alertEvents ?? []);

/**
 * Text that assistive technology reads from each matched region, following the flat tree. Neither
 * Playwright's text matchers nor `innerText` include light-DOM text that is slotted into a shadow
 * root, so slot assignments are resolved here.
 */
const regionTexts = (regions: Locator): Promise<string[]> =>
  regions.evaluateAll((elements) => {
    const flatText = (node: Node): string => {
      if (node.nodeType === 3) return node.textContent ?? '';
      if (node.nodeType !== 1) return '';
      const element = node as HTMLElement;
      const children =
        element instanceof HTMLSlotElement
          ? element.assignedNodes({ flatten: true })
          : Array.from(element.childNodes);
      return children.map(flatText).join(' ');
    };
    return elements.map((element) => flatText(element).replace(/\s+/g, ' ').trim());
  });

/** Poll until a region's flat-tree text contains the expected text. */
const expectRegionText = (regions: Locator, text: string) =>
  expect
    .poll(async () => (await regionTexts(regions)).join(' | '), { message: `region text` })
    .toContain(text);

const host = (page: Page, variant: string): Locator =>
  page.locator(`#alert-variants au-alert[variant="${variant}"]`);
const dismissButton = (alert: Locator): Locator => alert.locator('[part="dismiss"]');

/** The deepest focused element, walking through open shadow roots. */
const deepActiveElement = (page: Page) =>
  page.evaluate(() => {
    let active: Element | null = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return {
      tag: active?.tagName.toLowerCase() ?? '',
      part: active?.getAttribute('part') ?? '',
      text: (active?.textContent ?? '').trim(),
      id: active?.id ?? '',
    };
  });

/** Press Tab until the deep active element matches, failing after a bounded number of presses. */
async function tabUntil(
  page: Page,
  matches: (active: Awaited<ReturnType<typeof deepActiveElement>>) => boolean,
) {
  for (let presses = 0; presses < 12; presses += 1) {
    await page.keyboard.press('Tab');
    const active = await deepActiveElement(page);
    expect(active.tag, 'an au-alert host must never take focus').not.toBe('au-alert');
    if (matches(active)) return active;
  }
  throw new Error('The expected element was not reached with Tab.');
}

test.describe('Given the au-alert story catalogue', () => {
  test('When the Storybook catalogue is read, Then the alert has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);
  });

  test('When the usage story is rendered, Then it documents each way to use the alert in its own section', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([...USAGE_SECTIONS]);
    await expect(page.locator('[data-section="variant"] au-alert')).toHaveCount(4);
    await expect(page.locator('[data-section="dismissible"] au-alert[dismissible]')).toHaveCount(1);
    await expect(page.locator('[data-section="icon"] au-alert au-icon[slot="icon"]')).toHaveCount(
      1,
    );
    await expect(page.locator('[data-section="live"] au-alert')).toHaveCount(3);
    await expect(page.locator('[data-section="variant"] article code').first()).toContainText(
      'variant="info"',
    );
  });
});

test.describe('Given au-alert semantics', () => {
  test('AC-3.A11 When Variants renders, Then the danger alert is one alert region and the others are status regions without buttons', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);

    const alerts = page.getByRole('alert');
    await expect(alerts).toHaveCount(1);
    await expectRegionText(alerts, 'Payment failed');
    await expectRegionText(alerts, 'The card was declined. Try another card.');

    const statuses = page.getByRole('status');
    await expect(statuses).toHaveCount(3);
    const texts = await regionTexts(statuses);
    for (const [title, message] of [
      ['Information', 'A new version of this page is available.'],
      ['Profile saved', 'Your changes are visible to your team.'],
      ['Storage almost full', 'You have used 95% of your storage.'],
    ] as const) {
      const own = texts.filter((text) => text.includes(title));
      expect(own, `exactly one status region for "${title}"`).toHaveLength(1);
      expect(own[0]).toContain(message);
    }

    for (const region of [...(await alerts.all()), ...(await statuses.all())]) {
      await expect(region.getByRole('button')).toHaveCount(0);
    }
  });

  test('AC-3.A12 When the live section of Usage renders, Then live overrides the variant role and off is not a live region', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="live"] au-alert >> nth=0');
    const live = page.locator('[data-section="live"]');

    const alertTexts = await regionTexts(live.getByRole('alert'));
    const statusTexts = await regionTexts(live.getByRole('status'));
    const has = (texts: string[], needle: string) => texts.some((text) => text.includes(needle));

    expect(has(alertTexts, 'This action cannot be undone.')).toBe(false);
    expect(has(statusTexts, 'This action cannot be undone.')).toBe(false);
    expect(has(alertTexts, 'Session expiring')).toBe(true);
    expect(has(statusTexts, 'Session expiring')).toBe(false);
    expect(has(statusTexts, 'Sync problem')).toBe(true);
    expect(has(alertTexts, 'Sync problem')).toBe(false);
  });

  test('AC-3.A13 When variant and live change on a connected alert, Then the exposed role follows', async ({
    page,
    request,
  }) => {
    await openDynamic(page, request);
    const status = page.locator('#dynamic-status');
    await expect(status.getByRole('status')).toHaveCount(1);

    await status.evaluate((el) => ((el as AlertHost).variant = 'danger'));
    await expect(status.getByRole('alert')).toHaveCount(1);
    await expect(status.getByRole('status')).toHaveCount(0);

    await status.evaluate((el) => ((el as AlertHost).live = 'polite'));
    await expect(status.getByRole('status')).toHaveCount(1);
    await expect(status.getByRole('alert')).toHaveCount(0);
  });

  test('AC-3.A14 When a danger alert is inserted and a status text changes, Then the regions expose the new content', async ({
    page,
    request,
  }) => {
    await openDynamic(page, request);

    await page.locator('#dynamic-insert').click();
    const inserted = page.locator('#dynamic-inserted').getByRole('alert');
    await expect(inserted).toHaveCount(1);
    await expectRegionText(inserted, 'The card was declined.');
    await expect(page.locator('#dynamic-inserted au-alert au-icon svg')).toHaveCount(1);

    await page.locator('#dynamic-status').evaluate((el) => el.setAttribute('data-marker', 'same'));
    await page.locator('#dynamic-set-text').click();
    await expectRegionText(page.locator('#dynamic-status').getByRole('status'), 'Status update 1');
    await page.locator('#dynamic-set-text').click();
    const status = page.locator('#dynamic-status[data-marker="same"]');
    await expectRegionText(status.getByRole('status'), 'Status update 2');
  });

  test('AC-3.A15 When only the au-alert module is imported, Then au-icon is defined and the alert icon renders an svg', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-alert', '<au-alert variant="success">Saved</au-alert>');

    await expect.poll(() => page.evaluate(() => Boolean(customElements.get('au-icon')))).toBe(true);
    await expect(page.locator('au-alert au-icon svg')).toHaveCount(1);
  });
});

test.describe('Given au-alert empty state and title', () => {
  test('AC-3.A31 When the connected status alert is empty, Then it paints nothing and keeps its live region; with text it is visible', async ({
    page,
    request,
  }) => {
    await openDynamic(page, request);
    const status = page.locator('#dynamic-status');
    const surface = status.locator('[part="alert"]');
    const style = (property: string) =>
      surface.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);

    await expect(status.getByRole('status')).toHaveCount(1);
    expect(await style('border-top-width')).toBe('0px');
    expect(await style('padding-top')).toBe('0px');
    expect(await style('background-color')).toBe('rgba(0, 0, 0, 0)');
    await expect(status.locator('[part="icon"]')).toBeHidden();

    await page.locator('#dynamic-set-text').click();
    await expectRegionText(status.getByRole('status'), 'Status update 1');
    expect(await style('border-top-width')).not.toBe('0px');
    expect(await style('padding-top')).not.toBe('0px');
    expect(await style('background-color')).not.toBe('rgba(0, 0, 0, 0)');
    await expect(status.locator('[part="icon"]')).toBeVisible();
  });

  test('AC-3.A16 When an alert has no title, Then its title part is not displayed until title content appears', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="title"] au-alert >> nth=0');
    const titles = page.locator('[data-section="title"] au-alert [part="title"]');
    await expect(titles.first()).toHaveCSS('display', 'none');

    await page
      .locator('[data-section="title"] au-alert')
      .first()
      .evaluate((el) => el.insertAdjacentHTML('afterbegin', '<strong slot="title">Added</strong>'));
    await expect(titles.first()).toBeVisible();

    await openVariants(page, request);
    const variantTitles = page.locator('#alert-variants au-alert [part="title"]');
    await expect(variantTitles).toHaveCount(4);
    for (const title of await variantTitles.all()) await expect(title).toBeVisible();
  });
});

test.describe('Given au-alert dismissal', () => {
  test('AC-3.A17 When the danger dismiss button is clicked, Then one cancelable composed event fires and the alert is hidden for good', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    await recordDismissEvents(page);
    await page.addStyleTag({ content: 'au-alert[variant="success"] { display: flex; }' });

    await dismissButton(host(page, 'danger')).click();

    const events = await recordedEvents(page);
    expect(events).toEqual([
      {
        type: 'au-before-dismiss',
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: null,
        target: 'au-alert[danger]',
      },
    ]);
    await expect(host(page, 'danger')).toHaveAttribute('dismissed', '');
    await expect(host(page, 'danger')).toBeHidden();
    await expect(page.getByRole('alert')).toHaveCount(0);

    // A consumer display rule on the host must not bring a dismissed alert back.
    await dismissButton(host(page, 'success')).click();
    await expect(host(page, 'success')).toHaveAttribute('dismissed', '');
    await expect(host(page, 'success')).toBeHidden();
  });

  test('AC-3.A18 When a listener cancels au-before-dismiss, Then the alert stays and the button keeps focus', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    await host(page, 'danger').evaluate((el) =>
      el.addEventListener('au-before-dismiss', (event) => event.preventDefault()),
    );

    await dismissButton(host(page, 'danger')).click();

    await expect(host(page, 'danger')).toBeVisible();
    await expect(host(page, 'danger')).not.toHaveAttribute('dismissed');
    expect(await deepActiveElement(page)).toMatchObject({ tag: 'button', part: 'dismiss' });
  });

  test('AC-3.A19 When Tab walks the Keyboard story, Then only the link and dismiss buttons are tab stops and Enter and Space each dismiss once', async ({
    page,
    request,
  }) => {
    await openKeyboard(page, request);
    await recordDismissEvents(page);
    await page.getByRole('button', { name: 'Before', exact: true }).focus();

    await tabUntil(page, (active) => active.tag === 'a' && active.text === 'details');
    await tabUntil(page, (active) => active.part === 'dismiss');
    await page.keyboard.press('Enter');
    await expect(page.locator('#alert-keyboard au-alert[variant="success"]')).toBeHidden();

    await page.locator('#alert-keyboard au-alert[variant="danger"] [part="dismiss"]').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#alert-keyboard au-alert[variant="danger"]')).toBeHidden();

    expect((await recordedEvents(page)).map((event) => event.target)).toEqual([
      'au-alert[success]',
      'au-alert[danger]',
    ]);
  });

  test('AC-3.A19 When focus starts on Before, Then Tab visits the link, both dismiss buttons and After in order', async ({
    page,
    request,
  }) => {
    await openKeyboard(page, request);
    await page.getByRole('button', { name: 'Before', exact: true }).focus();

    const order: string[] = [];
    for (let presses = 0; presses < 4; presses += 1) {
      await page.keyboard.press('Tab');
      const active = await deepActiveElement(page);
      expect(active.tag, 'an au-alert host must never take focus').not.toBe('au-alert');
      order.push(active.part === 'dismiss' ? 'dismiss' : active.text);
    }
    expect(order).toEqual(['details', 'dismiss', 'dismiss', 'After']);
  });

  test('AC-3.A20 When a dismiss button is focused by keyboard, Then it shows a focus outline in the focus color', async ({
    page,
    request,
  }) => {
    await openKeyboard(page, request);
    await page.getByRole('button', { name: 'Before', exact: true }).focus();
    await tabUntil(page, (active) => active.part === 'dismiss');

    const { outlineStyle, outlineColor, focusColor } = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.color = 'var(--aurora-color-focus)';
      document.body.append(probe);
      const resolved = getComputedStyle(probe).color;
      probe.remove();
      let active: Element | null = document.activeElement;
      while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
      const style = getComputedStyle(active as Element);
      return {
        outlineStyle: style.outlineStyle,
        outlineColor: style.outlineColor,
        focusColor: resolved,
      };
    });
    expect(outlineStyle).not.toBe('none');
    expect(outlineColor).toBe(focusColor);
  });

  test('AC-3.A21 When the handler moves focus to the heading, Then focus is there after the alert hides', async ({
    page,
    request,
  }) => {
    await openKeyboard(page, request);
    await page.evaluate(() =>
      document.addEventListener('au-before-dismiss', () =>
        document.getElementById('target')?.focus(),
      ),
    );
    await page.getByRole('button', { name: 'Before', exact: true }).focus();
    await tabUntil(page, (active) => active.part === 'dismiss');
    await page.keyboard.press('Enter');

    await expect(page.locator('#alert-keyboard au-alert[variant="success"]')).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('target');
  });

  test('AC-3.A22 When nothing moves focus, Then focus falls to the body after the alert hides', async ({
    page,
    request,
  }) => {
    await openKeyboard(page, request);
    await page.getByRole('button', { name: 'Before', exact: true }).focus();
    await tabUntil(page, (active) => active.part === 'dismiss');
    await page.keyboard.press('Enter');

    await expect(page.locator('#alert-keyboard au-alert[variant="success"]')).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  });

  test('AC-3.A23 When dismissed goes back to false from code, Then the alert and its role return without an event', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    await recordDismissEvents(page);
    await dismissButton(host(page, 'danger')).click();
    await expect(host(page, 'danger')).toBeHidden();
    await expect(page.getByRole('alert')).toHaveCount(0);

    await host(page, 'danger').evaluate((el) => ((el as AlertHost).dismissed = false));

    await expect(host(page, 'danger')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(1);
    expect(await recordedEvents(page)).toHaveLength(1);
  });
});

test.describe('Given au-alert in a right-to-left context', () => {
  test('AC-3.A24 When the story root is rtl, Then the dismiss button is left of the body and the icon right of the content', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    await page.locator('#alert-variants').evaluate((el) => el.setAttribute('dir', 'rtl'));

    for (const alert of await page.locator('#alert-variants au-alert').all()) {
      const box = async (part: string) => {
        const rect = await alert.locator(`[part="${part}"]`).boundingBox();
        expect(rect, `[part="${part}"] must have a box`).not.toBeNull();
        return rect as { x: number; width: number };
      };
      const [dismiss, body, icon, content] = await Promise.all([
        box('dismiss'),
        box('body'),
        box('icon'),
        box('content'),
      ]);
      expect(dismiss.x + dismiss.width).toBeLessThanOrEqual(body.x + 1);
      expect(icon.x).toBeGreaterThanOrEqual(content.x + content.width - 1);
    }
  });
});

/** Resolve a CSS color (including `var()` and system colors) to its computed `rgb()` form. */
const probeColor = (page: Page, property: 'color' | 'border', value: string): Promise<string> =>
  page.evaluate(
    ([prop, color]) => {
      const probe = document.createElement('div');
      probe.style.cssText = prop === 'border' ? `border: 1px solid ${color}` : `color: ${color}`;
      document.body.append(probe);
      const style = getComputedStyle(probe);
      const computed = prop === 'border' ? style.borderTopColor : style.color;
      probe.remove();
      return computed;
    },
    [property, value] as const,
  );

const surfaceStyle = (alert: Locator, property: string): Promise<string> =>
  alert
    .locator('[part="alert"]')
    .evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

test.describe('Given au-alert theming', () => {
  for (const theme of THEMES) {
    test(`AC-3.A25 When the ${theme} theme is active, Then message text and variant icons use the semantic color tokens`, async ({
      page,
      request,
    }) => {
      await openVariants(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);

      // Poll: colors transition after a theme switch.
      await expect
        .poll(async () =>
          host(page, 'danger')
            .locator('[part="message"]')
            .evaluate((element) => getComputedStyle(element).color),
        )
        .toBe(await probeColor(page, 'color', 'var(--aurora-color-text)'));
      for (const variant of ['danger', 'success']) {
        await expect
          .poll(() =>
            host(page, variant)
              .locator('[part="icon"] au-icon')
              .evaluate((element) => getComputedStyle(element).color),
          )
          .toBe(await probeColor(page, 'color', `var(--aurora-color-${variant})`));
      }
    });
  }

  test('AC-3.A26 When a consumer sets --aurora-alert-danger-border on the host, Then the danger border uses it', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    await host(page, 'danger').evaluate((element) =>
      (element as HTMLElement).style.setProperty('--aurora-alert-danger-border', 'rgb(1, 2, 3)'),
    );

    await expect
      .poll(() => surfaceStyle(host(page, 'danger'), 'border-top-color'))
      .toBe('rgb(1, 2, 3)');
  });

  test('AC-3.A27 When forced colors are active, Then every alert uses CanvasText borders and variants differ by icon shape', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openVariants(page, request);

    const canvasText = await probeColor(page, 'border', 'CanvasText');
    for (const alert of await page.locator('#alert-variants au-alert').all()) {
      await expect.poll(() => surfaceStyle(alert, 'border-top-color')).toBe(canvasText);
      expect(await surfaceStyle(alert, 'border-top-width')).not.toBe('0px');
    }
    const icons = await page
      .locator('#alert-variants au-alert [part="icon"] au-icon')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('icon')));
    expect(icons).toHaveLength(4);
    expect(new Set(icons).size).toBe(4);
  });

  test('AC-3.A28 When reduced motion is requested, Then every transition duration of the button, surface and body is 0s', async ({
    page,
    request,
  }) => {
    await openVariants(page, request);
    const danger = host(page, 'danger');
    const durations = (part: string) =>
      danger
        .locator(`[part="${part}"]`)
        .evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(await durations('dismiss')).not.toMatch(/^(0s(, )?)+$/);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const part of ['dismiss', 'alert', 'body']) {
      const list = (await durations(part)).split(',').map((value) => value.trim());
      expect(
        list.every((value) => value === '0s'),
        `${part}: ${list.join(', ')}`,
      ).toBe(true);
    }
  });
});

test.describe('Given au-alert accessibility', () => {
  const seriousOrCritical = async (page: Page) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    return results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    );
  };

  for (const theme of THEMES) {
    test(`AC-3.A29 When axe runs on Variants in the ${theme} theme, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      // Stabilize colors: they otherwise transition after the theme switch and skew contrast.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openVariants(page, request);
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await expect(page.locator('#alert-variants au-alert [part="alert"]')).toHaveCount(4);
      await expect(host(page, 'danger').locator('[part="dismiss"]')).toBeVisible();

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }

  for (const theme of THEMES) {
    test(`AC-3.A29 When axe runs on Usage in the ${theme} theme, Then it reports no serious or critical violations`, async ({
      page,
      request,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openStory(page, request, 'Usage', '[data-section="variant"] au-alert >> nth=0');
      await page.evaluate((value) => {
        document.documentElement.setAttribute('data-aurora-theme', value);
      }, theme);
      await expect(page.locator('au-alert [part="alert"]').first()).toBeVisible();

      expect(await seriousOrCritical(page)).toEqual([]);
    });
  }
});
