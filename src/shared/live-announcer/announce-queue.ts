import {
  ANNOUNCE_CLEAR,
  ANNOUNCE_GAP,
  ANNOUNCE_INTERVAL,
  ANNOUNCE_SETTLE,
} from './announce-timing';

interface Pending {
  text: string;
  key: string | undefined;
}

/**
 * One announcer and the procedure that writes to it (toast spec R10, moved here by spec
 * phase5-step6-foundations F7). It owns a FIFO of texts and never touches the DOM except through
 * the element it is given, one text node at a time.
 *
 * - A text waits until the target has been connected without interruption for the settle delay,
 *   counting from the last connect.
 * - The element is set to `''`, and the text is written one gap later (so an identical text is
 *   announced again).
 * - The next text starts no earlier than the interval after the previous write.
 * - A write is cleared after the clear delay, unless a newer write happened.
 * - A disconnect pauses the procedure and drops no text.
 * - A pending text with the same `key` is replaced (F11). A text that was already written is not.
 * - An optional `ready` hook is asked at the start of the clearing write and of the text write.
 *   When it returns `false`, nothing is written, the text stays at the head of the queue and the
 *   settle delay restarts from that moment, with exactly one pending timer (F7).
 *
 * Times are read from `Date.now()`, so a faked clock covers it.
 */
export class AnnounceQueue {
  private texts: Pending[] = [];
  private connectedAt: number | undefined;
  private lastWriteAt: number | undefined;
  private phase: 'idle' | 'waiting' | 'gap' = 'idle';
  private timer: ReturnType<typeof setTimeout> | undefined;
  private clearTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly element: () => HTMLElement | undefined,
    private readonly ready?: () => boolean,
  ) {}

  /** Queue a text. It is written when the procedure allows. A pending text with the same key is replaced in place. */
  announce(text: string, key?: string): void {
    const existing = key ? this.texts.find((pending) => pending.key === key) : undefined;
    if (existing) existing.text = text;
    else this.texts.push({ text, key: key || undefined });
    this.pump();
  }

  /** Drops a pending text with this key. A text that was already written is not affected. */
  remove(key: string): void {
    this.texts = this.texts.filter((pending) => pending.key !== key);
  }

  /** The target is connected (first connect, or after a move). The settle delay restarts. */
  connect(): void {
    this.connectedAt = Date.now();
    this.stopTimer();
    this.pump();
  }

  /** The target is disconnected. Pending texts are kept. */
  disconnect(): void {
    this.connectedAt = undefined;
    this.stopTimer();
  }

  /** Drops every pending text and stops all timers. */
  reset(): void {
    this.texts = [];
    this.stopTimer();
    if (this.clearTimer !== undefined) clearTimeout(this.clearTimer);
    this.clearTimer = undefined;
  }

  private stopTimer(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
    this.phase = 'idle';
  }

  private pump(): void {
    if (this.connectedAt === undefined || this.phase === 'gap' || this.texts.length === 0) return;
    this.stopTimer();
    const earliest = Math.max(
      this.connectedAt + ANNOUNCE_SETTLE,
      this.lastWriteAt === undefined ? 0 : this.lastWriteAt + ANNOUNCE_INTERVAL,
    );
    const delay = earliest - Date.now();
    if (delay > 0) {
      this.phase = 'waiting';
      this.timer = setTimeout(() => this.begin(), delay);
    } else {
      this.begin();
    }
  }

  /**
   * Asks the `ready` hook. When it says no, the settle delay restarts from now. The hook may itself
   * call `connect()`, which has then started the timer already: a second one must not be added.
   */
  private waitsForReady(): boolean {
    this.timer = undefined;
    if (!this.ready || this.ready()) return false;
    if (this.timer === undefined) {
      this.phase = 'idle';
      this.connectedAt = Date.now();
      this.pump();
    }
    return true;
  }

  private begin(): void {
    this.timer = undefined;
    if (this.texts.length === 0) {
      this.phase = 'idle';
      return;
    }
    if (this.waitsForReady()) return;
    this.phase = 'gap';
    this.write('');
    this.timer = setTimeout(() => this.flush(), ANNOUNCE_GAP);
  }

  private flush(): void {
    this.timer = undefined;
    this.phase = 'idle';
    if (this.waitsForReady()) return;
    const next = this.texts.shift();
    if (next !== undefined) {
      this.write(next.text);
      this.lastWriteAt = Date.now();
      this.scheduleClear(next.text);
    }
    this.pump();
  }

  private scheduleClear(text: string): void {
    if (this.clearTimer !== undefined) clearTimeout(this.clearTimer);
    this.clearTimer = setTimeout(() => {
      this.clearTimer = undefined;
      const element = this.element();
      if (element && element.textContent === text) this.write('');
    }, ANNOUNCE_CLEAR);
  }

  private write(text: string): void {
    const element = this.element();
    if (element) element.textContent = text;
  }
}
