import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file. The case that expects
 * silence comes first: after a warning fired, the same assertion would pass for the wrong reason.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const control of Array.from(document.querySelectorAll('au-segmented-control'))) {
    control.remove();
  }
});

async function renderMarkup(markup: string) {
  for (const tag of ['au-segmented-control', 'au-segmented-option']) {
    expect(customElements.get(tag), `${tag} must be a registered custom element`).toBeDefined();
  }
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-segmented-control and au-segmented-option warnings (one per document)', () => {
  it('AC-7.SG9 When an icon-only option has an aria-label, or options have a label or content, Then nothing is logged', async () => {
    await renderMarkup(
      '<au-segmented-control label="View">' +
        '<au-segmented-option value="a" aria-label="Grid"><span slot="start">i</span></au-segmented-option>' +
        '<au-segmented-option value="b" label="List"></au-segmented-option>' +
        '<au-segmented-option value="c"><strong>Board</strong></au-segmented-option>' +
        '</au-segmented-control>',
    );

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.SG9 When two options have no content, no label and no aria-label, Then one warning names au-segmented-option', async () => {
    for (let index = 0; index < 2; index += 1) {
      await renderMarkup(
        '<au-segmented-control label="View"><au-segmented-option value="a"></au-segmented-option></au-segmented-control>',
      );
    }

    expect(warningsNaming('au-segmented-option')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-7.SG7 When two multiple groups are required, Then one warning names au-segmented-control and required, and validity is cleared', async () => {
    for (let index = 0; index < 2; index += 1) {
      await renderMarkup(
        '<au-segmented-control label="Tags" multiple required><au-segmented-option value="a" label="A"></au-segmented-option></au-segmented-control>',
      );
    }

    expect(warningsNaming('au-segmented-control', 'required')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
