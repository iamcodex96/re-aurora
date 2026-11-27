import { afterEach, beforeEach, describe, expect, h, it, render, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so the case that
 * expects silence comes first: after a warning fired, the same assertion would pass for the wrong
 * reason.
 */

let warn: ReturnType<typeof vi.spyOn>;
let stub: PopoverStub;

beforeEach(() => {
  stub = installPopoverStub();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
  for (const combobox of Array.from(document.querySelectorAll('au-combobox'))) combobox.remove();
});

async function renderCombobox(props: Record<string, unknown>) {
  expect(
    customElements.get('au-combobox'),
    'au-combobox must be a registered custom element',
  ).toBeDefined();
  const result = await render(h('au-combobox', { label: 'Country', ...props }));
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-combobox warnings (one per document)', () => {
  it('AC-7.CX11 When every option is valid, Then nothing is logged', async () => {
    await renderCombobox({ options: [{ value: 'a', label: 'A' }] });

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.CX11 When options holds an invalid entry, Then one warning names au-combobox and the options', async () => {
    await renderCombobox({ options: [{ value: 'a', label: 'A' }, null, { value: 1, label: 'X' }] });
    await renderCombobox({ options: [{ value: 'b', label: '  ' }] });

    expect(warningsNaming('au-combobox', 'option')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
