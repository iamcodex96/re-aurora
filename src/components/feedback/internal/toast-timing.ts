/**
 * Announcement timing of the region (R10). These are internal: the Phase 6 screen-reader review
 * may tune them without an API change (open question Q13).
 */

/** A text is written only after the region has been connected without interruption for this long. */
export const TOAST_ANNOUNCE_SETTLE = 250;

/** The announcer is set to `''` and, this long after, the text is written. */
export const TOAST_ANNOUNCE_GAP = 100;

/** The next text in the same announcer is written no earlier than this after the previous write. */
export const TOAST_ANNOUNCE_INTERVAL = 500;

/** A write is cleared this long after it happened, if no newer write replaced it. */
export const TOAST_ANNOUNCE_CLEAR = 7000;
