import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file. The case that expects
 * silence for a static chip with no label comes first: after the missing-label warning fires, the
 * same assertion would pass for the wrong reason.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const chip of Array.from(document.querySelectorAll('au-chip'))) chip.remove();
});

async function renderChip(markup: string) {
  expect(
    customElements.get('au-chip'),
    'au-chip must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const baseOf = (root: HTMLElement): HTMLElement =>
  root.shadowRoot?.querySelector('[part="base"]') as HTMLElement;

describe('Given au-chip warnings (one per document)', () => {
  it('AC-6.CH12 When a static chip has no label, or a chip has valid values, Then nothing is logged', async () => {
    await renderChip('<au-chip></au-chip>');
    await renderChip('<au-chip>   </au-chip>');
    await renderChip(
      '<au-chip size="small" variant="outline" removable><span slot="start">i</span>Label</au-chip>',
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.CH12 When two removable chips have no label content, Then one warning names au-chip and label and each remove button still resolves to #remove-text', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderChip('<au-chip removable></au-chip>');
      const remove = root.shadowRoot?.querySelector('[part="remove-button"]') as HTMLElement;
      expect(remove).toHaveAttribute('aria-labelledby', 'remove-text label');
      expect(root.shadowRoot?.querySelector('#remove-text')?.textContent).toBe('Remove');
    }
    expect(warningsNaming('au-chip', 'label')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.CH12 When two chips have size="large", Then one warning names size and both render medium', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderChip('<au-chip size="large">Label</au-chip>');
      expect(root).toHaveAttribute('size', 'large');
      expect(baseOf(root)).toHaveClass('chip--size-medium');
    }
    expect(warningsNaming('au-chip', 'size')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.CH12 When two chips have variant="solid", Then one warning names variant and both render soft', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderChip('<au-chip variant="solid">Label</au-chip>');
      expect(root).toHaveAttribute('variant', 'solid');
      expect(baseOf(root)).toHaveClass('chip--variant-soft');
    }
    expect(warningsNaming('au-chip', 'variant')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
