/**
 * The toast region's announcer is the shared announce procedure (R10), moved to
 * `src/shared/live-announcer/announce-queue.ts` (spec phase5-step6-foundations, F7).
 */
export { AnnounceQueue as ToastAnnouncer } from '../../../shared/live-announcer/announce-queue';
