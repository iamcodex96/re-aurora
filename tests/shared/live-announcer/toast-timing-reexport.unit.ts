import { describe, expect, it } from 'vitest';
import { ToastAnnouncer } from '../../../src/components/feedback/internal/toast-announcer';
import {
  TOAST_ANNOUNCE_CLEAR,
  TOAST_ANNOUNCE_GAP,
  TOAST_ANNOUNCE_INTERVAL,
  TOAST_ANNOUNCE_SETTLE,
} from '../../../src/components/feedback/internal/toast-timing';
import { AnnounceQueue } from '../../../src/shared/live-announcer/announce-queue';
import {
  ANNOUNCE_CLEAR,
  ANNOUNCE_GAP,
  ANNOUNCE_INTERVAL,
  ANNOUNCE_SETTLE,
} from '../../../src/shared/live-announcer/announce-timing';

describe('Given the toast announcer files that re-export the shared procedure', () => {
  it('AC-6.F17 When the toast timings are imported, Then they equal the shared timings (250, 100, 500, 7000)', () => {
    expect(TOAST_ANNOUNCE_SETTLE).toBe(ANNOUNCE_SETTLE);
    expect(TOAST_ANNOUNCE_GAP).toBe(ANNOUNCE_GAP);
    expect(TOAST_ANNOUNCE_INTERVAL).toBe(ANNOUNCE_INTERVAL);
    expect(TOAST_ANNOUNCE_CLEAR).toBe(ANNOUNCE_CLEAR);
    expect([ANNOUNCE_SETTLE, ANNOUNCE_GAP, ANNOUNCE_INTERVAL, ANNOUNCE_CLEAR]).toEqual([
      250, 100, 500, 7000,
    ]);
  });

  it('AC-6.F17 When ToastAnnouncer is imported, Then it is AnnounceQueue', () => {
    expect(ToastAnnouncer).toBe(AnnounceQueue);
  });
});
