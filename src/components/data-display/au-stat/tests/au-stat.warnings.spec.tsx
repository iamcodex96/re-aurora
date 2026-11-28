import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file. Every stat that is not
 * the subject of a warning has a label.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const stat of Array.from(document.querySelectorAll('au-stat'))) stat.remove();
});

async function renderStat(markup: string) {
  expect(
    customElements.get('au-stat'),
    'au-stat must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const shadow = (root: HTMLElement): ShadowRoot => root.shadowRoot as ShadowRoot;
const baseOf = (root: HTMLElement): HTMLElement =>
  shadow(root).querySelector('[part="base"]') as HTMLElement;

describe('Given au-stat warnings (one per document)', () => {
  it('AC-9.ST11 When a stat has value="" and a label, Then nothing is logged', async () => {
    await renderStat('<au-stat label="Frame time" value=""></au-stat>');
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-9.ST11 When two stats have no label, Then one warning names au-stat and label and both render an empty dt', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderStat('<au-stat value="1"></au-stat>');
      expect(shadow(root).querySelector('dt[part="label"]')?.textContent).toBe('');
    }
    expect(warningsNaming('au-stat', 'label')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.ST11 When two stats have size="huge", Then one warning names size and both render medium', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderStat('<au-stat label="A" value="1" size="huge"></au-stat>');
      expect(baseOf(root)).toHaveClass('stat--medium');
    }
    expect(warningsNaming('au-stat', 'size')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.ST11 When two stats have trend="sideways", Then one warning names trend and neither renders an icon', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderStat(
        '<au-stat label="A" value="1" delta="+1" trend="sideways"></au-stat>',
      );
      expect(shadow(root).querySelector('[part="trend-icon"]')).toBeNull();
    }
    expect(warningsNaming('au-stat', 'trend')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.ST11 When two stats have intent="warning", Then one warning names intent and both render neutral', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderStat('<au-stat label="A" value="1" intent="warning"></au-stat>');
      expect(baseOf(root)).toHaveClass('stat--intent-neutral');
    }
    expect(warningsNaming('au-stat', 'intent')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-9.ST11 When two stats have live="assertive", Then one warning names live and a value change is not announced', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root, waitForChanges } = await renderStat(
        '<au-stat label="A" value="1" live="assertive"></au-stat>',
      );
      (root as HTMLElement & { value: string }).value = '2';
      await waitForChanges();
      expect(document.querySelector('[data-aurora-live-announcer]')).toBeNull();
    }
    expect(warningsNaming('au-stat', 'live')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
