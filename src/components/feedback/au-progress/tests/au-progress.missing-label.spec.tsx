import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * The missing-label warning is cached per document, so this file holds only the cases that read it
 * and runs on a fresh document (one file, one document).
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
  const result = await render(`<au-progress ${attributes}></au-progress>`);
  await result.waitForChanges();
  return result.root as HTMLElement;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-progress without a label', () => {
  it('AC-9.PG8 When two bars have no label and one has label="   ", Then one warning names au-progress and label, none of the three has an aria-label or a label element, and a fourth bar with a label logs nothing more', async () => {
    const roots = [
      await renderProgress('value="10"'),
      await renderProgress('value="20"'),
      await renderProgress('label="   " value="30"'),
    ];

    for (const root of roots) {
      const bar = root.shadowRoot?.querySelector('progress');
      expect(bar).toBeTruthy();
      expect(bar?.hasAttribute('aria-label')).toBe(false);
      expect(root.shadowRoot?.querySelector('label')).toBeNull();
    }
    expect(warningsNaming('au-progress', 'label')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);

    // A fourth bar with a label, in the same file: no further warning.
    await renderProgress('label="Upload" value="40"');
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
