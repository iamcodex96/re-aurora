import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'platform');
  for (const kbd of Array.from(document.querySelectorAll('au-kbd'))) kbd.remove();
});

async function renderKbd(markup: string) {
  expect(customElements.get('au-kbd'), 'au-kbd must be a registered custom element').toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const keyTexts = (root: HTMLElement): string[] =>
  Array.from(
    root.shadowRoot?.querySelectorAll('kbd[part="key"]') ?? [],
    (key) => (key.querySelector('[part="glyph"]') ?? key).textContent ?? '',
  );

describe('Given au-kbd warnings (one per document)', () => {
  it('AC-9.KB9 When an unknown token is written, Then nothing is logged', async () => {
    const { root } = await renderKbd('<au-kbd keys="Hyper+K" platform="other"></au-kbd>');
    expect(keyTexts(root)).toEqual(['Hyper', 'K']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-9.KB9 When two elements have keys="Ctrl+", Then one warning names au-kbd and keys and both render one Ctrl key with no separator', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderKbd('<au-kbd keys="Ctrl+" platform="other"></au-kbd>');
      expect(keyTexts(root)).toEqual(['Ctrl']);
      expect(root.shadowRoot?.querySelector('[part="separator"]')).toBeNull();
    }
    expect(warningsNaming('au-kbd', 'keys')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.KB9 When two elements have platform="mac", Then one warning names platform and both behave as auto', async () => {
    Object.defineProperty(navigator, 'platform', { value: 'MacIntel', configurable: true });
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderKbd('<au-kbd keys="Mod+K" platform="mac"></au-kbd>');
      expect(keyTexts(root)).toEqual(['⌘', 'K']);
    }
    expect(warningsNaming('au-kbd', 'platform')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
