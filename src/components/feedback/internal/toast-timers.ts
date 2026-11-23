interface TimerEntry {
  /** Milliseconds left. Frozen while paused. */
  remaining: number;
  /** `Date.now()` when the running timeout started, `undefined` while paused. */
  startedAt: number | undefined;
  handle: ReturnType<typeof setTimeout> | undefined;
}

/**
 * One timeout per visible toast, paused and resumed together (R15). The remaining time is
 * computed from `Date.now()`, so a faked clock covers it. A timer that expires is removed before
 * `onExpire` runs: a canceled timeout leaves no timer behind (R17).
 */
export class ToastTimers {
  private readonly entries = new Map<string, TimerEntry>();
  private paused = false;

  constructor(private readonly onExpire: (id: string) => void) {}

  /** Starts (or restarts) the timer of `id` with the full `duration`. Runs only while not paused. */
  start(id: string, duration: number): void {
    this.clear(id);
    const entry: TimerEntry = { remaining: duration, startedAt: undefined, handle: undefined };
    this.entries.set(id, entry);
    if (!this.paused) this.run(id, entry);
  }

  clear(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    if (entry.handle !== undefined) clearTimeout(entry.handle);
    this.entries.delete(id);
  }

  clearAll(): void {
    for (const id of Array.from(this.entries.keys())) this.clear(id);
  }

  /** Freezes every running timer, or resumes them with their remaining time. */
  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    for (const [id, entry] of this.entries) {
      if (paused) this.freeze(entry);
      else this.run(id, entry);
    }
  }

  private run(id: string, entry: TimerEntry): void {
    entry.startedAt = Date.now();
    entry.handle = setTimeout(() => {
      this.entries.delete(id);
      this.onExpire(id);
    }, entry.remaining);
  }

  private freeze(entry: TimerEntry): void {
    if (entry.handle !== undefined) clearTimeout(entry.handle);
    if (entry.startedAt !== undefined) {
      entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.startedAt));
    }
    entry.handle = undefined;
    entry.startedAt = undefined;
  }
}
