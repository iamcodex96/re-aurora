import { describe, expect, it } from 'vitest';
import { normalizeCode } from '../../src/components/data-display/au-code-block/internal/normalize-code';

describe('Given normalizeCode (spec phase5-step6-code-block, D3)', () => {
  it('AC-6.CBU1 When called without dedent, Then line endings become LF and edge blank lines are removed', () => {
    const source = '\r\n\n  a\r\n\r\n  b  \r  c\n \n';
    expect(normalizeCode(source, { dedent: false })).toBe('  a\n\n  b  \n  c');
  });

  it('AC-6.CBU1 When the input is not a string, Then the result is the empty string', () => {
    expect(normalizeCode(undefined, { dedent: false })).toBe('');
    expect(normalizeCode(null, { dedent: false })).toBe('');
    expect(normalizeCode(42, { dedent: false })).toBe('');
    expect(normalizeCode(undefined, { dedent: true })).toBe('');
  });

  it('AC-6.CBU1 When the input is only newlines, Then the result is the empty string', () => {
    expect(normalizeCode('\n\n', { dedent: false })).toBe('');
    expect(normalizeCode('\n\n', { dedent: true })).toBe('');
    expect(normalizeCode('  \r\n \t ', { dedent: true })).toBe('');
  });

  it('AC-6.CBU2 When dedent is on, Then the exact common leading-whitespace string is removed', () => {
    expect(normalizeCode('    a\n      b\n\n    c', { dedent: true })).toBe('a\n  b\n\nc');
    expect(normalizeCode('\t\tA\n\t B', { dedent: true })).toBe('\tA\n B');
    expect(normalizeCode('  a\n \n  b', { dedent: true })).toBe('a\n \nb');
    expect(normalizeCode('a\n  b', { dedent: true })).toBe('a\n  b');
  });

  it('AC-6.CBU2 When normalization runs twice, Then the result is unchanged (idempotent)', () => {
    const cases: Array<[string, { dedent: boolean }]> = [
      ['\r\n\n  a\r\n\r\n  b  \r  c\n \n', { dedent: false }],
      ['\n\n', { dedent: false }],
      ['    a\n      b\n\n    c', { dedent: true }],
      ['\t\tA\n\t B', { dedent: true }],
      ['  a\n \n  b', { dedent: true }],
      ['a\n  b', { dedent: true }],
    ];
    for (const [text, options] of cases) {
      const once = normalizeCode(text, options);
      expect(normalizeCode(once, options)).toBe(once);
    }
  });
});
