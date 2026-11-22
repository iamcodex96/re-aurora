/** Joins ID references for `aria-describedby`, skipping undefined entries. */
export function joinIdRefs(...ids: Array<string | undefined>): string | undefined {
  const defined = ids.filter((id): id is string => Boolean(id));
  return defined.length > 0 ? defined.join(' ') : undefined;
}
