/**
 * Announcement timing of the region (R10). The values live in `src/shared/live-announcer/` and are
 * re-exported here under their toast names (spec phase5-step6-foundations, F7).
 */
export {
  ANNOUNCE_CLEAR as TOAST_ANNOUNCE_CLEAR,
  ANNOUNCE_GAP as TOAST_ANNOUNCE_GAP,
  ANNOUNCE_INTERVAL as TOAST_ANNOUNCE_INTERVAL,
  ANNOUNCE_SETTLE as TOAST_ANNOUNCE_SETTLE,
} from '../../../shared/live-announcer/announce-timing';
