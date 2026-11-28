// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { cancelAnnouncement } from '../../../src/shared/live-announcer';

describe('Given no document (SSR)', () => {
  it('AC-8.AN6 When cancelAnnouncement is called, Then it does not throw', () => {
    expect(typeof document).toBe('undefined');
    expect(() => cancelAnnouncement('k')).not.toThrow();
    expect(() => cancelAnnouncement('')).not.toThrow();
  });
});
