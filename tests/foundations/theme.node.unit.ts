// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { applyTheme, readTheme, restoreTheme } from '../../src/foundations/themes/theme';

describe('Given no document (SSR)', () => {
  it('AC-7.THU4 When the module is imported and readTheme runs, Then nothing throws and the state is system', () => {
    expect(typeof document).toBe('undefined');
    expect(readTheme()).toEqual({ theme: 'system', colorScheme: null });
  });

  it('AC-7.THU4 When applyTheme and restoreTheme run without a document, Then they do not throw and return the system state', () => {
    expect(applyTheme({ theme: 'glass', colorScheme: 'dark' }, { storageKey: 'k' })).toEqual({
      theme: 'system',
      colorScheme: null,
    });
    expect(restoreTheme({ storageKey: 'k' })).toEqual({ theme: 'system', colorScheme: null });
  });
});
