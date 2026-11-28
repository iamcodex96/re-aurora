/**
 * Test-only utilities for the document live-region announcer (spec phase5-step6-foundations,
 * section 3.2). They read the announcer through its open shadow root, so they work with any
 * document. They are never imported by runtime code and are not part of the package.
 */

const HOST_SELECTOR = '[data-aurora-live-announcer]';

export type AnnouncerPoliteness = 'polite' | 'assertive';

export interface AnnouncementRecord {
  text: string;
  politeness: AnnouncerPoliteness;
  /** The tag name (lower case) of the host's parent at the moment the text was written. */
  parent: string;
  /** `Date.now()` when the batch holding the text was delivered. Only with `{ timestamps: true }`. */
  at?: number;
}

/** The announcer host of `doc`, if one exists. */
export function announcerHost(doc: Document): HTMLElement | null {
  return doc.querySelector<HTMLElement>(HOST_SELECTOR);
}

/** The text of the `status` (polite) or `alert` (assertive) element, or `undefined` without a host. */
export function announcerText(doc: Document, politeness: AnnouncerPoliteness): string | undefined {
  const role = politeness === 'assertive' ? 'alert' : 'status';
  return (
    announcerHost(doc)?.shadowRoot?.querySelector(`[role="${role}"]`)?.textContent ?? undefined
  );
}

/**
 * Record every non-empty text the announcer writes, in order. A `MutationObserver` on the host's
 * shadow root reads the written text from the mutation records and the host's parent at delivery.
 * The host may not exist yet (it is created lazily), so a second observer waits for it.
 *
 * It is written without closures over module scope so that `recordAnnouncements.toString()` can be
 * injected into a browser page by the e2e helper.
 */
export function recordAnnouncements(
  doc: Document,
  options: { timestamps?: boolean } = {},
): {
  records: AnnouncementRecord[];
  stop(): void;
} {
  const records: AnnouncementRecord[] = [];
  const watched = new WeakSet<ShadowRoot>();
  const observers: MutationObserver[] = [];
  // A document from `createHTMLDocument` has no `defaultView`, so fall back to the global class.
  const ObserverClass: typeof MutationObserver =
    (doc.defaultView as unknown as { MutationObserver?: typeof MutationObserver } | null)
      ?.MutationObserver ?? MutationObserver;

  const watch = (): void => {
    const host = doc.querySelector<HTMLElement>('[data-aurora-live-announcer]');
    const root = host?.shadowRoot;
    if (!host || !root || watched.has(root)) return;
    watched.add(root);
    const observer = new ObserverClass((mutations) => {
      // Several writes can arrive in one batch, so the text comes from the mutation records.
      for (const mutation of mutations) {
        const element = (
          mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentNode
        ) as Element | null;
        const target = element?.closest?.('[role]') ?? null;
        if (!target) continue;
        const written =
          mutation.type === 'characterData'
            ? [mutation.target.textContent ?? '']
            : Array.from(mutation.addedNodes, (node) => node.textContent ?? '');
        for (const text of written) {
          if (text === '') continue;
          const record: AnnouncementRecord = {
            text,
            politeness: target.getAttribute('role') === 'alert' ? 'assertive' : 'polite',
            parent: host.parentElement?.tagName.toLowerCase() ?? '',
          };
          if (options.timestamps === true) record.at = Date.now();
          records.push(record);
        }
      }
    });
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    observers.push(observer);
  };

  const finder = new ObserverClass(watch);
  finder.observe(doc, { childList: true, subtree: true });
  observers.push(finder);
  watch();

  return {
    records,
    stop() {
      for (const observer of observers) observer.disconnect();
    },
  };
}
