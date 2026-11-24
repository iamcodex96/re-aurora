import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file. The case that expects
 * silence for an item without `heading-level` comes first: after the invalid-level warning fires,
 * the same assertion would pass for the wrong reason.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const accordion of Array.from(document.querySelectorAll('au-accordion'))) accordion.remove();
  for (const element of Array.from(document.querySelectorAll('au-accordion-item')))
    element.remove();
});

async function renderMarkup(markup: string) {
  expect(
    customElements.get('au-accordion-item'),
    'au-accordion-item must be a registered custom element',
  ).toBeDefined();
  // The markup sits in a wrapper: `render` waits for its root to hydrate, which never happens for a
  // tag that is not (yet) a registered component.
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  const root = (result.root as HTMLElement).querySelector('au-accordion') as HTMLElement;
  return { ...result, root };
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const item = (id: string, attributes = ''): string =>
  `<au-accordion-item id="${id}" ${attributes}><span slot="heading">Header</span><p>Panel</p></au-accordion-item>`;

const headingTag = (host: HTMLElement): string | undefined =>
  host.shadowRoot?.querySelector('[part="heading"]')?.tagName.toLowerCase();

describe('Given au-accordion warnings (one per document)', () => {
  it('AC-6.AD12 When an item has no heading-level and an accordion has a valid mode, Then nothing is logged', async () => {
    await renderMarkup(`<au-accordion mode="single">${item('plain')}</au-accordion>`);
    await renderMarkup(`<au-accordion>${item('plain2', 'heading-level="2"')}</au-accordion>`);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.AD12 When two accordions have mode="exclusive", Then one warning names au-accordion and mode and both behave as multiple', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root, waitForChanges } = await renderMarkup(
        `<au-accordion mode="exclusive">${item(`a${index}`)}${item(`b${index}`)}</au-accordion>`,
      );
      const first = document.getElementById(`a${index}`) as HTMLElement & { open: boolean };
      const second = document.getElementById(`b${index}`) as HTMLElement & { open: boolean };
      first.open = true;
      await waitForChanges();
      second.open = true;
      await waitForChanges();
      expect(first.open).toBe(true);
      expect(second.open).toBe(true);
      expect(root).toHaveAttribute('mode', 'exclusive');
    }
    expect(warningsNaming('au-accordion', 'mode')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.AD12 When items have heading-level 9, 9 and h2, Then one warning names au-accordion-item and heading-level and all render h3', async () => {
    await renderMarkup(
      `<div>${item('x1', 'heading-level="9"')}${item('x2', 'heading-level="9"')}${item('x3', 'heading-level="h2"')}</div>`,
    );
    for (const id of ['x1', 'x2', 'x3']) {
      expect(headingTag(document.getElementById(id) as HTMLElement), id).toBe('h3');
    }
    expect(warningsNaming('au-accordion-item', 'heading-level')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
