import AxeBuilder from '@axe-core/playwright';
import type { AxeResults } from 'axe-core';
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { resolveStoryUrl, waitForStoryContent } from './storybook';

/** The six theme states of the navigation criteria. The dark variants of glass and minimal set the color scheme. */
export const THEMES = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
] as const;

/** Waits `count` animation frames. */
export const frames = (page: Page, count: number): Promise<void> =>
  page.evaluate(
    (total) =>
      new Promise<void>((resolve) => {
        const step = (left: number): void => {
          if (left === 0) resolve();
          else requestAnimationFrame(() => step(left - 1));
        };
        step(total);
      }),
    count,
  );

/** The focused element as a chain through shadow roots, for example `#docs > a`. */
export const focusChain = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const chain: string[] = [];
    let element: Element | null = document.activeElement;
    while (element) {
      chain.push(element.id ? `#${element.id}` : element.tagName.toLowerCase());
      element = element.shadowRoot?.activeElement ?? null;
    }
    return chain.join(' > ');
  });

/** Sets (or clears) the Aurora theme and color scheme on the document element. */
export const applyTheme = (
  page: Page,
  theme: string | null,
  scheme: string | null,
): Promise<void> =>
  page.evaluate(
    ([themeName, colorScheme]) => {
      const root = document.documentElement;
      if (themeName) root.setAttribute('data-aurora-theme', themeName);
      else root.removeAttribute('data-aurora-theme');
      if (colorScheme) root.setAttribute('data-aurora-color-scheme', colorScheme);
      else root.removeAttribute('data-aurora-color-scheme');
    },
    [theme, scheme] as const,
  );

/** Computed value of a probe styled with the same expression, under the current page state. */
export async function probe(
  page: Page,
  property: 'border' | 'color' | 'background',
  value: string,
): Promise<string> {
  return page.evaluate(
    ([prop, expression]) => {
      const element = document.createElement('div');
      element.style.cssText =
        prop === 'border'
          ? `border: 1px solid ${expression}`
          : prop === 'color'
            ? `color: ${expression}`
            : `background: ${expression}`;
      document.body.append(element);
      const style = getComputedStyle(element);
      const computed =
        prop === 'border'
          ? style.borderTopColor
          : prop === 'color'
            ? style.color
            : style.backgroundColor;
      element.remove();
      return computed;
    },
    [property, value] as const,
  );
}

/** A computed property of an element inside a host's shadow root, found by a selector in that root. */
export const shadowStyle = (
  page: Page,
  host: string,
  inner: string,
  property: string,
  pseudo: string | null = null,
): Promise<string> =>
  page.evaluate(
    ([hostSelector, innerSelector, prop, pseudoElement]) => {
      const found = document
        .querySelector(hostSelector as string)
        ?.shadowRoot?.querySelector(innerSelector as string);
      if (!found) throw new Error(`not found: ${hostSelector} ${innerSelector}`);
      return getComputedStyle(
        found,
        (pseudoElement as string | null) ?? undefined,
      ).getPropertyValue(prop as string);
    },
    [host, inner, property, pseudo] as const,
  );

/**
 * Runs an axe analysis. The Storybook a11y addon runs axe in the preview after a story loads, and
 * axe allows one run at a time, so a test that starts its own run too early gets "Axe is already
 * running". That is a race of the harness, not a finding: wait and run again.
 */
export async function analyze(builder: AxeBuilder): Promise<AxeResults> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await builder.analyze();
    } catch (error) {
      const busy = error instanceof Error && error.message.includes('Axe is already running');
      if (!busy || attempt >= 9) throw error;
      await new Promise<void>((resolve) => setTimeout(resolve, 300));
    }
  }
}

/** axe (WCAG A and AA): no serious or critical violation. */
export async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await analyze(
    new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']),
  );
  expect(
    results.violations.filter((violation) =>
      ['critical', 'serious'].includes(violation.impact ?? ''),
    ),
  ).toEqual([]);
}

/** axe (WCAG A and AA) inside one region of the page: any violation, whatever its impact. */
export async function expectNoViolationsIn(page: Page, selector: string): Promise<void> {
  const results = await analyze(
    new AxeBuilder({ page })
      .include(selector)
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']),
  );
  expect(results.violations).toEqual([]);
}

/** axe `color-contrast` only: any violation, whatever its impact. */
export async function expectNoContrastViolations(page: Page): Promise<void> {
  const results = await analyze(new AxeBuilder({ page }).withRules(['color-contrast']));
  expect(results.violations).toEqual([]);
}

/** Opens a story by its public title and name and waits for `readySelector`. */
export async function openStoryAt(
  page: Page,
  request: APIRequestContext,
  title: string,
  name: string,
  readySelector: string,
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, title, name));
  await waitForStoryContent(page, readySelector);
}

export interface FullAxNode {
  role: string;
  name: string;
  ignored: boolean;
  children: FullAxNode[];
}

/**
 * The full Chromium accessibility tree (CDP `Accessibility.getFullAXTree`) as nested nodes, rooted
 * at the first node with `role` (and, when given, `name`). `axNode` reads one node only, so it
 * cannot answer "is there a text node under this landmark". Chromium only.
 */
export async function axSubtree(
  page: Page,
  role: string,
  name?: string,
): Promise<FullAxNode | null> {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('Accessibility.enable');
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    const byId = new Map(nodes.map((node) => [node.nodeId, node]));
    const text = (value: { value?: unknown } | undefined): string =>
      typeof value?.value === 'string' ? value.value : '';
    const build = (id: string): FullAxNode => {
      const node = byId.get(id);
      return {
        role: text(node?.role),
        name: text(node?.name),
        ignored: node?.ignored === true,
        children: (node?.childIds ?? []).map(build),
      };
    };
    const root = nodes.find(
      (node) =>
        !node.ignored &&
        text(node.role) === role &&
        (name === undefined || text(node.name) === name),
    );
    return root ? build(root.nodeId) : null;
  } finally {
    await session.detach();
  }
}

/** Every node of a subtree, depth first, including the root. */
export function flattenAx(node: FullAxNode): FullAxNode[] {
  return [node, ...node.children.flatMap(flattenAx)];
}

/** `axSubtree` flattened to a list, so a test can filter by role without recursion. */
export async function axSubtreeFlat(
  page: Page,
  role: string,
  name?: string,
): Promise<{ nodes: FullAxNode[] } | null> {
  const root = await axSubtree(page, role, name);
  return root ? { nodes: flattenAx(root) } : null;
}
