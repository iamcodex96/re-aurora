// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { normalizeIconSlug } from '../../src/foundations/icons/icon-slug';

/** Spec: docs/specs/phase5-step8-foundations.md, section 8 (IC-D1): a syntax check, no name list. */
describe('Given normalizeIconSlug (IC-D1)', () => {
  it('AC-8.IC3 When a Lucide slug, an outline: name or a legacy alias is given, Then the canonical slug is returned without a name list', () => {
    expect(normalizeIconSlug('play')).toBe('play');
    expect(normalizeIconSlug('outline:play')).toBe('play');
    expect(normalizeIconSlug('home')).toBe('house');
    expect(normalizeIconSlug('outline:close')).toBe('x');
    expect(normalizeIconSlug('warning')).toBe('triangle-alert');
    expect(normalizeIconSlug('circle-check')).toBe('circle-check');
  });

  it('AC-8.IC3 When the value is not a lowercase kebab-case slug, Then it returns undefined', () => {
    for (const value of [
      '',
      'Play',
      'play_',
      '-play',
      'play-',
      'a--b',
      'custom:demo',
      'filled:x',
      'a b',
    ])
      expect(normalizeIconSlug(value), value).toBeUndefined();
    expect(normalizeIconSlug(undefined)).toBeUndefined();
    expect(normalizeIconSlug(7 as never)).toBeUndefined();
  });
});
