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
  for (const divider of Array.from(document.querySelectorAll('au-divider'))) divider.remove();
});

async function renderDivider(markup: string) {
  expect(
    customElements.get('au-divider'),
    'au-divider must be a registered custom element',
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

describe('Given au-divider warnings (one per document)', () => {
  it('AC-6.DV7 When a valid orientation, inset and align are used, Then nothing is logged', async () => {
    await renderDivider(
      '<au-divider orientation="vertical" inset="start" align="end"></au-divider>',
    );
    await renderDivider(
      '<au-divider orientation="horizontal" inset="both" align="center"></au-divider>',
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.DV7 When two dividers have orientation="diagonal", Then one warning names au-divider and orientation and both render horizontal', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderDivider('<au-divider orientation="diagonal"></au-divider>');
      expect(baseOf(root)).not.toHaveAttribute('aria-orientation');
    }
    expect(warningsNaming('au-divider', 'orientation')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.DV7 When two dividers have inset="middle", Then one warning names inset', async () => {
    for (let index = 0; index < 2; index += 1) {
      await renderDivider('<au-divider inset="middle"></au-divider>');
    }
    expect(warningsNaming('au-divider', 'inset')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.DV7 When two dividers have align="left", Then one warning names align', async () => {
    for (let index = 0; index < 2; index += 1) {
      await renderDivider('<au-divider align="left">Or</au-divider>');
    }
    expect(warningsNaming('au-divider', 'align')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
