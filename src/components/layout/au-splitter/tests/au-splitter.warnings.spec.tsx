import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so the case that
 * expects silence comes first: after a warning fired, the same assertion would pass for the wrong
 * reason.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const splitter of Array.from(document.querySelectorAll('au-splitter'))) splitter.remove();
});

async function renderSplitter(attributes = '') {
  expect(
    customElements.get('au-splitter'),
    'au-splitter must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-splitter ${attributes}></au-splitter>`);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-splitter warnings (one per document)', () => {
  it('AC-7.SP3 When the bounds are valid, Then nothing is logged', async () => {
    await renderSplitter('min="10" max="90" value="40"');

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.SP3 When two splitters have min above max, Then one warning names au-splitter and the swap', async () => {
    await renderSplitter('min="60" max="20"');
    await renderSplitter('min="70" max="10"');

    expect(warningsNaming('au-splitter', 'swapped')).toHaveLength(1);
  });

  it('AC-7.SP3 When the orientation is unsupported, Then one warning names au-splitter and the orientation', async () => {
    warn.mockClear();
    const { root } = await renderSplitter('orientation="diagonal"');
    await renderSplitter('orientation="diagonal"');

    expect(warningsNaming('au-splitter', 'orientation')).toHaveLength(1);
    expect(
      root?.shadowRoot?.querySelector('[part~="separator"]')?.getAttribute('aria-orientation'),
    ).toBe('vertical');
  });
});
