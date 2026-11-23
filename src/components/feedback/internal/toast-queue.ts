import { TOAST_REGION_DEFAULT_MAX_VISIBLE } from './toast-constants';

export type ToastEnqueueResult = 'visible' | 'queued' | 'updated-visible' | 'updated-queued';

export interface ToastRemoveResult {
  /** False when the id was unknown. */
  removed: boolean;
  /** Ids that moved from the queue to the visible list, oldest first. */
  promoted: string[];
}

/** An integer >= 1 applies. Anything else is the default (R7). */
export const normalizeMaxVisible = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : TOAST_REGION_DEFAULT_MAX_VISIBLE;

/**
 * The pure FIFO state of the region (R7): the visible toasts in arrival order, and the queued ones.
 * It holds no timers and no DOM. `T` is the content the region stores per id.
 */
export class ToastQueue<T = unknown> {
  private limit: number;
  private readonly entries = new Map<string, T>();
  private visibleIds: string[] = [];
  private queuedIds: string[] = [];

  constructor(maxVisible?: unknown) {
    this.limit = normalizeMaxVisible(maxVisible);
  }

  get maxVisible(): number {
    return this.limit;
  }

  /** Ids shown now, in arrival order. */
  get visible(): readonly string[] {
    return this.visibleIds;
  }

  /** Ids waiting, oldest first. */
  get queued(): readonly string[] {
    return this.queuedIds;
  }

  has(id: string): boolean {
    return this.entries.has(id);
  }

  get(id: string): T | undefined {
    return this.entries.get(id);
  }

  /**
   * Adds a toast, or updates the content of a visible or queued one without moving it. An id that
   * has left is a new toast (R7).
   */
  enqueue(id: string, content: T): ToastEnqueueResult {
    if (this.entries.has(id)) {
      this.entries.set(id, content);
      return this.visibleIds.includes(id) ? 'updated-visible' : 'updated-queued';
    }
    this.entries.set(id, content);
    if (this.visibleIds.length < this.limit) {
      this.visibleIds.push(id);
      return 'visible';
    }
    this.queuedIds.push(id);
    return 'queued';
  }

  /** Removes a visible or queued toast, then promotes queued ones into the free room. */
  remove(id: string): ToastRemoveResult {
    if (!this.entries.delete(id)) return { removed: false, promoted: [] };
    this.visibleIds = this.visibleIds.filter((visibleId) => visibleId !== id);
    this.queuedIds = this.queuedIds.filter((queuedId) => queuedId !== id);
    return { removed: true, promoted: this.promote() };
  }

  /** Raising the limit promotes at once. Lowering it never hides a visible toast. */
  setMaxVisible(value: unknown): { promoted: string[] } {
    this.limit = normalizeMaxVisible(value);
    return { promoted: this.promote() };
  }

  private promote(): string[] {
    const promoted: string[] = [];
    while (this.visibleIds.length < this.limit && this.queuedIds.length > 0) {
      const id = this.queuedIds.shift() as string;
      this.visibleIds.push(id);
      promoted.push(id);
    }
    return promoted;
  }
}
