import { TABLE_DEFAULT_LABEL } from '../au-table.constants';

/** A trimmed string with its whitespace runs collapsed; anything that is not a string is blank. */
const clean = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

/**
 * The name of the scroll region (spec TB-D9): the `label`, else the caption text, else `Table`.
 * `aria-labelledby` cannot reach the light-DOM caption from the shadow scroller, so the text is
 * resolved here.
 */
export function resolveScrollerLabel(input: { label?: unknown; captionText?: unknown }): string {
  return clean(input.label) || clean(input.captionText) || TABLE_DEFAULT_LABEL;
}
