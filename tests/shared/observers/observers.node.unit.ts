// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  observeMedia,
  observeMutations,
  observeSize,
  observeVisibility,
} from '../../../src/shared/observers';

describe('Given no observation APIs (SSR, old engines)', () => {
  it('AC-8.OB5 When each function is called, Then it returns a function, does not throw and never calls back', () => {
    expect(typeof IntersectionObserver).toBe('undefined');
    expect(typeof ResizeObserver).toBe('undefined');
    expect(typeof MutationObserver).toBe('undefined');
    expect(typeof matchMedia).toBe('undefined');
    const cb = vi.fn();
    const target = {} as Element;
    const stops = [
      observeVisibility(target, cb, { rootMargin: '0px', signal: new AbortController().signal }),
      observeSize([target], cb, { box: 'border-box' }),
      observeMutations(target, cb, { childList: true }),
      observeMedia('(min-width: 40rem)', cb),
    ];
    for (const stop of stops) {
      expect(typeof stop).toBe('function');
      expect(() => stop()).not.toThrow();
    }
    expect(cb).not.toHaveBeenCalled();
  });

  it('AC-8.OB5 When the module is imported, Then it touches no global', async () => {
    const before = Object.getOwnPropertyNames(globalThis).sort();
    vi.resetModules();
    await import('../../../src/shared/observers');
    expect(Object.getOwnPropertyNames(globalThis).sort()).toEqual(before);
  });
});
