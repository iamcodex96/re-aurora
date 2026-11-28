import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/** Own file: a fresh document, because AC-9.SK6 spends the `lines` warning key of its file. */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const skeleton of Array.from(document.querySelectorAll('au-skeleton'))) skeleton.remove();
});

describe('Given au-skeleton with a shape that has no lines', () => {
  it('AC-9.SK16 When a circle has lines="abc" and a rect has lines="0", Then no warning is logged and neither renders a line', async () => {
    expect(
      customElements.get('au-skeleton'),
      'au-skeleton must be a registered custom element',
    ).toBeDefined();
    for (const markup of [
      '<au-skeleton shape="circle" lines="abc"></au-skeleton>',
      '<au-skeleton shape="rect" lines="0"></au-skeleton>',
    ]) {
      const result = await render(markup);
      await result.waitForChanges();
      const root = result.root as HTMLElement;
      expect(root.shadowRoot?.querySelector('[part="base"]')).toBeTruthy();
      expect(root.shadowRoot?.querySelectorAll('[part~="line"]')).toHaveLength(0);
    }
    expect(warn).not.toHaveBeenCalled();
  });
});
