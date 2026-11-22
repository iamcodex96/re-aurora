import {
  type APIRequestContext,
  type ElementHandle,
  type Locator,
  type Page,
} from '@playwright/test';
import { resolveStoryUrl, waitForStoryContent } from './storybook';

export interface RecordedEvent {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: unknown;
  /** Tag and id of the event target as seen at the document, for example `au-popover#filters`. */
  target: string;
}

export interface ActiveInfo {
  /** The focus path through shadow roots, outermost first, for example `au-button#trigger > button`. */
  chain: string[];
  deepTag: string | undefined;
  part: string | null | undefined;
  hostTag: string | null;
  hostId: string | null;
}

export interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

declare global {
  interface Window {
    __overlayEvents?: RecordedEvent[];
    __clicks?: Record<string, number>;
  }
}

export async function openStory(
  page: Page,
  request: APIRequestContext,
  title: string,
  name: string,
  readySelector: string,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, title, name));
  await waitForStoryContent(page, readySelector);
}

/** Record the given public events at the document, with the properties the contract documents. */
export async function recordEvents(page: Page, types: string[]): Promise<void> {
  await page.evaluate((wanted) => {
    window.__overlayEvents = [];
    for (const type of wanted) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        window.__overlayEvents?.push({
          type: event.type,
          bubbles: event.bubbles,
          composed: event.composed,
          cancelable: event.cancelable,
          detail: (event as CustomEvent).detail,
          target: `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}`,
        });
      });
    }
  }, types);
}

export const recorded = (page: Page, type?: string): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__overlayEvents ?? []).filter((event) => !wanted || event.type === wanted),
    type,
  );

/** Read focus through shadow roots (`document.activeElement`, then `.shadowRoot.activeElement`). */
export const activeInfo = (page: Page): Promise<ActiveInfo> =>
  page.evaluate(() => {
    const chain: string[] = [];
    let element: Element | null = document.activeElement;
    let last: Element | null = element;
    while (element) {
      chain.push(`${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}`);
      last = element;
      element = element.shadowRoot?.activeElement ?? null;
    }
    const root = last?.getRootNode();
    const host = root instanceof ShadowRoot ? root.host : null;
    return {
      chain,
      deepTag: last?.tagName.toLowerCase(),
      part: last?.getAttribute('part'),
      hostTag: host?.tagName.toLowerCase() ?? null,
      hostId: host?.id ?? null,
    };
  });

/** Count `click` events that reach an element, for "did not receive a click" checks. */
export async function countClicks(page: Page, selector: string): Promise<void> {
  await page.evaluate((target) => {
    window.__clicks = { ...(window.__clicks ?? {}), [target]: 0 };
    document.querySelector(target)?.addEventListener('click', () => {
      const clicks = window.__clicks as Record<string, number>;
      clicks[target] = (clicks[target] ?? 0) + 1;
    });
  }, selector);
}

export const clicksOn = (page: Page, selector: string): Promise<number> =>
  page.evaluate((target) => window.__clicks?.[target] ?? 0, selector);

/** One macrotask plus two frames, so that queued native events (such as `toggle`) have arrived. */
export const settle = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())), 0),
      ),
  );

/** The bounding box of an element, or of the inner `<button>` of an `au-button` with `inner`. */
export async function boxOf(locator: Locator, inner = false): Promise<Box> {
  return locator.evaluate((element, useInner) => {
    const target = useInner ? (element.shadowRoot?.querySelector('button') ?? element) : element;
    const rect = target.getBoundingClientRect();
    return {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
      width: rect.width,
      height: rect.height,
    };
  }, inner);
}

/** The inner native `<button>` of an `au-button`, as a handle for the AX helper. */
export async function innerButton(page: Page, selector: string) {
  const handle = await page.evaluateHandle(
    (target) => (document.querySelector(target) as HTMLElement).shadowRoot?.querySelector('button'),
    selector,
  );
  return handle.asElement()!;
}

/** Collect `console.warn` messages for the rest of the test. */
export function collectWarnings(page: Page): string[] {
  const warnings: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning') warnings.push(message.text());
  });
  return warnings;
}

/** Init scripts that force a code path in Chromium (spec C.6, "Forcing paths in Chromium"). */
export const FORCE = {
  noPopoverApi: () => {
    // @ts-expect-error The property is deleted on purpose to reproduce a browser without the API.
    delete HTMLElement.prototype.showPopover;
  },
  noAnchorPositioning: () => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = ((...args: [string] | [string, string]) => {
      const condition = args.join(' ');
      if (condition.includes('anchor') || condition.includes('position-area')) return false;
      return supports(...(args as [string]));
    }) as typeof CSS.supports;
  },
  noHint: () => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'popover');
    if (!descriptor?.set || !descriptor.get) return;
    const { get, set } = descriptor;
    Object.defineProperty(HTMLElement.prototype, 'popover', {
      configurable: true,
      enumerable: true,
      get,
      set(this: HTMLElement, value: unknown) {
        set.call(this, value === 'hint' ? 'manual' : value);
      },
    });
  },
};

/** Resolve a CSS color (including `var()` and system colors) to its computed `rgb()` form. */
export const probeColor = (
  page: Page,
  property: 'color' | 'border',
  value: string,
): Promise<string> =>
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

/** The alpha of a computed `rgb()` or `rgba()` color. */
export const alphaOf = (color: string): number => {
  const alpha = /^rgba\(.*,\s*([\d.]+)\)$/.exec(color)?.[1];
  return alpha === undefined ? 1 : Number(alpha);
};

export const THEMES = ['default', 'dark', 'glass', 'minimal'] as const;

/** Computed style of the element matching `selector` (the light-DOM host of an overlay). */
export const styleOf = (page: Page, selector: string, property: string): Promise<string> =>
  page.evaluate(
    ([target, prop]) =>
      getComputedStyle(document.querySelector(target as string)!).getPropertyValue(prop as string),
    [selector, property] as const,
  );

/** True when every duration in a computed `transition-duration` list is `0s`. */
export const allZero = (value: string): boolean =>
  value.split(',').every((duration) => duration.trim() === '0s');

/**
 * Helpers for "this works while a modal is open" assertions (toast spec R16, docs/TESTING.md).
 * Playwright's role engine and `locator.click()` ignore modal inertness, so those assertions use
 * the CDP AX node (`axNode`), a deep hit test and a raw mouse click at the element's centre.
 */

/** The centre of an element's border box in viewport coordinates. Works for elements inside shadow roots. */
export const centreOf = (handle: ElementHandle<Element>): Promise<{ x: number; y: number }> =>
  handle.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });

/**
 * True when the deepest element at the element's centre (`elementFromPoint`, then through each
 * shadow root) is the element itself. It is false for an element that is inert under a modal.
 */
export const hitTestsAsItself = (handle: ElementHandle<Element>): Promise<boolean> =>
  handle.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    let hit: Element | null = document.elementFromPoint(x, y);
    while (hit?.shadowRoot) {
      const deeper: Element | null = hit.shadowRoot.elementFromPoint(x, y);
      if (!deeper || deeper === hit) break;
      hit = deeper;
    }
    return hit === element;
  });

/** A raw mouse click at the element's centre. It never retries and never waits for actionability. */
export async function clickAtCentre(page: Page, handle: ElementHandle<Element>): Promise<void> {
  const { x, y } = await centreOf(handle);
  await page.mouse.click(x, y);
}
