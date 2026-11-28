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
  for (const field of Array.from(document.querySelectorAll('au-field'))) field.remove();
});

async function renderField(markup: string) {
  expect(
    customElements.get('au-field'),
    'au-field must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-field>${markup}</au-field>`);
  await result.waitForChanges();
  await new Promise<void>((resolve) => setTimeout(resolve, 30));
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-field warnings (one per document)', () => {
  it('AC-7.FD4 When the control is a native input, Then nothing is logged', async () => {
    await renderField('<label slot="label">Name</label><input type="text" />');

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.FD4 When two fields hold an au-input, Then one warning names au-field and the Aurora control', async () => {
    await renderField('<au-input label="One"></au-input>');
    await renderField('<au-input label="Two"></au-input>');

    expect(warningsNaming('au-field', 'Aurora')).toHaveLength(1);
  });

  it('AC-7.FD4 When two fields hold two controls, Then one warning names au-field and multiple-controls', async () => {
    warn.mockClear();
    await renderField('<input type="text" /><input type="text" />');
    await renderField('<input type="text" /><input type="text" />');

    expect(warningsNaming('au-field', 'multiple-controls')).toHaveLength(1);
  });
});
