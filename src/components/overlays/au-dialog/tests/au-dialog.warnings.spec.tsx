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
});

async function renderDialog(attributes: string) {
  expect(
    customElements.get('au-dialog'),
    'au-dialog must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-dialog label="A" ${attributes}></au-dialog>`);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-dialog placement warnings (one per document)', () => {
  it('AC-7.DR1 When every placement is valid, Then nothing is logged', async () => {
    for (const placement of ['center', 'start', 'end', 'top', 'bottom']) {
      await renderDialog(`placement="${placement}"`);
    }

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.DR1 When two dialogs have placement="left", Then one warning names au-dialog and placement', async () => {
    await renderDialog('placement="left"');
    await renderDialog('placement="left"');

    expect(warningsNaming('au-dialog', 'placement')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
