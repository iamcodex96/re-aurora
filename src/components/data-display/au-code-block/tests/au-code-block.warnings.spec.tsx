import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { CODE_BLOCK_HIGHLIGHT_MAX_LENGTH } from '../au-code-block.constants';
import type { CodeHighlightResult } from '../au-code-block.types';

/**
 * Warnings are cached per document, and the document is shared by the whole file, so each
 * warning-count case below is the first render of its warning in this file.
 */

type CodeBlockHost = HTMLElement & { code?: unknown; highlighter?: unknown };

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const block of Array.from(document.querySelectorAll('au-code-block'))) block.remove();
});

function expectRegistered(): void {
  expect(
    customElements.get('au-code-block'),
    'au-code-block must be a registered custom element',
  ).toBeDefined();
}

async function renderBlock(markup: string) {
  expectRegistered();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as CodeBlockHost };
}

const warningsNaming = (...words: string[]): string[] =>
  warn.mock.calls
    .map((call: unknown[]) => String(call[0]))
    .filter((message: string) => words.every((word) => message.includes(word)));

const codeOf = (root: HTMLElement): HTMLElement =>
  root.shadowRoot?.querySelector('[part="code"]') as HTMLElement;

describe('Given au-code-block warnings (one per document)', () => {
  it('AC-6.CB21 When highlight-lines has empty items and numbers beyond the code, Then no warning is logged', async () => {
    const { root } = await renderBlock(
      '<au-code-block highlight-lines="1,,9999" code="a\nb"></au-code-block>',
    );
    expect(codeOf(root).querySelectorAll('mark')).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.CB21 When two blocks have invalid highlight-lines items, Then one warning lists them and line 2 is highlighted in both', async () => {
    for (let index = 0; index < 2; index += 1) {
      const { root } = await renderBlock(
        '<au-code-block highlight-lines="0,a,2" code="a\nb\nc"></au-code-block>',
      );
      const marks = Array.from(codeOf(root).querySelectorAll('mark'));
      expect(marks.map((mark) => mark.textContent)).toEqual(['b']);
    }
    const messages = warningsNaming('au-code-block', 'highlight-lines');
    expect(messages).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(messages[0]).toContain('0');
    expect(messages[0]).toContain('a');
  });

  it('AC-6.CB9 When a stale run rejects, Then nothing is logged', async () => {
    const rejections: Array<(reason: unknown) => void> = [];
    const second = Promise.resolve<CodeHighlightResult>([{ text: 'two', scope: 'string' }]);
    let call = 0;
    const highlighter = () =>
      call++ === 0
        ? new Promise<CodeHighlightResult>((_resolve, reject) => rejections.push(reject))
        : second;
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.highlighter = highlighter;
    root.code = 'one';
    await waitForChanges();
    root.code = 'two';
    await waitForChanges();
    expect(codeOf(root).querySelector('[part="token token-string"]')?.textContent).toBe('two');
    rejections[0]?.(new Error('stale'));
    await waitForChanges();
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.CB20 When two blocks have a non-string code, Then one warning names code and both render the light DOM', async () => {
    const first = await renderBlock(
      '<au-code-block><pre><code>from-dom</code></pre></au-code-block>',
    );
    first.root.code = 42;
    await first.waitForChanges();
    const second = await renderBlock(
      '<au-code-block><pre><code>from-dom</code></pre></au-code-block>',
    );
    second.root.code = 42;
    await second.waitForChanges();

    expect(warningsNaming('au-code-block', 'code')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(codeOf(first.root).textContent).toBe('from-dom');
    expect(codeOf(second.root).textContent).toBe('from-dom');
  });

  it('AC-6.CB20 When two blocks have a highlighter that is not a function, Then one warning names highlighter', async () => {
    const first = await renderBlock('<au-code-block code="a"></au-code-block>');
    first.root.highlighter = 'prism';
    await first.waitForChanges();
    const second = await renderBlock('<au-code-block code="a"></au-code-block>');
    second.root.highlighter = 'prism';
    await second.waitForChanges();

    expect(warningsNaming('au-code-block', 'highlighter')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(codeOf(first.root).textContent).toBe('a');
  });

  it('AC-6.CB22 When highlighters fail in each way across two blocks, Then one warning names highlighter', async () => {
    const failures: Array<() => unknown> = [
      () => {
        throw new Error('sync');
      },
      () => Promise.reject(new Error('async')),
      () => 'x',
      () => [{ text: 'not the code' }],
    ];
    let call = 0;
    for (let block = 0; block < 2; block += 1) {
      // Each render replaces the previous block in the shared body, so a block is finished before the next.
      const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
      root.highlighter = () => failures[call++ % failures.length]?.() as CodeHighlightResult;
      for (const source of ['one', 'two']) {
        root.code = source;
        await waitForChanges();
        await Promise.resolve();
        await waitForChanges();
      }
    }
    expect(call).toBe(4);
    expect(warningsNaming('au-code-block', 'highlighter')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-6.CB22 When a highlighter returns null, Then it adds no warning', async () => {
    warn.mockClear();
    const { root, waitForChanges } = await renderBlock('<au-code-block code="a"></au-code-block>');
    const highlighter = vi.fn(() => null);
    root.highlighter = highlighter;
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-6.CB22 When code is longer than the limit in two blocks, Then one warning names the limit', async () => {
    const long = 'a'.repeat(CODE_BLOCK_HIGHLIGHT_MAX_LENGTH + 1);
    for (let index = 0; index < 2; index += 1) {
      const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
      root.highlighter = () => [{ text: long }];
      root.code = long;
      await waitForChanges();
    }
    expect(warningsNaming('au-code-block', 'limit')).toHaveLength(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
