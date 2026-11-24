import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseHighlightLines } from '../../src/components/data-display/au-code-block/internal/highlight-lines';

const sorted = (lines: ReadonlySet<number>): number[] => [...lines].sort((a, b) => a - b);

describe('Given parseHighlightLines (spec phase5-step6-code-block, section 3.3)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('AC-6.CBU3 When the value is a valid list of numbers and ranges, Then those lines are returned', () => {
    const result = parseHighlightLines('1,3-5', 10);
    expect(sorted(result.lines)).toEqual([1, 3, 4, 5]);
    expect(result.invalid).toEqual([]);
    expect(sorted(parseHighlightLines(' 2 , 4 - 4 ', 10).lines)).toEqual([2, 4]);
  });

  it('AC-6.CBU3 When items are empty, Then they are ignored silently', () => {
    const result = parseHighlightLines('1,,3,', 10);
    expect(sorted(result.lines)).toEqual([1, 3]);
    expect(result.invalid).toEqual([]);
  });

  it('AC-6.CBU3 When items are malformed, Then they are listed as invalid and ignored', () => {
    const result = parseHighlightLines('0,-1,a,1.5,5-3,2-,7', 10);
    expect(sorted(result.lines)).toEqual([7]);
    expect(result.invalid).toEqual(['0', '-1', 'a', '1.5', '5-3', '2-']);
  });

  it('AC-6.CBU3 When numbers exceed the line count, Then they are ignored silently and ranges are clamped', () => {
    const result = parseHighlightLines('9-12,40', 10);
    expect(sorted(result.lines)).toEqual([9, 10]);
    expect(result.invalid).toEqual([]);
  });

  it('AC-6.CBU3 When the value is blank or not a string, Then the set is empty', () => {
    for (const value of ['', '  ', undefined, 42]) {
      const result = parseHighlightLines(value, 10);
      expect(result.lines.size).toBe(0);
      expect(result.invalid).toEqual([]);
    }
  });

  it('AC-6.CBU3 When a range is huge, Then it is clamped before expansion and costs at most lineCount steps', () => {
    const add = vi.spyOn(Set.prototype, 'add');
    const result = parseHighlightLines('1-1000000000', 10);
    const calls = add.mock.calls.length;
    add.mockRestore();
    expect(sorted(result.lines)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThanOrEqual(10);
  });
});
