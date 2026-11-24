import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file.
 */

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const avatar of Array.from(document.querySelectorAll('au-avatar'))) avatar.remove();
});

async function renderAvatar(markup: string) {
  expect(
    customElements.get('au-avatar'),
    'au-avatar must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return result;
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const baseOf = (root: HTMLElement): HTMLElement =>
  root.shadowRoot?.querySelector('[part="base"]') as HTMLElement;

describe('Given au-avatar warnings (one per document)', () => {
  it('AC-6.AV8 When a decorative avatar has no label, or a named one has valid values, Then nothing is logged', async () => {
    await renderAvatar('<au-avatar decorative></au-avatar>');
    await renderAvatar(
      '<au-avatar label="Ada" size="large" shape="square" loading="soon"></au-avatar>',
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.AV8 When two avatars have no label and are not decorative, Then one warning names au-avatar and label and neither has a role', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderAvatar('<au-avatar></au-avatar>');
      expect(baseOf(root)).not.toHaveAttribute('role');
      expect(baseOf(root)).toHaveAttribute('aria-hidden', 'true');
    }
    expect(warningsNaming('au-avatar', 'label')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.AV8 When two avatars have size="huge", Then one warning names size and both reflect huge but render the medium preset class', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderAvatar('<au-avatar label="Ada" size="huge"></au-avatar>');
      expect(root).toHaveAttribute('size', 'huge');
      expect(baseOf(root)).toHaveClass('avatar--size-medium');
    }
    expect(warningsNaming('au-avatar', 'size')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.AV8 When two avatars have shape="hexagon", Then one warning names shape and they render the circle', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderAvatar('<au-avatar label="Ada" shape="hexagon"></au-avatar>');
      expect(baseOf(root)).toHaveClass('avatar--shape-circle');
    }
    expect(warningsNaming('au-avatar', 'shape')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
