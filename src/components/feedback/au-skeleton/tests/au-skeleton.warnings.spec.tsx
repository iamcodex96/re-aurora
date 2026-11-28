import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file. The `lines` warning
 * for non-text shapes is in `au-skeleton.non-text-lines.spec.tsx` (a fresh document).
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const skeleton of Array.from(document.querySelectorAll('au-skeleton'))) skeleton.remove();
});

async function renderSkeleton(markup: string) {
  expect(
    customElements.get('au-skeleton'),
    'au-skeleton must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return result.root as HTMLElement;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const baseOf = (root: HTMLElement): HTMLElement =>
  root.shadowRoot?.querySelector('[part="base"]') as HTMLElement;

const lineCount = (root: HTMLElement): number =>
  baseOf(root).querySelectorAll('[part~="line"]').length;

describe('Given au-skeleton warnings (one per document)', () => {
  it('AC-9.SK6 When two skeletons have shape="square", Then one warning names au-skeleton and shape, both render skeleton--text and the attribute stays square', async () => {
    for (let index = 0; index < 2; index += 1) {
      const root = await renderSkeleton('<au-skeleton shape="square"></au-skeleton>');
      expect(baseOf(root)).toHaveClass('skeleton--text');
      expect(root).toHaveAttribute('shape', 'square');
    }
    expect(warningsNaming('au-skeleton', 'shape')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.SK6 When two skeletons have animation="pulse", Then one warning names animation and both render skeleton--shimmer', async () => {
    for (let index = 0; index < 2; index += 1) {
      const root = await renderSkeleton('<au-skeleton animation="pulse"></au-skeleton>');
      expect(baseOf(root)).toHaveClass('skeleton--shimmer');
    }
    expect(warningsNaming('au-skeleton', 'animation')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.SK6 When two skeletons have lines="0" and one has lines="50", Then one warning names lines, the first two render one line and the third twenty', async () => {
    const first = await renderSkeleton('<au-skeleton lines="0"></au-skeleton>');
    const second = await renderSkeleton('<au-skeleton lines="0"></au-skeleton>');
    const third = await renderSkeleton('<au-skeleton lines="50"></au-skeleton>');

    expect(lineCount(first)).toBe(1);
    expect(lineCount(second)).toBe(1);
    expect(lineCount(third)).toBe(20);
    expect(warningsNaming('au-skeleton', 'lines')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
