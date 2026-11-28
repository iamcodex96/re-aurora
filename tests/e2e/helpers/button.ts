import AxeBuilder from '@axe-core/playwright';
import type { ElementHandle, Locator, Page } from '@playwright/test';

/** The themes the `au-button` criteria run in. "Dark" variants of glass and minimal set the color scheme. */
export const BUTTON_THEMES = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'minimal', theme: 'minimal', scheme: null },
] as const;

/** The themes of the danger contrast criterion (AC-5.D1). */
export const DANGER_THEMES = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
] as const;

export type ButtonTheme = {
  readonly name: string;
  readonly theme: string | null;
  readonly scheme: string | null;
};

/** Set `data-aurora-theme` (and the optional color scheme) on the document element. */
export async function applyTheme(page: Page, { theme, scheme }: ButtonTheme): Promise<void> {
  await page.evaluate(
    ([nextTheme, nextScheme]) => {
      const root = document.documentElement;
      if (nextTheme) root.setAttribute('data-aurora-theme', nextTheme);
      else root.removeAttribute('data-aurora-theme');
      if (nextScheme) root.setAttribute('data-aurora-color-scheme', nextScheme);
      else root.removeAttribute('data-aurora-color-scheme');
    },
    [theme, scheme] as const,
  );
}

/** The inner control of an `au-button`: its native `<button>`, or its `<a>` in link mode. */
export async function innerControl(
  page: Page,
  selector: string,
  tag: 'button' | 'a' = 'button',
): Promise<ElementHandle<Element>> {
  const handle = await page.evaluateHandle(
    ([target, inner]) =>
      (document.querySelector(target as string) as HTMLElement).shadowRoot?.querySelector(
        inner as string,
      ),
    [selector, tag] as const,
  );
  const element = handle.asElement();
  if (!element) throw new Error(`${selector} has no <${tag}> in its shadow root.`);
  return element;
}

/** A computed style property of the inner control of an `au-button`. */
export const innerStyle = (
  page: Page,
  selector: string,
  property: string,
  tag: 'button' | 'a' = 'button',
): Promise<string> =>
  page.evaluate(
    ([target, prop, inner]) => {
      const element = (
        document.querySelector(target as string) as HTMLElement
      ).shadowRoot?.querySelector(inner as string) as Element;
      return getComputedStyle(element).getPropertyValue(prop as string);
    },
    [selector, property, tag] as const,
  );

/** An attribute of the inner control, or `null` when it is absent. */
export const innerAttribute = (
  page: Page,
  selector: string,
  name: string,
  tag: 'button' | 'a' = 'button',
): Promise<string | null> =>
  page.evaluate(
    ([target, attribute, inner]) =>
      (document.querySelector(target as string) as HTMLElement).shadowRoot
        ?.querySelector(inner as string)
        ?.getAttribute(attribute as string) ?? null,
    [selector, name, tag] as const,
  );

/**
 * Reach an `au-button` the way a keyboard user does: focus its inner control, step back one
 * control and press Tab again, so the page is in keyboard modality and `:focus-visible` applies.
 */
export async function focusByKeyboard(
  page: Page,
  selector: string,
  tag: 'button' | 'a' = 'button',
): Promise<void> {
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.evaluate(
    ([target, inner]) =>
      (document.querySelector(target as string) as HTMLElement).shadowRoot
        ?.querySelector<HTMLElement>(inner as string)
        ?.focus(),
    [selector, tag] as const,
  );
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
}

export interface RecordedClick {
  type: string;
  /** Tag name of the event target as seen at the document. */
  target: string;
  defaultPrevented: boolean;
}

declare global {
  interface Window {
    __buttonClicks?: RecordedClick[];
    __buttonSubmits?: number;
  }
}

/** Record `click` events at the document (type, target tag, `defaultPrevented` at that moment). */
export async function recordClicks(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__buttonClicks = [];
    document.addEventListener('click', (event) => {
      window.__buttonClicks?.push({
        type: event.type,
        target: (event.target as Element).tagName.toLowerCase(),
        defaultPrevented: event.defaultPrevented,
      });
    });
  });
}

export const recordedClicks = (page: Page): Promise<RecordedClick[]> =>
  page.evaluate(() => window.__buttonClicks ?? []);

export const locationHash = (page: Page): Promise<string> => page.evaluate(() => location.hash);

/** The center of an element in viewport coordinates, for a raw `page.mouse.click`. */
export async function centreOfLocator(locator: Locator): Promise<{ x: number; y: number }> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element has no bounding box.');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The tag path of the focused element through shadow roots, outermost first. */
export const focusPath = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const path: string[] = [];
    let element: Element | null = document.activeElement;
    while (element) {
      path.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`);
      element = element.shadowRoot?.activeElement ?? null;
    }
    return path;
  });

/**
 * Serious and critical axe violations (wcag2a, wcag2aa, wcag21a, wcag21aa) in the page or a
 * selector. Storybook's own a11y addon runs axe in the preview, so a run that collides with it is
 * retried.
 */
export async function seriousAxeViolations(page: Page, include?: string) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
      if (include) builder = builder.include(include);
      const results = await builder.analyze();
      return results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      );
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('Axe is already running')) throw error;
      await page.waitForTimeout(500);
    }
  }
}

/**
 * Parse a computed CSS color (`rgb()`, `rgba()` or `color(srgb ...)`) into 0..255 channels.
 * Computed `color-mix()` results use the `color(srgb ...)` form.
 */
export function parseColor(value: string): [number, number, number] {
  const numbers = (text: string): number[] => text.match(/-?[\d.]+/g)?.map(Number) ?? [];
  if (value.startsWith('color(')) {
    const [r = 0, g = 0, b = 0] = numbers(value.replace(/^color\(\s*srgb/, ''));
    return [r * 255, g * 255, b * 255];
  }
  const [r = 0, g = 0, b = 0] = numbers(value);
  return [r, g, b];
}

/** WCAG relative luminance contrast ratio between two computed colors. */
export function contrastRatio(foreground: string, background: string): number {
  const luminance = (color: [number, number, number]): number => {
    const [r, g, b] = color.map((channel) => {
      const value = channel / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(parseColor(foreground));
  const b = luminance(parseColor(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
