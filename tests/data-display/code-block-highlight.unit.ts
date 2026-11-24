import { describe, expect, it } from 'vitest';
import { toHighlightedLines } from '../../src/components/data-display/au-code-block/internal/highlight-result';

describe('Given toHighlightedLines (spec phase5-step6-code-block, section 3.2)', () => {
  it('AC-6.CBU4 When tokens span lines and carry scopes, Then they are split into lines of segments', () => {
    const outcome = toHighlightedLines(
      [{ text: 'a\nb', scope: 'keyword' }, { text: '' }, { text: 'c', scope: 'Key.Word' }],
      'a\nbc',
    );
    expect(outcome).toEqual({
      ok: true,
      lines: [[{ text: 'a', scope: 'keyword' }], [{ text: 'b', scope: 'keyword' }, { text: 'c' }]],
    });
  });

  it('AC-6.CBU4 When a scope is valid, Then it is kept, and when it is not, Then it is removed', () => {
    const scoped = (scope: unknown) => {
      const outcome = toHighlightedLines([{ text: 'x', scope }], 'x');
      if (!outcome.ok) throw new Error(`rejected: ${outcome.reason}`);
      return outcome.lines[0]?.[0];
    };
    expect(scoped('class-name')).toEqual({ text: 'x', scope: 'class-name' });
    expect(scoped('a1')).toEqual({ text: 'x', scope: 'a1' });
    for (const bad of ['', '1a', 'key word', 'a'.repeat(33), 7, {}]) {
      expect(scoped(bad)).toEqual({ text: 'x' });
      expect(scoped(bad)?.scope).toBeUndefined();
    }
    expect(scoped('a'.repeat(32))).toEqual({ text: 'x', scope: 'a'.repeat(32) });
  });

  it('AC-6.CBU4 When a token has no scope or an invalid one, Then the segments differ only by an own scope key', () => {
    const own = (scope: unknown): boolean => {
      const outcome = toHighlightedLines(
        scope === 'absent' ? [{ text: 'x' }] : [{ text: 'x', scope }],
        'x',
      );
      if (!outcome.ok) throw new Error(`rejected: ${outcome.reason}`);
      return Object.prototype.hasOwnProperty.call(outcome.lines[0]?.[0], 'scope');
    };
    // No scope at all (absent, undefined or null) is a plain text segment.
    for (const none of ['absent', undefined, null]) expect(own(none)).toBe(false);
    // A scope that was given but is invalid keeps the token element, with part "token" only.
    for (const bad of ['', 'Key.Word', 7, {}]) expect(own(bad)).toBe(true);
  });

  it('AC-6.CBU4 When a line has no tokens, Then it is an empty line in the result', () => {
    expect(toHighlightedLines([{ text: 'a\n\nb' }], 'a\n\nb')).toEqual({
      ok: true,
      lines: [[{ text: 'a' }], [], [{ text: 'b' }]],
    });
  });

  it('AC-6.CBU5 When the highlighter declined, Then the reason is none', () => {
    expect(toHighlightedLines(null, 'ab')).toEqual({ ok: false, reason: 'none' });
    expect(toHighlightedLines(undefined, 'ab')).toEqual({ ok: false, reason: 'none' });
  });

  it('AC-6.CBU5 When the result is not an array, Then the reason is not-array', () => {
    expect(toHighlightedLines('ab', 'ab')).toEqual({ ok: false, reason: 'not-array' });
    expect(toHighlightedLines({}, 'ab')).toEqual({ ok: false, reason: 'not-array' });
  });

  it('AC-6.CBU5 When an item is not a token, Then the reason is invalid-token', () => {
    expect(toHighlightedLines([{ text: 'a' }, 'b'], 'ab')).toEqual({
      ok: false,
      reason: 'invalid-token',
    });
    expect(toHighlightedLines([{ text: 'a' }, { text: 2 }], 'ab')).toEqual({
      ok: false,
      reason: 'invalid-token',
    });
  });

  it('AC-6.CBU5 When the joined text differs from the code, Then the reason is mismatch', () => {
    for (const tokens of [[{ text: 'a' }], [{ text: 'abc' }], [{ text: 'b' }, { text: 'a' }]]) {
      expect(toHighlightedLines(tokens, 'ab')).toEqual({ ok: false, reason: 'mismatch' });
    }
  });

  it('AC-6.CBU5 When a token text looks like markup and matches the code, Then it is accepted as text', () => {
    const markup = '<img src=x onerror=alert(1)>';
    expect(toHighlightedLines([{ text: markup }], markup)).toEqual({
      ok: true,
      lines: [[{ text: markup }]],
    });
  });
});
