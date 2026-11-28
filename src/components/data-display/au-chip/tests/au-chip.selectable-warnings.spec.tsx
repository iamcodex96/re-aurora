import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Own file: the per-document `au-chip:missing-label` key is spent by the removable case in
 * `au-chip.warnings.spec.tsx`, so this fixture needs a fresh document (spec AC-6.CH25). The case
 * that expects silence comes after the warning, and so asserts only that no further warning is
 * logged.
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

describe('Given au-chip selectable warnings (one per document)', () => {
  it('AC-6.CH25 When two selectable chips have no label content, Then exactly one warning names au-chip and label', async () => {
    for (let index = 0; index < 2; index += 1) {
      await renderChip('<au-chip selectable></au-chip>');
    }
    expect(warningsNaming('au-chip', 'label')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.CH25 When a selectable chip has the label Rust, Then no further warning is logged', async () => {
    await renderChip('<au-chip selectable>Rust</au-chip>');
    expect(warningsNaming('au-chip', 'label')).toHaveLength(0);
    expect(warn).not.toHaveBeenCalled();
  });
});
