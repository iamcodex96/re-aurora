import { afterEach, beforeEach, describe, expect, h, it, render, vi } from '@stencil/vitest';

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
  for (const slider of Array.from(document.querySelectorAll('au-slider'))) slider.remove();
});

async function renderSlider(props: Record<string, unknown>) {
  expect(
    customElements.get('au-slider'),
    'au-slider must be a registered custom element',
  ).toBeDefined();
  const result = await render(h('au-slider', props));
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

describe('Given au-slider warnings (one per document)', () => {
  it('AC-7.SL4 When the formatter works, Then nothing is logged', async () => {
    await renderSlider({ formatter: (value: number) => `${value} %`, value: 5 });

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.SL4 When two sliders have a formatter that throws, Then one warning names au-slider and the formatter', async () => {
    const throwing = () => {
      throw new Error('boom');
    };
    await renderSlider({ formatter: throwing, showValue: true });
    await renderSlider({ formatter: throwing, showValue: true });

    expect(warningsNaming('au-slider', 'formatter')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
