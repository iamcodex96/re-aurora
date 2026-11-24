// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { copyText } from '../../../src/shared/clipboard/clipboard';

describe('Given no document (SSR)', () => {
  it('AC-6.F6 When copyText is awaited, Then it resolves to no-document and does not throw', async () => {
    expect(typeof document).toBe('undefined');
    await expect(copyText('x')).resolves.toEqual({
      ok: false,
      method: 'none',
      reason: 'no-document',
    });
  });
});
