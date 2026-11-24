// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { announce, disposeAnnouncer } from '../../../src/shared/live-announcer';

describe('Given no document (SSR)', () => {
  it('AC-6.F22 When announce and disposeAnnouncer are called, Then neither throws', () => {
    expect(typeof document).toBe('undefined');
    expect(() => announce('x')).not.toThrow();
    expect(() => announce('x', { politeness: 'assertive', key: 'k' })).not.toThrow();
    expect(() => disposeAnnouncer()).not.toThrow();
  });
});
