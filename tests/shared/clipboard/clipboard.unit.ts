// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runCopy, type ClipboardEnvironment } from '../../../src/shared/clipboard/copy-procedure';
import { deepActiveElement } from '../../../src/shared/modal-target';

interface ExecCall {
  command: string;
  active: Element | null;
  tag: string | undefined;
  value: string | undefined;
  readonly: boolean;
  ariaHidden: string | null | undefined;
  tabindex: string | null | undefined;
  parent: Element | null | undefined;
}

let execCalls: ExecCall[] = [];

/** Stubs `document.execCommand` as an own property and records the state at call time. */
function stubExecCommand(outcome: boolean | Error): void {
  execCalls = [];
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    writable: true,
    value: (command: string) => {
      const active = deepActiveElement(document);
      execCalls.push({
        command,
        active,
        tag: active?.tagName.toLowerCase(),
        value: (active as HTMLTextAreaElement | null)?.value,
        readonly: active?.hasAttribute('readonly') ?? false,
        ariaHidden: active?.getAttribute('aria-hidden'),
        tabindex: active?.getAttribute('tabindex'),
        parent: active?.parentElement,
      });
      if (outcome instanceof Error) throw outcome;
      return outcome;
    },
  });
}

const environment = (overrides: Partial<ClipboardEnvironment> = {}): ClipboardEnvironment => ({
  document,
  clipboard: { writeText: () => Promise.resolve() },
  isSecureContext: true,
  ...overrides,
});

const noClipboard = (): ClipboardEnvironment => environment({ clipboard: undefined });

const reject = (name: string, message = name): { writeText: () => Promise<void> } => ({
  writeText: () => Promise.reject(new DOMException(message, name)),
});

afterEach(() => {
  delete (document as unknown as Record<string, unknown>)['execCommand'];
  vi.restoreAllMocks();
  document.body.replaceChildren();
  document.getSelection()?.removeAllRanges();
});

describe('Given copyText with the async clipboard API', () => {
  it('AC-6.F1 When writeText resolves, Then it was called synchronously with the text, the result is clipboard-api and nothing is left in the document', async () => {
    stubExecCommand(true);
    const writeText = vi.fn(() => Promise.resolve());
    const pending = runCopy(environment({ clipboard: { writeText } }), 'npm i aurora');
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('npm i aurora');

    await expect(pending).resolves.toEqual({ ok: true, method: 'clipboard-api' });
    expect(execCalls).toHaveLength(0);
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('AC-6.F2 When writeText is denied and execCommand returns true, Then the fallback copies from a hidden textarea in body and leaves nothing behind', async () => {
    stubExecCommand(true);
    const result = await runCopy(
      environment({ clipboard: reject('NotAllowedError') }),
      'line 1\n  line 2',
    );

    expect(result).toEqual({ ok: true, method: 'exec-command' });
    expect(execCalls).toHaveLength(1);
    const [call] = execCalls;
    expect(call?.command).toBe('copy');
    expect(call?.tag).toBe('textarea');
    expect(call?.value).toBe('line 1\n  line 2');
    expect(call?.readonly).toBe(true);
    expect(call?.ariaHidden).toBe('true');
    expect(call?.tabindex).toBe('-1');
    expect(call?.parent).toBe(document.body);
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('AC-6.F3 When writeText is denied and execCommand returns false, Then the reason is denied and error is the rejection', async () => {
    stubExecCommand(false);
    const rejection = new DOMException('Write permission denied.', 'NotAllowedError');
    const result = await runCopy(
      environment({ clipboard: { writeText: () => Promise.reject(rejection) } }),
      'x',
    );
    expect(result).toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'denied',
      error: rejection,
    });
    expect(result.ok === false && result.error).toBe(rejection);
  });

  it('AC-6.F3 When writeText rejects with a TypeError and execCommand returns false, Then the reason is failed', async () => {
    stubExecCommand(false);
    const rejection = new TypeError('nope');
    const result = await runCopy(
      environment({ clipboard: { writeText: () => Promise.reject(rejection) } }),
      'x',
    );
    expect(result).toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'failed',
      error: rejection,
    });
  });

  it('AC-6.F3 When writeText throws synchronously, Then the fallback runs and the promise resolves', async () => {
    stubExecCommand(true);
    const writeText = (): Promise<void> => {
      throw new DOMException('denied', 'NotAllowedError');
    };
    const pending = runCopy(environment({ clipboard: { writeText } }), 'x');
    await expect(pending).resolves.toEqual({ ok: true, method: 'exec-command' });
    expect(execCalls).toHaveLength(1);
  });
});

describe('Given copyText without the async clipboard API', () => {
  it('AC-6.F4 When the clipboard is undefined, Then writeText is not used and execCommand true gives exec-command', async () => {
    stubExecCommand(true);
    await expect(runCopy(noClipboard(), 'x')).resolves.toEqual({
      ok: true,
      method: 'exec-command',
    });
    expect(execCalls).toHaveLength(1);
  });

  it('AC-6.F4 When the context is not secure, Then writeText is not called and the fallback runs', async () => {
    stubExecCommand(true);
    const writeText = vi.fn(() => Promise.resolve());
    const result = await runCopy(
      environment({ clipboard: { writeText }, isSecureContext: false }),
      'x',
    );
    expect(writeText).not.toHaveBeenCalled();
    expect(result).toEqual({ ok: true, method: 'exec-command' });
  });

  it('AC-6.F4 When execCommand returns false, Then the reason is denied', async () => {
    stubExecCommand(false);
    await expect(runCopy(noClipboard(), 'x')).resolves.toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'denied',
    });
  });

  it('AC-6.F4 When execCommand throws SecurityError, Then the reason is denied with the error', async () => {
    const error = new DOMException('blocked', 'SecurityError');
    stubExecCommand(error);
    await expect(runCopy(noClipboard(), 'x')).resolves.toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'denied',
      error,
    });
  });

  it('AC-6.F4 When execCommand throws an Error, Then the reason is failed with the error', async () => {
    const error = new Error('boom');
    stubExecCommand(error);
    await expect(runCopy(noClipboard(), 'x')).resolves.toEqual({
      ok: false,
      method: 'exec-command',
      reason: 'failed',
      error,
    });
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('AC-6.F4 When execCommand is not a function, Then the result is unsupported with method none', async () => {
    Object.defineProperty(document, 'execCommand', { configurable: true, value: undefined });
    await expect(runCopy(noClipboard(), 'x')).resolves.toEqual({
      ok: false,
      method: 'none',
      reason: 'unsupported',
    });
  });
});

describe('Given copyText with unusual input', () => {
  it('AC-6.F5 When the text is empty, Then the result is empty and nothing is called', async () => {
    stubExecCommand(true);
    const writeText = vi.fn(() => Promise.resolve());
    await expect(runCopy(environment({ clipboard: { writeText } }), '')).resolves.toEqual({
      ok: false,
      method: 'none',
      reason: 'empty',
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(execCalls).toHaveLength(0);
  });

  it('AC-6.F5 When the text is whitespace around code, Then it is copied untrimmed', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    await runCopy(environment({ clipboard: { writeText } }), '  \n\tx  ');
    expect(writeText).toHaveBeenCalledWith('  \n\tx  ');
  });

  it.each([undefined, null, 42])(
    'AC-6.F5 When the text is %s, Then the reason is invalid',
    async (value) => {
      await expect(runCopy(environment(), value)).resolves.toEqual({
        ok: false,
        method: 'none',
        reason: 'invalid',
      });
    },
  );
});

describe('Given the fallback restores what it disturbed', () => {
  it('AC-6.F7 When focus was on a button inside a shadow root, Then it is there again afterwards', async () => {
    stubExecCommand(true);
    const host = document.createElement('div');
    const button = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(button);
    document.body.append(host);
    button.focus();
    expect(deepActiveElement(document)).toBe(button);

    await runCopy(noClipboard(), 'x');
    expect(execCalls[0]?.tag).toBe('textarea');
    expect(deepActiveElement(document)).toBe(button);
  });

  it('AC-6.F7 When focus was on an input with a selection, Then focus and the selection 2..7 are back afterwards', async () => {
    stubExecCommand(true);
    const input = document.createElement('input');
    input.value = 'hello world';
    // A browser resets an input's selection when script focuses it again (spike FS10).
    input.addEventListener('focus', () => input.setSelectionRange(0, 0));
    document.body.append(input);
    input.focus();
    input.setSelectionRange(2, 7, 'forward');

    await runCopy(noClipboard(), 'x');
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(7);
    expect(input.selectionDirection).toBe('forward');
  });

  it('AC-6.F7 When a document range was selected and focus was on body, Then the same range is selected and body is active', async () => {
    stubExecCommand(true);
    const paragraph = document.createElement('p');
    paragraph.textContent = 'abcdefgh';
    document.body.append(paragraph);
    const text = paragraph.firstChild as Text;
    const range = document.createRange();
    range.setStart(text, 1);
    range.setEnd(text, 4);
    const selection = document.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);

    await runCopy(noClipboard(), 'x');
    expect(selection.rangeCount).toBe(1);
    const restored = selection.getRangeAt(0);
    expect(restored.startContainer).toBe(text);
    expect(restored.startOffset).toBe(1);
    expect(restored.endContainer).toBe(text);
    expect(restored.endOffset).toBe(4);
    expect(document.activeElement).toBe(document.body);
  });

  it('AC-6.F8 When the textarea cannot take focus, Then execCommand is not called and the result is failed', async () => {
    stubExecCommand(true);
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    vi.spyOn(HTMLTextAreaElement.prototype, 'focus').mockImplementation(() => undefined);

    const result = await runCopy(noClipboard(), 'x');
    expect(execCalls).toHaveLength(0);
    expect(result).toEqual({ ok: false, method: 'exec-command', reason: 'failed' });
    expect(document.querySelector('textarea')).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

describe('Given the au-copy result event', () => {
  const record = (): { events: Event[]; stop(): void } => {
    const events: Event[] = [];
    const listener = (event: Event): void => {
      events.push(event);
    };
    document.addEventListener('au-copy', listener, true);
    return { events, stop: () => document.removeEventListener('au-copy', listener, true) };
  };

  it('AC-6.F9 When a copy succeeds with a connected target, Then exactly one au-copy is dispatched on it before the awaiting code runs', async () => {
    const target = document.createElement('button');
    document.body.append(target);
    const { events, stop } = record();
    const order: string[] = [];
    document.addEventListener('au-copy', () => order.push('event'), { once: true });

    const result = await runCopy(environment(), 'secret-token', { target });
    order.push('after await');
    stop();

    expect(order).toEqual(['event', 'after await']);
    expect(events).toHaveLength(1);
    const event = events[0] as CustomEvent;
    expect(event.target).toBe(target);
    expect(event.detail).toEqual(result);
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
    expect(event.cancelable).toBe(false);
    expect(event).toBeInstanceOf(document.createEvent('CustomEvent').constructor);
    expect('text' in event.detail).toBe(false);
    expect(JSON.stringify(event.detail)).not.toContain('secret-token');
  });

  it('AC-6.F9 When there is no target, or the target is disconnected, Then the event target is the document', async () => {
    const detached = document.createElement('button');
    const { events, stop } = record();
    await runCopy(environment(), 'x');
    await runCopy(environment(), 'x', { target: detached });
    await runCopy(environment(), 'x', { target: null });
    stop();
    expect(events).toHaveLength(3);
    expect(events.map((event) => event.target)).toEqual([document, document, document]);
  });

  it('AC-6.F9 When the text is empty, Then exactly one au-copy carries the empty result', async () => {
    const { events, stop } = record();
    await runCopy(environment(), '');
    stop();
    expect(events).toHaveLength(1);
    expect((events[0] as CustomEvent).detail).toEqual({
      ok: false,
      method: 'none',
      reason: 'empty',
    });
  });
});
