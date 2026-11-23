import {
  TOAST_ANNOUNCE_CLEAR,
  TOAST_ANNOUNCE_GAP,
  TOAST_ANNOUNCE_INTERVAL,
  TOAST_ANNOUNCE_SETTLE,
} from './toast-timing';

/**
 * One announcer of the region and the procedure that writes to it (R10). It owns a FIFO of texts
 * and never touches the DOM except through the element it is given, one text node at a time.
 *
 * - A text waits until the region has been connected without interruption for the settle delay,
 *   counting from the last connect.
 * - The element is set to `''`, and the text is written one gap later (so an identical text is
 *   announced again).
 * - The next text starts no earlier than the interval after the previous write.
 * - A write is cleared after the clear delay, unless a newer write happened.
 * - A disconnect pauses the procedure and drops no text.
 *
 * Times are read from `Date.now()`, so a faked clock covers it.
 */
export class ToastAnnouncer {
  private texts: string[] = [];
  private connectedAt: number | undefined;
  private lastWriteAt: number | undefined;
  private phase: 'idle' | 'waiting' | 'gap' = 'idle';
  private timer: ReturnType<typeof setTimeout> | undefined;
  private clearTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly element: () => HTMLElement | undefined) {}

  /** Queue a text. It is written when the procedure allows. */
  announce(text: string): void {
    this.texts.push(text);
    this.pump();
  }

  /** The region is connected (first connect, or after a move). The settle delay restarts. */
  connect(): void {
    this.connectedAt = Date.now();
    this.stopTimer();
    this.pump();
  }

  /** The region is disconnected. Pending texts are kept. */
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
      this.connectedAt + TOAST_ANNOUNCE_SETTLE,
      this.lastWriteAt === undefined ? 0 : this.lastWriteAt + TOAST_ANNOUNCE_INTERVAL,
    );
    const delay = earliest - Date.now();
    if (delay > 0) {
      this.phase = 'waiting';
      this.timer = setTimeout(() => this.begin(), delay);
    } else {
      this.begin();
    }
  }

  private begin(): void {
    this.timer = undefined;
    this.phase = 'gap';
    this.write('');
    this.timer = setTimeout(() => this.flush(), TOAST_ANNOUNCE_GAP);
  }

  private flush(): void {
    this.timer = undefined;
    this.phase = 'idle';
    const text = this.texts.shift();
    if (text !== undefined) {
      this.write(text);
      this.lastWriteAt = Date.now();
      this.scheduleClear(text);
    }
    this.pump();
  }

  private scheduleClear(text: string): void {
    if (this.clearTimer !== undefined) clearTimeout(this.clearTimer);
    this.clearTimer = setTimeout(() => {
      this.clearTimer = undefined;
      const element = this.element();
      if (element && element.textContent === text) this.write('');
    }, TOAST_ANNOUNCE_CLEAR);
  }

  private write(text: string): void {
    const element = this.element();
    if (element) element.textContent = text;
  }
}
