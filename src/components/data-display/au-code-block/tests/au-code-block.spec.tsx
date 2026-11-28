import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { recordAnnouncements } from '../../../../../tests/helpers/live-announcer';
import { disposeAnnouncer } from '../../../../shared/live-announcer';
import { ANNOUNCE_GAP, ANNOUNCE_SETTLE } from '../../../../shared/live-announcer/announce-timing';
import {
  CODE_BLOCK_FEEDBACK_DURATION,
  CODE_BLOCK_HIGHLIGHT_MAX_LENGTH,
} from '../au-code-block.constants';
import type { CodeHighlightRequest, CodeHighlightResult } from '../au-code-block.types';

/** The properties of the element that the specs read and write. */
type CodeBlockHost = HTMLElement & {
  code?: unknown;
  language?: string;
  label?: string;
  highlighter?: unknown;
  lineNumbers: boolean;
  highlightLines?: string | undefined;
  wrap: boolean;
  noCopy: boolean;
  noDedent: boolean;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
  codeLabel: string;
};

/** Fails fast and clearly when the component is not registered, instead of waiting for a hydration that never comes. */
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

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-code-block must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const part = (root: HTMLElement, name: string): HTMLElement | null =>
  shadow(root).querySelector<HTMLElement>(`[part="${name}"]`);

const required = (root: HTMLElement, name: string): HTMLElement => {
  const element = part(root, name);
  expect(element, `[part="${name}"] must exist`).not.toBeNull();
  return element as HTMLElement;
};

const codeOf = (root: HTMLElement): HTMLElement => required(root, 'code');

const cleanups: Array<() => void> = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  disposeAnnouncer(document);
  Reflect.deleteProperty(document, 'execCommand');
  Reflect.deleteProperty(navigator, 'clipboard');
  for (const block of Array.from(document.querySelectorAll('au-code-block'))) block.remove();
});

describe('Given au-code-block source, header and plain rendering', () => {
  it('AC-6.CB1 When code is set, Then the shadow root has one native copy button and a plain single-line code', async () => {
    const { root } = await renderBlock('<au-code-block code="npm i aurora"></au-code-block>');
    const sh = shadow(root);

    expect(sh.querySelector('slot')).toBeNull();
    const buttons = sh.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    const button = required(root, 'copy-button');
    expect(button).toBe(buttons[0]);
    expect(button.tagName.toLowerCase()).toBe('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button.textContent).toBe('Copy');
    expect(button).not.toHaveAttribute('aria-label');
    expect(button).not.toHaveAttribute('aria-describedby');
    const icon = button.querySelector('au-icon');
    expect(icon).toHaveAttribute('icon', 'copy');
    expect((icon as HTMLElement & { decorative?: boolean }).decorative).toBe(true);
    expect(part(root, 'label')).toBeNull();

    const pre = required(root, 'pre');
    expect(pre.tagName.toLowerCase()).toBe('pre');
    expect(pre).toHaveAttribute('dir', 'ltr');
    expect(pre.contains(codeOf(root))).toBe(true);
    expect(codeOf(root).tagName.toLowerCase()).toBe('code');
    expect(codeOf(root).textContent).toBe('npm i aurora');
    expect(codeOf(root).querySelectorAll('[part~="line"]')).toHaveLength(1);

    const scroller = required(root, 'scroller');
    expect(scroller).not.toHaveAttribute('role');
    expect(scroller).not.toHaveAttribute('tabindex');
    expect(scroller).not.toHaveAttribute('aria-label');
    for (const attribute of ['empty', 'highlighted', 'scrollable', 'copy-state']) {
      expect(root, `the host must not have ${attribute}`).not.toHaveAttribute(attribute);
    }
  });

  it('AC-6.CB2 When the source is a light-DOM pre > code, Then it is normalized, not slotted, and its class gives the language', async () => {
    const { root } = await renderBlock(
      '<au-code-block><pre><code class="hljs language-ts">\n    const a = 1;\n      b();\n  </code></pre></au-code-block>',
    );
    expect(codeOf(root).textContent).toBe('const a = 1;\n  b();');
    expect(codeOf(root)).toHaveAttribute('data-language', 'ts');
    expect(required(root, 'label').textContent).toBe('ts');
    expect(shadow(root).querySelector('slot')).toBeNull();
  });

  it('AC-6.CB2 When the source is only host text, Then it is dedented', async () => {
    const { root } = await renderBlock('<au-code-block>\n    x\n      y\n  </au-code-block>');
    expect(codeOf(root).textContent).toBe('x\n  y');
    expect(codeOf(root)).not.toHaveAttribute('data-language');
  });

  it('AC-6.CB2 When language is set and the class names another, Then the property wins', async () => {
    const { root } = await renderBlock(
      '<au-code-block language="js"><pre><code class="language-ts">a</code></pre></au-code-block>',
    );
    expect(codeOf(root)).toHaveAttribute('data-language', 'js');
  });

  it('AC-6.CB2 When the pre carries a lang- class, Then it gives the language', async () => {
    const { root } = await renderBlock(
      '<au-code-block><pre class="lang-py"><code>a</code></pre></au-code-block>',
    );
    expect(codeOf(root)).toHaveAttribute('data-language', 'py');
  });

  it('AC-6.CB3 When code is set, emptied and unset, Then the property wins, empties the block, and falls back to the light DOM', async () => {
    const { root, waitForChanges } = await renderBlock(
      '<au-code-block><pre><code>from-dom</code></pre></au-code-block>',
    );
    expect(codeOf(root).textContent).toBe('from-dom');

    root.code = 'from-prop';
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('from-prop');

    root.code = '';
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('');
    expect(root).toHaveAttribute('empty');
    expect(part(root, 'copy-button')).toBeNull();
    expect(part(root, 'header')).toBeNull();

    root.code = undefined;
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('from-dom');
    expect(root).not.toHaveAttribute('empty');
    expect(part(root, 'copy-button')).not.toBeNull();
  });

  it('AC-6.CB3 When no-dedent is set, Then the common indentation is kept', async () => {
    const { root, waitForChanges } = await renderBlock('<au-code-block no-dedent></au-code-block>');
    root.code = '  a\n  b';
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('  a\n  b');
  });

  it('AC-6.CB4 When the light DOM changes, Then the block re-reads it, and only while connected', async () => {
    const { root, waitForChanges } = await renderBlock(
      '<au-code-block><pre><code class="language-ts">a</code></pre></au-code-block>',
    );
    const codeElement = root.querySelector('code') as HTMLElement;
    expect(codeOf(root).textContent).toBe('a');

    (codeElement.firstChild as Text).data = 'b';
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('b');

    codeElement.className = 'language-py';
    await waitForChanges();
    expect(codeOf(root)).toHaveAttribute('data-language', 'py');

    const parent = root.parentNode as Node;
    root.remove();
    (codeElement.firstChild as Text).data = 'while-detached';
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('b');

    parent.appendChild(root);
    await waitForChanges();
    (codeElement.firstChild as Text).data = 'c';
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('c');
  });

  it('AC-6.CB5 When label is set, Then the label part has an id and the button is described by it', async () => {
    const { root } = await renderBlock(
      '<au-code-block label="install.sh" code="x"></au-code-block>',
    );
    const label = required(root, 'label');
    expect(label.textContent).toBe('install.sh');
    expect(label.id).not.toBe('');
    expect(required(root, 'copy-button')).toHaveAttribute('aria-describedby', label.id);
  });

  it('AC-6.CB5 When label is blank, Then the label shows the language', async () => {
    const { root } = await renderBlock(
      '<au-code-block label="  " language="bash" code="x"></au-code-block>',
    );
    expect(required(root, 'label').textContent).toBe('bash');
  });

  it('AC-6.CB5 When copy-label is set or blank, Then the button text is the label or Copy', async () => {
    const custom = await renderBlock(
      '<au-code-block copy-label="Copier" code="x"></au-code-block>',
    );
    expect(required(custom.root, 'copy-button').textContent).toBe('Copier');
    const blank = await renderBlock('<au-code-block copy-label="  " code="x"></au-code-block>');
    expect(required(blank.root, 'copy-button').textContent).toBe('Copy');
  });

  it('AC-6.CB6 When no-copy is set without a label or language, Then there is no header, button or status', async () => {
    const { root } = await renderBlock('<au-code-block no-copy code="x"></au-code-block>');
    expect(part(root, 'header')).toBeNull();
    expect(part(root, 'copy-button')).toBeNull();
    expect(part(root, 'copy-status')).toBeNull();
    expect(codeOf(root).textContent).toBe('x');
  });

  it('AC-6.CB6 When no-copy is set with a label, Then the header holds only the label', async () => {
    const { root } = await renderBlock(
      '<au-code-block no-copy label="x" code="y"></au-code-block>',
    );
    const header = required(root, 'header');
    expect(header.contains(required(root, 'label'))).toBe(true);
    expect(header.querySelector('button')).toBeNull();
    expect(part(root, 'copy-status')).toBeNull();
  });
});

/** A promise settled by the test, standing for a highlighter that is still working. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

type Highlight = (
  request: CodeHighlightRequest,
) => CodeHighlightResult | PromiseLike<CodeHighlightResult>;

const spyOn = (implementation: Highlight) => vi.fn(implementation);

const hasHighlighted = (root: HTMLElement): boolean => root.hasAttribute('highlighted');

describe('Given au-code-block with a highlighter', () => {
  it('AC-6.CB7 When a synchronous highlighter returns tokens, Then they render as text in spans and the host is highlighted', async () => {
    const highlighter = spyOn(() => [{ text: 'const', scope: 'keyword' }, { text: ' a' }]);
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.language = 'ts';
    root.code = 'const a';
    root.highlighter = highlighter;
    await waitForChanges();

    expect(highlighter).toHaveBeenCalledTimes(1);
    const calls = highlighter.mock.calls as unknown as Array<[CodeHighlightRequest, ...unknown[]]>;
    expect(calls[0]).toHaveLength(1);
    const request = calls[0]?.[0] as CodeHighlightRequest;
    expect(request.code).toBe('const a');
    expect(request.language).toBe('ts');
    expect(request.signal).toBeInstanceOf(AbortSignal);
    expect(request.signal.aborted).toBe(false);
    expect(hasHighlighted(root)).toBe(true);

    const tokens = codeOf(root).querySelectorAll('span[part="token token-keyword"]');
    expect(tokens).toHaveLength(1);
    expect(tokens[0]?.textContent).toBe('const');
    const next = tokens[0]?.nextSibling as Node;
    expect(next.nodeType).toBe(3);
    expect(next.textContent).toBe(' a');
    for (const element of Array.from(codeOf(root).querySelectorAll('*'))) {
      expect(['span', 'mark']).toContain(element.localName);
      expect(element).not.toHaveAttribute('role');
    }
    expect(codeOf(root).textContent).toBe('const a');
  });

  it('AC-6.CB8 When code, language and highlighter change in one task, Then the highlighter runs once', async () => {
    const highlighter = spyOn(() => null);
    const { root, waitForChanges } = await renderBlock('<au-code-block code="a"></au-code-block>');
    root.code = 'b';
    root.language = 'ts';
    root.highlighter = highlighter;
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
  });

  it('AC-6.CB8 When only presentation properties change, Then the highlighter does not run again', async () => {
    const highlighter = spyOn(() => null);
    const { root, waitForChanges } = await renderBlock(
      '<au-code-block code="a\nb"></au-code-block>',
    );
    root.highlighter = highlighter;
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);

    root.lineNumbers = true;
    root.highlightLines = '1';
    root.wrap = true;
    root.label = 'file.ts';
    root.copyLabel = 'Copier';
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
  });

  it('AC-6.CB8 When language changes, Then it runs once more with the new language', async () => {
    const highlighter = spyOn(() => null);
    const { root, waitForChanges } = await renderBlock(
      '<au-code-block code="a" language="ts"></au-code-block>',
    );
    root.highlighter = highlighter;
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
    root.language = 'js';
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(2);
    expect((highlighter.mock.calls[1]?.[0] as CodeHighlightRequest).language).toBe('js');
  });

  it('AC-6.CB8 When the light DOM changes and code is unset, Then it runs once more', async () => {
    const highlighter = spyOn(() => null);
    const { root, waitForChanges } = await renderBlock(
      '<au-code-block><pre><code>a</code></pre></au-code-block>',
    );
    root.highlighter = highlighter;
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
    ((root.querySelector('code') as HTMLElement).firstChild as Text).data = 'b';
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(2);
    expect((highlighter.mock.calls[1]?.[0] as CodeHighlightRequest).code).toBe('b');
  });

  it('AC-6.CB9 When a newer run starts, Then the older signal is aborted and its late result is dropped', async () => {
    const pending: Array<ReturnType<typeof deferred<CodeHighlightResult>>> = [];
    const signals: AbortSignal[] = [];
    const highlighter = spyOn(({ signal }) => {
      signals.push(signal);
      const next = deferred<CodeHighlightResult>();
      pending.push(next);
      return next.promise;
    });
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.highlighter = highlighter;
    root.code = 'one';
    await waitForChanges();
    root.code = 'two';
    await waitForChanges();

    expect(highlighter).toHaveBeenCalledTimes(2);
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
    expect(codeOf(root).textContent).toBe('two');
    expect(codeOf(root).querySelector('[part~="token"]')).toBeNull();
    expect(hasHighlighted(root)).toBe(false);

    pending[1]?.resolve([{ text: 'two', scope: 'string' }]);
    await waitForChanges();
    pending[0]?.resolve([{ text: 'one', scope: 'keyword' }]);
    await waitForChanges();
    expect(codeOf(root).textContent).toBe('two');
    expect(codeOf(root).querySelector('[part="token token-string"]')?.textContent).toBe('two');
    expect(codeOf(root).querySelector('[part~="token-keyword"]')).toBeNull();
    expect(hasHighlighted(root)).toBe(true);
  });

  it('AC-6.CB9 When a stale run rejects, Then nothing changes', async () => {
    const pending: Array<ReturnType<typeof deferred<CodeHighlightResult>>> = [];
    const highlighter = spyOn(() => {
      const next = deferred<CodeHighlightResult>();
      pending.push(next);
      return next.promise;
    });
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.highlighter = highlighter;
    root.code = 'one';
    await waitForChanges();
    root.code = 'two';
    await waitForChanges();
    pending[1]?.resolve([{ text: 'two', scope: 'string' }]);
    await waitForChanges();
    pending[0]?.reject(new Error('stale'));
    await waitForChanges();
    expect(hasHighlighted(root)).toBe(true);
    expect(codeOf(root).querySelector('[part="token token-string"]')?.textContent).toBe('two');
  });

  it('AC-6.CB10 When the highlighter fails in each way, Then the code stays plain and a later run still works', async () => {
    const outcomes: Array<() => unknown> = [
      () => {
        throw new Error('sync');
      },
      () => Promise.reject(new Error('async')),
      () => 'x',
      () => [{ text: 'not the code' }],
      () => [{ text: 'good', scope: 'string' }],
    ];
    let call = 0;
    const highlighter = spyOn(() => outcomes[call++]?.() as CodeHighlightResult);
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.highlighter = highlighter;
    const sources = ['one', 'two', 'three', 'four'];
    for (const source of sources) {
      root.code = source;
      await waitForChanges();
      await Promise.resolve();
      await waitForChanges();
      expect(codeOf(root).textContent).toBe(source);
      expect(hasHighlighted(root)).toBe(false);
      expect(codeOf(root).querySelector('[part~="token"]')).toBeNull();
    }
    expect(highlighter).toHaveBeenCalledTimes(4);

    root.code = 'good';
    await waitForChanges();
    expect(hasHighlighted(root)).toBe(true);
    expect(codeOf(root).querySelector('[part="token token-string"]')?.textContent).toBe('good');
  });

  it('AC-6.CB10 When the highlighter returns null, Then the code is plain', async () => {
    const { root, waitForChanges } = await renderBlock('<au-code-block code="a"></au-code-block>');
    const highlighter = spyOn(() => null);
    root.highlighter = highlighter;
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
    expect(codeOf(root).textContent).toBe('a');
    expect(hasHighlighted(root)).toBe(false);
  });

  it('AC-6.CB11 When a token holds markup text and an unsafe scope, Then it renders as one literal text node and creates no element', async () => {
    const markup = '<img src=x onerror="window.__xss=1">';
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.code = markup;
    root.highlighter = spyOn(() => [{ text: markup, scope: '"><b' }]);
    await waitForChanges();

    const code = codeOf(root);
    expect(hasHighlighted(root)).toBe(true);
    expect(code.querySelector('img')).toBeNull();
    expect(code.querySelector('b')).toBeNull();
    expect(code.textContent).toBe(markup);
    expect(code.querySelectorAll('[part~="token"]')).toHaveLength(0);
    const line = code.querySelector('[part~="line"]');
    expect(line).not.toBeNull();
    expect(line?.children).toHaveLength(0);
    expect(line?.childNodes).toHaveLength(1);
    expect(line?.firstChild?.nodeType).toBe(Node.TEXT_NODE);
    expect(line?.firstChild?.nodeValue).toBe(markup);
    expect((window as unknown as { __xss?: unknown }).__xss).toBeUndefined();
  });

  it('AC-6.CB13 When the code is longer than the limit, Then the highlighter is not called and the code is plain', async () => {
    const highlighter = spyOn(() => [{ text: 'a'.repeat(CODE_BLOCK_HIGHLIGHT_MAX_LENGTH + 1) }]);
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.highlighter = highlighter;
    root.code = 'a'.repeat(CODE_BLOCK_HIGHLIGHT_MAX_LENGTH + 1);
    await waitForChanges();
    expect(highlighter).not.toHaveBeenCalled();
    expect(hasHighlighted(root)).toBe(false);
    expect(codeOf(root).textContent).toBe('a'.repeat(CODE_BLOCK_HIGHLIGHT_MAX_LENGTH + 1));
  });

  it('AC-6.CB13 When the code is exactly the limit, Then the highlighter is called once', async () => {
    const highlighter = spyOn(() => null);
    const { root, waitForChanges } = await renderBlock('<au-code-block></au-code-block>');
    root.highlighter = highlighter;
    root.code = 'a'.repeat(CODE_BLOCK_HIGHLIGHT_MAX_LENGTH);
    await waitForChanges();
    expect(highlighter).toHaveBeenCalledTimes(1);
  });
});

describe('Given au-code-block lines, line numbers and highlighted lines', () => {
  const lineElements = (root: HTMLElement): Element[] =>
    Array.from(codeOf(root).querySelectorAll('[part~="line"]'));

  it('AC-6.CB12 When line-numbers and highlight-lines are set, Then those lines are marks and the digits follow the line count', async () => {
    const six = ['a', 'b', 'c', 'd', 'e', 'f'].join('\n');
    const { root, waitForChanges } = await renderBlock(
      `<au-code-block line-numbers highlight-lines="2,4-5,99"></au-code-block>`,
    );
    root.code = six;
    await waitForChanges();

    expect(root).toHaveAttribute('line-numbers');
    const lines = lineElements(root);
    expect(lines).toHaveLength(6);
    lines.forEach((line, index) => {
      const highlighted = [1, 3, 4].includes(index);
      expect(line.localName).toBe(highlighted ? 'mark' : 'span');
      expect(line).toHaveAttribute('part', highlighted ? 'line line-highlighted' : 'line');
    });
    expect(codeOf(root).style.getPropertyValue('--_aurora-code-block-digits')).toBe('1');

    root.code = Array.from({ length: 12 }, (_, index) => `l${index}`).join('\n');
    await waitForChanges();
    expect(codeOf(root).style.getPropertyValue('--_aurora-code-block-digits')).toBe('2');

    root.highlightLines = undefined;
    await waitForChanges();
    expect(codeOf(root).querySelector('mark')).toBeNull();
  });

  it('AC-6.CB12 When there are several lines, Then literal newline text nodes separate them and none follows the last', async () => {
    const { root } = await renderBlock('<au-code-block code="a\nb\n\nd"></au-code-block>');
    const children = Array.from(codeOf(root).childNodes);
    expect(children).toHaveLength(7);
    children.forEach((node, index) => {
      if (index % 2 === 0) {
        expect(node.nodeType).toBe(1);
      } else {
        expect(node.nodeType).toBe(3);
        expect(node.textContent).toBe('\n');
      }
    });
    expect(codeOf(root).textContent).toBe('a\nb\n\nd');
  });

  it('AC-6.CB12 When the highlighter marks a highlighted line, Then the tokens render inside the mark', async () => {
    const { root, waitForChanges } = await renderBlock(
      '<au-code-block highlight-lines="2"></au-code-block>',
    );
    root.code = 'a\nconst b';
    root.highlighter = spyOn(() => [
      { text: 'a\n' },
      { text: 'const', scope: 'keyword' },
      { text: ' b' },
    ]);
    await waitForChanges();
    const mark = codeOf(root).querySelector('mark') as HTMLElement;
    expect(mark.querySelector('[part="token token-keyword"]')?.textContent).toBe('const');
    expect(mark.textContent).toBe('const b');
    expect(codeOf(root).textContent).toBe('a\nconst b');
  });
});

/** Only these timer APIs are faked: faking more makes Stencil's own scheduling hang (docs/TESTING.md). */
const FAKE_TIMERS: { toFake: Array<'setTimeout' | 'clearTimeout' | 'Date'> } = {
  toFake: ['setTimeout', 'clearTimeout', 'Date'],
};

/** Stubs the platform, never the source: `navigator.clipboard` and `document.execCommand`. */
function stubClipboard(writeText: (text: string) => Promise<void>, execCommandResult = false) {
  const write = vi.fn(writeText);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: write },
  });
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    writable: true,
    value: vi.fn(() => execCommandResult),
  });
  return write;
}

interface RecordedCopyEvent {
  target: EventTarget | null;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: { ok: boolean; method: string; reason?: string; error?: unknown };
}

/** Records every `au-copy` that reaches the document. */
function recordCopyEvents(): RecordedCopyEvent[] {
  const events: RecordedCopyEvent[] = [];
  const listener = (event: Event): void => {
    events.push({
      target: event.target,
      bubbles: event.bubbles,
      composed: event.composed,
      cancelable: event.cancelable,
      detail: (event as CustomEvent).detail,
    });
  };
  document.addEventListener('au-copy', listener);
  cleanups.push(() => document.removeEventListener('au-copy', listener));
  return events;
}

const buttonOf = (root: HTMLElement): HTMLButtonElement =>
  required(root, 'copy-button') as HTMLButtonElement;
const statusOf = (root: HTMLElement): string => required(root, 'copy-status').textContent ?? '';
const iconOf = (root: HTMLElement): string | null =>
  buttonOf(root).querySelector('au-icon')?.getAttribute('icon') ?? null;

/** Renders under fake timers, installed before `render()` so the connect time is exact. */
async function renderCopyBlock(markup: string) {
  vi.useFakeTimers(FAKE_TIMERS);
  return renderBlock(markup);
}

/** Lets the click's copy promise settle and the component render. */
async function settle(waitForChanges: () => Promise<void>, ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  await waitForChanges();
}

describe('Given au-code-block copy', () => {
  it('AC-6.CB14 When the button is clicked, Then the normalized source is copied, never the rendered DOM or line numbers', async () => {
    const writeText = stubClipboard(() => Promise.resolve());
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block line-numbers highlight-lines="1" no-dedent></au-code-block>',
    );
    root.code = '  a\n\tb';
    root.highlighter = spyOn(() => [
      { text: '  a', scope: 'keyword' },
      { text: '\n\tb', scope: 'string' },
    ]);
    await waitForChanges();
    expect(hasHighlighted(root)).toBe(true);

    buttonOf(root).click();
    await settle(waitForChanges);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('  a\n\tb');
  });

  it('AC-6.CB15 When the copy succeeds, Then one au-copy, the copied state, the status, the icon and one polite announcement follow', async () => {
    stubClipboard(() => Promise.resolve());
    const events = recordCopyEvents();
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="npm i"></au-code-block>',
    );
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    buttonOf(root).click();
    await settle(waitForChanges);
    expect(events).toHaveLength(1);
    expect(events[0]?.target).toBe(root);
    expect(events[0]?.detail).toEqual({ ok: true, method: 'clipboard-api' });
    expect(events[0]).toMatchObject({ bubbles: true, composed: true, cancelable: false });
    expect(root).toHaveAttribute('copy-state', 'copied');
    expect(required(root, 'copy-status')).toHaveAttribute('aria-hidden', 'true');
    expect(statusOf(root)).toBe('Copied');
    expect(iconOf(root)).toBe('copy-check');
    expect(buttonOf(root).textContent).toBe('Copy');

    await settle(waitForChanges, ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(recorder.records.map(({ text, politeness }) => ({ text, politeness }))).toEqual([
      { text: 'Copied', politeness: 'polite' },
    ]);

    await settle(waitForChanges, CODE_BLOCK_FEEDBACK_DURATION);
    expect(root).not.toHaveAttribute('copy-state');
    expect(statusOf(root)).toBe('');
    expect(iconOf(root)).toBe('copy');
  });

  it('AC-6.CB15 When copied-label is blank or custom, Then the status and announcement use the fallback or the label', async () => {
    for (const [attribute, expected] of [
      ['copied-label="  "', 'Copied'],
      ['copied-label="Copié"', 'Copié'],
    ] as const) {
      stubClipboard(() => Promise.resolve());
      const { root, waitForChanges } = await renderCopyBlock(
        `<au-code-block ${attribute} code="x"></au-code-block>`,
      );
      const recorder = recordAnnouncements(document);
      buttonOf(root).click();
      await settle(waitForChanges, ANNOUNCE_SETTLE + ANNOUNCE_GAP);
      expect(statusOf(root)).toBe(expected);
      expect(recorder.records.map(({ text }) => text)).toEqual([expected]);
      recorder.stop();
      vi.useRealTimers();
      disposeAnnouncer(document);
    }
  });

  it('AC-6.CB16 When the copy fails, Then au-copy reports the failure and the failed state, status, icon and announcement follow', async () => {
    const denial = new DOMException('denied', 'NotAllowedError');
    stubClipboard(() => Promise.reject(denial), false);
    const events = recordCopyEvents();
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="x"></au-code-block>',
    );
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    buttonOf(root).click();
    await settle(waitForChanges, ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(events).toHaveLength(1);
    expect(events[0]?.detail).toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'denied',
      error: denial,
    });
    expect(root).toHaveAttribute('copy-state', 'failed');
    expect(statusOf(root)).toBe('Copy failed');
    expect(iconOf(root)).toBe('circle-x');
    expect(recorder.records.map(({ text, politeness }) => ({ text, politeness }))).toEqual([
      { text: 'Copy failed', politeness: 'polite' },
    ]);
  });

  it('AC-6.CB16 When copy-failed-label is custom or blank, Then the status and announcement follow it', async () => {
    for (const [attribute, expected] of [
      ['copy-failed-label="Échec"', 'Échec'],
      ['copy-failed-label="  "', 'Copy failed'],
    ] as const) {
      stubClipboard(() => Promise.reject(new DOMException('denied', 'NotAllowedError')), false);
      const { root, waitForChanges } = await renderCopyBlock(
        `<au-code-block ${attribute} code="x"></au-code-block>`,
      );
      const recorder = recordAnnouncements(document);
      buttonOf(root).click();
      await settle(waitForChanges, ANNOUNCE_SETTLE + ANNOUNCE_GAP);
      expect(statusOf(root)).toBe(expected);
      expect(recorder.records.map(({ text }) => text)).toEqual([expected]);
      recorder.stop();
      vi.useRealTimers();
      disposeAnnouncer(document);
    }
  });

  it('AC-6.CB17 When the button is clicked again 1500 ms later, Then the feedback restarts and Copied is announced twice', async () => {
    stubClipboard(() => Promise.resolve());
    const events = recordCopyEvents();
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="x"></au-code-block>',
    );
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    buttonOf(root).click();
    await settle(waitForChanges, 1500);
    expect(recorder.records.map(({ text }) => text)).toEqual(['Copied']);
    buttonOf(root).click();
    await settle(waitForChanges, 1500);
    expect(root).toHaveAttribute('copy-state', 'copied');
    await settle(waitForChanges, CODE_BLOCK_FEEDBACK_DURATION - 1500);
    expect(root).not.toHaveAttribute('copy-state');
    expect(events).toHaveLength(2);
    expect(recorder.records.map(({ text }) => text)).toEqual(['Copied', 'Copied']);
  });

  it('AC-6.CB37 When the button is clicked twice within 50 ms, Then two au-copy events fire but Copied is written once', async () => {
    stubClipboard(() => Promise.resolve());
    const events = recordCopyEvents();
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="x"></au-code-block>',
    );
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    buttonOf(root).click();
    await settle(waitForChanges, 50);
    buttonOf(root).click();
    await settle(waitForChanges, ANNOUNCE_SETTLE + ANNOUNCE_GAP + 500);
    expect(events).toHaveLength(2);
    expect(recorder.records.map(({ text }) => text)).toEqual(['Copied']);
  });

  it('AC-6.CB38 When an older click fails after a newer one succeeded, Then the state and announcements stay with the newer click', async () => {
    const first = deferred<void>();
    let call = 0;
    stubClipboard(() => (call++ === 0 ? first.promise : Promise.resolve()), false);
    const events = recordCopyEvents();
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="x"></au-code-block>',
    );
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    buttonOf(root).click();
    await settle(waitForChanges);
    buttonOf(root).click();
    await settle(waitForChanges);
    expect(root).toHaveAttribute('copy-state', 'copied');
    expect(events).toHaveLength(1);

    first.reject(new TypeError('late'));
    await settle(waitForChanges, ANNOUNCE_SETTLE + ANNOUNCE_GAP + 500);
    expect(events.map((event) => event.detail.ok)).toEqual([true, false]);
    expect(root).toHaveAttribute('copy-state', 'copied');
    expect(statusOf(root)).toBe('Copied');
    expect(recorder.records.map(({ text }) => text)).toEqual(['Copied']);
  });

  it('AC-6.CB18 When the host is removed during feedback, Then the timer does nothing, and re-attaching renders without copy-state', async () => {
    stubClipboard(() => Promise.resolve());
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="x"></au-code-block>',
    );
    buttonOf(root).click();
    await settle(waitForChanges);
    expect(root).toHaveAttribute('copy-state', 'copied');

    const parent = root.parentNode as Node;
    root.remove();
    await expect(settle(waitForChanges, CODE_BLOCK_FEEDBACK_DURATION)).resolves.toBeUndefined();
    expect(statusOf(root)).toBe('Copied');

    parent.appendChild(root);
    await settle(waitForChanges);
    expect(root).not.toHaveAttribute('copy-state');
    expect(statusOf(root)).toBe('');
    expect(iconOf(root)).toBe('copy');
  });

  it('AC-6.CB19 When the button is clicked, Then au-copy is the only event the host dispatches, and none follows a re-render', async () => {
    stubClipboard(() => Promise.resolve());
    const { root, waitForChanges } = await renderCopyBlock(
      '<au-code-block code="x"></au-code-block>',
    );
    const dispatched: Event[] = [];
    const original = root.dispatchEvent.bind(root);
    vi.spyOn(root, 'dispatchEvent').mockImplementation((event: Event) => {
      // The native click of the inner button is propagated to the host; it is not a component event.
      if (event.type !== 'click') dispatched.push(event);
      return original(event);
    });
    // happy-dom re-enters `dispatchEvent` while it propagates, so count distinct event objects.
    const types = (): string[] => Array.from(new Set(dispatched), (event) => event.type);

    buttonOf(root).click();
    await settle(waitForChanges, CODE_BLOCK_FEEDBACK_DURATION);
    expect(types()).toEqual(['au-copy']);

    root.highlighter = spyOn(() => [{ text: 'x', scope: 'keyword' }]);
    await waitForChanges();
    expect(hasHighlighted(root)).toBe(true);
    expect(types()).toEqual(['au-copy']);
  });
});
