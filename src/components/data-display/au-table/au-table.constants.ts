/** Literals only: no import from the foundations, so the `/constants` subpath stays standalone. */

/** Cell density: `small` is the compact density (Flux `compact`), `medium` the default (Flux `comfortable`). */
export const TABLE_SIZE = {
  small: 'small',
  medium: 'medium',
} as const;

export type TableSize = (typeof TABLE_SIZE)[keyof typeof TABLE_SIZE];

/** The two sort states of a column (there is no unsorted third state in v1). */
export const TABLE_SORT_DIRECTION = {
  ascending: 'ascending',
  descending: 'descending',
} as const;

export type TableSortDirection = (typeof TABLE_SORT_DIRECTION)[keyof typeof TABLE_SORT_DIRECTION];

/** Detail of the `au-sort` event: the new state, after the component wrote `sort-key` and `sort-direction`. */
export interface AuSortDetail {
  key: string;
  direction: TableSortDirection;
}

/** Consumer attribute on a `thead` `th` that makes the column sortable. Its value is the key. */
export const TABLE_SORT_ATTRIBUTE = 'data-table-sort';

/** Consumer attribute on a `th` or `td`: end-aligned, tabular numerals. */
export const TABLE_NUMERIC_ATTRIBUTE = 'data-table-numeric';

/** Name of the scroll region when there is neither a `label` nor a caption. */
export const TABLE_DEFAULT_LABEL = 'Table';

const sizes = new Set<string>(Object.values(TABLE_SIZE));
const directions = new Set<string>(Object.values(TABLE_SORT_DIRECTION));

export const isTableSize = (value: unknown): value is TableSize =>
  typeof value === 'string' && sizes.has(value);

export const isTableSortDirection = (value: unknown): value is TableSortDirection =>
  typeof value === 'string' && directions.has(value);
