import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file. The missing-label
 * warning is in `au-progress.missing-label.spec.tsx` (a fresh document). Every bar has a label so
 * that the missing-label warning never fires here.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const progress of Array.from(document.querySelectorAll('au-progress'))) progress.remove();
});

async function renderProgress(attributes: string) {
  expect(
    customElements.get('au-progress'),
    'au-progress must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-progress label="Upload" ${attributes}></au-progress>`);
  await result.waitForChanges();
  return result.root as HTMLElement;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const baseOf = (root: HTMLElement): HTMLElement =>
  root.shadowRoot?.querySelector('[part="base"]') as HTMLElement;

const barOf = (root: HTMLElement): HTMLProgressElement =>
  root.shadowRoot?.querySelector('progress') as HTMLProgressElement;

describe('Given au-progress warnings (one per document)', () => {
  it('AC-9.PG7 When two bars have size="large", Then one warning names au-progress and size, and both render progress--medium', async () => {
    for (let index = 0; index < 2; index += 1) {
      const root = await renderProgress('size="large" value="10"');
      expect(baseOf(root)).toHaveClass('progress--medium');
    }
    expect(warningsNaming('au-progress', 'size')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.PG7 When two bars have max="0", Then one warning names max and both progress elements have max="100"', async () => {
    for (let index = 0; index < 2; index += 1) {
      const root = await renderProgress('max="0" value="10"');
      expect(barOf(root)).toHaveAttribute('max', '100');
    }
    expect(warningsNaming('au-progress', 'max')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.PG7 When a bar has no max (the default) or max is removed, Then there is no max warning', async () => {
    const root = await renderProgress('value="10" max="50"');
    root.removeAttribute('max');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(barOf(root)).toHaveAttribute('max', '100');
    await renderProgress('value="10"');
    expect(warningsNaming('au-progress', 'max')).toHaveLength(0);
  });
});
