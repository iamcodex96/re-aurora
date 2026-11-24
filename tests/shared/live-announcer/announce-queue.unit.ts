// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnnounceQueue } from '../../../src/shared/live-announcer/announce-queue';
import {
  ANNOUNCE_CLEAR,
  ANNOUNCE_GAP,
  ANNOUNCE_INTERVAL,
  ANNOUNCE_SETTLE,
} from '../../../src/shared/live-announcer/announce-timing';

type Write = [at: number, value: string];

/** A test element that records every `textContent` write with its offset from `t0`. */
function recordingElement(t0: number): { element: HTMLElement; writes: Write[] } {
  const element = document.createElement('div');
  const writes: Write[] = [];
  let current = '';
  Object.defineProperty(element, 'textContent', {
    configurable: true,
    get: () => current,
    set: (value: string) => {
      current = value;
      writes.push([Date.now() - t0, value]);
    },
  });
  return { element, writes };
}

const textsWritten = (writes: Write[]): string[] =>
  writes.map(([, value]) => value).filter((value) => value !== '');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Given an AnnounceQueue (the R10 procedure)', () => {
  it('AC-6.F15 When a text is announced while connected, Then it is cleared after settle, written after the gap and cleared again after ANNOUNCE_CLEAR', () => {
    const t0 = Date.now();
    const { element, writes } = recordingElement(t0);
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('a');

    vi.advanceTimersByTime(ANNOUNCE_SETTLE - 1);
    expect(writes).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(writes).toEqual([[ANNOUNCE_SETTLE, '']]);
    vi.advanceTimersByTime(ANNOUNCE_GAP - 1);
    expect(element.textContent).toBe('');
    vi.advanceTimersByTime(1);
    expect(element.textContent).toBe('a');
    expect(writes.at(-1)).toEqual([ANNOUNCE_SETTLE + ANNOUNCE_GAP, 'a']);

    vi.advanceTimersByTime(ANNOUNCE_CLEAR - 1);
    expect(element.textContent).toBe('a');
    vi.advanceTimersByTime(1);
    expect(element.textContent).toBe('');
    expect(writes.at(-1)).toEqual([ANNOUNCE_SETTLE + ANNOUNCE_GAP + ANNOUNCE_CLEAR, '']);
  });

  it('AC-6.F15 When a second text is announced at once, Then it is written no earlier than ANNOUNCE_INTERVAL after the first', () => {
    const t0 = Date.now();
    const { element, writes } = recordingElement(t0);
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('a');
    queue.announce('b');

    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP + ANNOUNCE_INTERVAL + ANNOUNCE_GAP);
    const a = writes.find(([, value]) => value === 'a')!;
    const b = writes.find(([, value]) => value === 'b')!;
    expect(textsWritten(writes)).toEqual(['a', 'b']);
    expect(b[0] - a[0]).toBeGreaterThanOrEqual(ANNOUNCE_INTERVAL);
  });

  it('AC-6.F15 When the queue is disconnected with a text pending, Then nothing is written until connect(), and then ANNOUNCE_SETTLE + ANNOUNCE_GAP later', () => {
    const t0 = Date.now();
    const { element, writes } = recordingElement(t0);
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('a');
    queue.disconnect();

    vi.advanceTimersByTime(60_000);
    expect(writes).toEqual([]);

    const reconnectedAt = Date.now() - t0;
    queue.connect();
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP - 1);
    expect(element.textContent).toBe('');
    vi.advanceTimersByTime(1);
    expect(element.textContent).toBe('a');
    expect(writes.at(-1)).toEqual([reconnectedAt + ANNOUNCE_SETTLE + ANNOUNCE_GAP, 'a']);
  });

  it('AC-6.F15 When reset() is called, Then pending texts are dropped and nothing is written', () => {
    const { element, writes } = recordingElement(Date.now());
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('a');
    queue.reset();
    vi.advanceTimersByTime(60_000);
    expect(writes).toEqual([]);
  });
});

describe('Given an AnnounceQueue with keyed texts', () => {
  it('AC-6.F16 When two texts with the same key are announced in one task, Then only the later is written', () => {
    const { element, writes } = recordingElement(Date.now());
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('1 result', 'k');
    queue.announce('2 results', 'k');
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP + 5 * ANNOUNCE_INTERVAL);
    expect(textsWritten(writes)).toEqual(['2 results']);
  });

  it('AC-6.F16 When the same keyed text is announced again after it was written, Then it is written again, preceded by an empty write', () => {
    const { element, writes } = recordingElement(Date.now());
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('2 results', 'k');
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(element.textContent).toBe('2 results');
    const before = writes.length;

    queue.announce('2 results', 'k');
    vi.advanceTimersByTime(ANNOUNCE_INTERVAL + ANNOUNCE_GAP);
    expect(writes.slice(before).map(([, value]) => value)).toEqual(['', '2 results']);
  });

  it('AC-6.F16 When two identical texts without a key are announced, Then both are written, in order', () => {
    const { element, writes } = recordingElement(Date.now());
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('same');
    queue.announce('same');
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + 2 * (ANNOUNCE_GAP + ANNOUNCE_INTERVAL));
    expect(textsWritten(writes)).toEqual(['same', 'same']);
  });

  it('AC-6.F16 When a keyed text is replaced while another text is queued before it, Then it keeps its position', () => {
    const { element, writes } = recordingElement(Date.now());
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('first');
    queue.announce('old', 'k');
    queue.announce('last');
    queue.announce('new', 'k');
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + 3 * (ANNOUNCE_GAP + ANNOUNCE_INTERVAL));
    expect(textsWritten(writes)).toEqual(['first', 'new', 'last']);
  });
});

describe('Given an AnnounceQueue with a ready hook', () => {
  it('AC-6.F29 When ready returns false once, Then the write waits one more settle and happens exactly once', () => {
    const t0 = Date.now();
    const { element, writes } = recordingElement(t0);
    let calls = 0;
    const queue = new AnnounceQueue(
      () => element,
      () => ++calls > 1,
    );
    queue.connect();
    queue.announce('a');

    vi.advanceTimersByTime(ANNOUNCE_SETTLE);
    expect(writes).toEqual([]);
    vi.advanceTimersByTime(ANNOUNCE_SETTLE - 1);
    expect(writes).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(writes).toEqual([[2 * ANNOUNCE_SETTLE, '']]);
    vi.advanceTimersByTime(ANNOUNCE_GAP);
    expect(writes.at(-1)).toEqual([2 * ANNOUNCE_SETTLE + ANNOUNCE_GAP, 'a']);

    vi.advanceTimersByTime(20_000);
    expect(writes.filter(([, value]) => value === 'a')).toHaveLength(1);
  });

  it('AC-6.F29 When ready itself calls connect() and returns false, Then exactly one write cycle follows', () => {
    const t0 = Date.now();
    const { element, writes } = recordingElement(t0);
    let calls = 0;
    const queue: AnnounceQueue = new AnnounceQueue(
      () => element,
      () => {
        if (++calls > 1) return true;
        queue.connect();
        return false;
      },
    );
    queue.connect();
    queue.announce('a');

    vi.advanceTimersByTime(20_000);
    expect(writes.filter(([, value]) => value === 'a')).toHaveLength(1);
    expect(writes.filter(([, value]) => value === '').length).toBeLessThanOrEqual(2);
    expect(writes[0]).toEqual([2 * ANNOUNCE_SETTLE, '']);
  });

  it('AC-6.F29 When remove(key) drops a pending keyed text, Then it is never written and nothing stray is written', () => {
    const { element, writes } = recordingElement(Date.now());
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('gone', 'k');
    queue.remove('k');
    vi.advanceTimersByTime(60_000);
    expect(writes).toEqual([]);
  });

  it('AC-6.F29 When no ready hook is given, Then the timing of AC-6.F15 holds', () => {
    const t0 = Date.now();
    const { element, writes } = recordingElement(t0);
    const queue = new AnnounceQueue(() => element);
    queue.connect();
    queue.announce('a');
    vi.advanceTimersByTime(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(writes).toEqual([
      [ANNOUNCE_SETTLE, ''],
      [ANNOUNCE_SETTLE + ANNOUNCE_GAP, 'a'],
    ]);
  });
});
