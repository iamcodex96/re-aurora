import { expect, test, type Page } from '@playwright/test';
import { applyTheme, seriousAxeViolations, type ButtonTheme } from './helpers/button';
import { openStory, probeColor } from './helpers/overlay';

/**
 * Roadmap Phase 2: the semantic `--aurora-color-info` token (`au-badge` and `au-alert` point at it
 * instead of component-level fallbacks) and the `--aurora-color-surface-muted` token (the disabled
 * and read-only fills of the form controls), both defined by every theme.
 */
const THEMES: readonly ButtonTheme[] = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
];

const rootProperty = (page: Page, name: string): Promise<string> =>
  page.evaluate(
    (property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(),
    name,
  );

/** A computed style property of an element inside the shadow root of the first match of `host`. */
const shadowStyle = (page: Page, host: string, inner: string, property: string): Promise<string> =>
  page.evaluate(
    ([hostSelector, innerSelector, prop]) => {
      const element = document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(innerSelector as string);
      if (!element) throw new Error(`${hostSelector} has no ${innerSelector} in its shadow root.`);
      return getComputedStyle(element).getPropertyValue(prop as string);
    },
    [host, inner, property] as const,
  );

/**
 * A consumer page paints its own canvas. The Storybook body stays white in every theme, so axe would
 * measure light text of a dark theme against white. Paint the themed canvas and text, as an app does.
 */
const paintThemedCanvas = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.body.style.background = 'var(--aurora-color-canvas)';
    document.body.style.color = 'var(--aurora-color-text)';
  });

const colorContrastViolations = async (page: Page, include: string): Promise<string[]> =>
  (await seriousAxeViolations(page, include)).map((item) => item.id);

for (const theme of THEMES) {
  test.describe(`Semantic color tokens in the ${theme.name} theme`, () => {
    test(`AC-3.I1 When the ${theme.name} theme is applied, Then --aurora-color-info is defined`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Feedback/Alert', 'Variants', 'au-alert[variant="info"]');
      await applyTheme(page, theme);
      expect(await rootProperty(page, '--aurora-color-info')).not.toBe('');
    });

    test(`AC-3.I2 When an info badge and an info alert render in the ${theme.name} theme, Then their accent is the info token`, async ({
      page,
      request,
    }) => {
      await openStory(
        page,
        request,
        'Data Display/Badge',
        'Variants',
        'au-badge[color="info"][variant="soft"]',
      );
      await applyTheme(page, theme);
      const info = await probeColor(page, 'color', 'var(--aurora-color-info)');
      await expect
        .poll(() =>
          shadowStyle(page, 'au-badge[color="info"][variant="soft"]', '[part="badge"]', 'color'),
        )
        .toBe(info);

      await openStory(page, request, 'Feedback/Alert', 'Variants', 'au-alert[variant="info"]');
      await applyTheme(page, theme);
      const alertInfo = await probeColor(page, 'color', 'var(--aurora-color-info)');
      await expect
        .poll(() => shadowStyle(page, 'au-alert[variant="info"]', '[part="icon"]', 'color'))
        .toBe(alertInfo);
    });

    test(`AC-3.I3 When info badges and an info alert render in the ${theme.name} theme, Then axe reports no serious violation`, async ({
      page,
      request,
    }) => {
      await openStory(
        page,
        request,
        'Data Display/Badge',
        'Variants',
        'au-badge[color="info"][variant="soft"]',
      );
      await applyTheme(page, theme);
      await paintThemedCanvas(page);
      await expect.poll(() => colorContrastViolations(page, 'au-badge[color="info"]')).toEqual([]);

      await openStory(page, request, 'Feedback/Alert', 'Variants', 'au-alert[variant="info"]');
      await applyTheme(page, theme);
      await paintThemedCanvas(page);
      await expect
        .poll(() => colorContrastViolations(page, 'au-alert[variant="info"]'))
        .toEqual([]);
    });

    test(`AC-3.M1 When the ${theme.name} theme is applied, Then --aurora-color-surface-muted is defined`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Forms/Input', 'Playground', 'au-input');
      await applyTheme(page, theme);
      expect(await rootProperty(page, '--aurora-color-surface-muted')).not.toBe('');
    });

    const FILLS = [
      { tag: 'au-input', title: 'Forms/Input', inner: '.input__control-wrap', readonly: true },
      { tag: 'au-textarea', title: 'Forms/Textarea', inner: '.textarea__control', readonly: true },
      {
        tag: 'au-number-input',
        title: 'Forms/Number Input',
        inner: '.number-input__field',
        readonly: true,
      },
      { tag: 'au-combobox', title: 'Forms/Combobox', inner: '.combobox__input', readonly: false },
      { tag: 'au-select', title: 'Forms/Select', inner: '.select__control', readonly: false },
    ] as const;

    for (const fill of FILLS) {
      test(`AC-3.M2 When ${fill.tag} is disabled${fill.readonly ? ' or read-only' : ''} in the ${theme.name} theme, Then its fill is the surface-muted token`, async ({
        page,
        request,
      }) => {
        await openStory(page, request, fill.title, 'Playground', fill.tag);
        await applyTheme(page, theme);
        const muted = await probeColor(page, 'border', 'var(--aurora-color-surface-muted)');
        const background = async (): Promise<string> => {
          const raw = await shadowStyle(page, fill.tag, fill.inner, 'background-color');
          // A computed `background-color` is `rgb()`; the probe is the border color of the token.
          return raw.replace(/^rgba?\(/, 'rgb(').replace(/,\s*1\)$/, ')');
        };

        await page.evaluate(
          (tag) => document.querySelector(tag)?.setAttribute('disabled', ''),
          fill.tag,
        );
        await expect.poll(background).toBe(muted);
        if (fill.readonly) {
          await page.evaluate((tag) => {
            const element = document.querySelector(tag);
            element?.removeAttribute('disabled');
            element?.setAttribute('readonly', '');
          }, fill.tag);
          await expect.poll(background).toBe(muted);
        }
      });
    }

    const READONLY_CONTROLS = [
      { tag: 'au-input', title: 'Forms/Input', value: 'Read-only value' },
      { tag: 'au-textarea', title: 'Forms/Textarea', value: 'Read-only value' },
      { tag: 'au-number-input', title: 'Forms/Number Input', value: '42' },
    ] as const;

    for (const { tag, title, value } of READONLY_CONTROLS) {
      test(`AC-3.M3 When ${tag} is read-only in the ${theme.name} theme, Then axe reports no serious violation`, async ({
        page,
        request,
      }) => {
        await openStory(page, request, title, 'Playground', tag);
        await applyTheme(page, theme);
        await paintThemedCanvas(page);
        await page.evaluate(
          ([name, text]) => {
            const element = document.querySelector(name as string) as HTMLElement;
            element.setAttribute('readonly', '');
            element.setAttribute('value', text as string);
          },
          [tag, value] as const,
        );
        await expect.poll(() => colorContrastViolations(page, tag)).toEqual([]);
      });
    }
  });
}
