/**
 * The public surface of the document announcer, published as `@re-code/aurora/announcer` (spec
 * phase5-step8-foundations, AN-D4). `disposeAnnouncer`, `AnnounceQueue` and the timings stay
 * internal: disposal is test-only.
 */
export { ANNOUNCE_POLITENESS, announce, cancelAnnouncement } from './live-announcer';
export type { AnnounceOptions, AnnouncePoliteness } from './live-announcer';
