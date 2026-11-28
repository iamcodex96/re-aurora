import { appendPlaced, resolvePlacement } from '../modal-placement';
import { AnnounceQueue } from './announce-queue';

export const ANNOUNCE_POLITENESS = { polite: 'polite', assertive: 'assertive' } as const;
export type AnnouncePoliteness = (typeof ANNOUNCE_POLITENESS)[keyof typeof ANNOUNCE_POLITENESS];

export interface AnnounceOptions {
  /** `polite` (default; anything else is `polite`) writes to the `status` element, `assertive` to the `alert` element. */
  politeness?: AnnouncePoliteness;
  /** Dedupe key (F11). An empty string is no key. */
  key?: string;
}

/** The document's registry key. A different contract would use a new key (`@2`), not a version field. */
export const LIVE_ANNOUNCER_KEY: symbol = Symbol.for('@re-code/aurora/live-announcer@1');

interface Registered {
  announce(text: string, options?: AnnounceOptions): void;
  dispose(): void;
  /** Optional and additive to `@1` (spec phase5-step8-foundations AN-D3): a bundle may lack it. */
  cancel?(key: string): void;
}

const HOST_STYLE =
  'position: fixed; inline-size: 1px; block-size: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap';

const registryOf = (doc: Document): Record<symbol, unknown> =>
  doc as unknown as Record<symbol, unknown>;

const isRegistered = (value: unknown): value is Registered =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Registered).announce === 'function';

/**
 * The per-document announcer (spec phase5-step6-foundations, section 3). Two `AnnounceQueue`s write
 * to a `status` and an `alert` element in an open shadow root of a visually hidden host. The host
 * is placed lazily: before every write it is moved into the topmost modal dialog (or back to
 * `body`), and a write waits while it moves.
 */
class DocumentAnnouncer implements Registered {
  private host: HTMLElement | undefined;
  private status: HTMLElement | undefined;
  private alert: HTMLElement | undefined;
  private waitingForBody = false;
  private readonly polite = new AnnounceQueue(
    () => this.status,
    () => this.ready(),
  );
  private readonly assertive = new AnnounceQueue(
    () => this.alert,
    () => this.ready(),
  );

  constructor(private readonly doc: Document) {}

  announce(text: string, options?: AnnounceOptions): void {
    const key = typeof options?.key === 'string' && options.key !== '' ? options.key : undefined;
    const assertive = options?.politeness === ANNOUNCE_POLITENESS.assertive;
    if (this.doc.body) this.place();
    else this.waitForBody();
    if (key) (assertive ? this.polite : this.assertive).remove(key);
    (assertive ? this.assertive : this.polite).announce(text, key);
  }

  cancel(key: string): void {
    this.polite.remove(key);
    this.assertive.remove(key);
  }

  dispose(): void {
    this.polite.reset();
    this.assertive.reset();
    this.polite.disconnect();
    this.assertive.disconnect();
    this.doc.removeEventListener('DOMContentLoaded', this.handleReady);
    this.host?.remove();
    this.host = this.status = this.alert = undefined;
    const registry = registryOf(this.doc);
    if (registry[LIVE_ANNOUNCER_KEY] === this) delete registry[LIVE_ANNOUNCER_KEY];
  }

  private readonly handleReady = (): void => {
    this.waitingForBody = false;
    if (this.doc.body) this.place();
  };

  private waitForBody(): void {
    if (this.waitingForBody) return;
    this.waitingForBody = true;
    this.doc.addEventListener('DOMContentLoaded', this.handleReady, { once: true });
  }

  /** The `ready` hook of both queues: false while the host had to move, so the write waits. */
  private ready(): boolean {
    return !this.place();
  }

  /**
   * Creates the host if needed and makes sure it is in the right container. Returns true when it
   * was created or moved, after restarting the settle delay of both queues.
   */
  private place(): boolean {
    const placement = resolvePlacement(this.doc);
    if (!placement) return false;
    const host = this.host ?? this.createHost();
    if (host.isConnected && host.parentNode === placement.container) return false;
    appendPlaced(this.doc, host, placement, 'live-announcer');
    this.polite.connect();
    this.assertive.connect();
    return true;
  }

  private createHost(): HTMLElement {
    const doc = this.doc;
    const host = doc.createElement('div');
    host.setAttribute('data-aurora-live-announcer', '');
    host.style.cssText = HOST_STYLE;
    const root = host.attachShadow({ mode: 'open' });
    const status = doc.createElement('div');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-atomic', 'true');
    const alert = doc.createElement('div');
    alert.setAttribute('role', 'alert');
    alert.setAttribute('aria-atomic', 'true');
    root.append(status, alert);
    this.host = host;
    this.status = status;
    this.alert = alert;
    return host;
  }
}

/**
 * Announce `text` to screen readers through the document's live region (polite by default). The
 * region is created at the first accepted call. A blank or non-string text, or a missing document,
 * does nothing. `doc` exists for tests and iframes.
 */
export function announce(
  text: string,
  options?: AnnounceOptions,
  doc: Document | undefined = globalThis.document,
): void {
  if (!doc || typeof text !== 'string') return;
  const trimmed = text.trim();
  if (trimmed === '') return;
  const registry = registryOf(doc);
  let announcer = registry[LIVE_ANNOUNCER_KEY];
  if (!isRegistered(announcer)) {
    announcer = new DocumentAnnouncer(doc);
    registry[LIVE_ANNOUNCER_KEY] = announcer;
  }
  (announcer as Registered).announce(trimmed, options);
}

/**
 * Drops a pending (not yet written) text with this key from both queues. A text that was already
 * written is not affected. A blank or non-string key, a missing document or announcer, and a
 * registry object without a `cancel` function (another bundle) do nothing. It never creates the
 * announcer.
 */
export function cancelAnnouncement(
  key: string,
  doc: Document | undefined = globalThis.document,
): void {
  if (!doc || typeof key !== 'string' || key === '') return;
  const announcer = registryOf(doc)[LIVE_ANNOUNCER_KEY];
  if (isRegistered(announcer) && typeof announcer.cancel === 'function') announcer.cancel(key);
}

/**
 * Drops every pending text, clears every timer, removes the host and deletes the registry entry.
 * The next `announce()` starts fresh. Specs call it in `afterEach`; no component calls it.
 */
export function disposeAnnouncer(doc: Document | undefined = globalThis.document): void {
  if (!doc) return;
  const registry = registryOf(doc);
  const announcer = registry[LIVE_ANNOUNCER_KEY];
  if (isRegistered(announcer) && typeof (announcer as Registered).dispose === 'function') {
    (announcer as Registered).dispose();
  }
  delete registry[LIVE_ANNOUNCER_KEY];
}
