import { TABLE_SORT_DIRECTION, type TableSortDirection } from '../au-table.constants';

export interface SortState {
  key: string | undefined;
  direction: TableSortDirection;
}

/**
 * The state after a user activates the header of `key` (spec TB-D5): a different column starts
 * ascending, the same column flips its direction. There is no unsorted third state. Pure: the
 * result is a new object and the input is not changed.
 */
export function nextSort(current: SortState, key: string): SortState {
  if (current.key === key) {
    return {
      key,
      direction:
        current.direction === TABLE_SORT_DIRECTION.ascending
          ? TABLE_SORT_DIRECTION.descending
          : TABLE_SORT_DIRECTION.ascending,
    };
  }
  return { key, direction: TABLE_SORT_DIRECTION.ascending };
}
