// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { nextSort } from '../../src/components/data-display/au-table/internal/sort';

describe('Given nextSort (spec phase5-step9-table, TB-D5)', () => {
  it('AC-9.TBU1 When no column is sorted, Then the activated column is ascending', () => {
    expect(nextSort({ key: undefined, direction: 'ascending' }, 'a')).toEqual({
      key: 'a',
      direction: 'ascending',
    });
    // The stored direction of an unsorted table does not leak into the new column.
    expect(nextSort({ key: undefined, direction: 'descending' }, 'a')).toEqual({
      key: 'a',
      direction: 'ascending',
    });
  });

  it('AC-9.TBU1 When the same column is activated, Then the direction flips both ways', () => {
    expect(nextSort({ key: 'a', direction: 'ascending' }, 'a')).toEqual({
      key: 'a',
      direction: 'descending',
    });
    expect(nextSort({ key: 'a', direction: 'descending' }, 'a')).toEqual({
      key: 'a',
      direction: 'ascending',
    });
  });

  it('AC-9.TBU1 When a different column is activated, Then it starts ascending, whatever the direction was', () => {
    expect(nextSort({ key: 'a', direction: 'descending' }, 'b')).toEqual({
      key: 'b',
      direction: 'ascending',
    });
    expect(nextSort({ key: 'a', direction: 'ascending' }, 'b')).toEqual({
      key: 'b',
      direction: 'ascending',
    });
  });

  it('AC-9.TBU1 When called, Then the result is a new object and the input is not mutated', () => {
    const current = { key: 'a', direction: 'ascending' as const };
    const result = nextSort(current, 'a');
    expect(result).not.toBe(current);
    expect(current).toEqual({ key: 'a', direction: 'ascending' });
  });
});
