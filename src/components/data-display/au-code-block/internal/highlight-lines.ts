const ITEM = /^(\d+)(?:\s*-\s*(\d+))?$/;

/**
 * Parses the `highlight-lines` grammar (spec section 3.3): `N` and `N-M` items separated by commas,
 * 1-based over the normalized code. Empty items and numbers beyond `lineCount` are ignored
 * silently, anything else that does not parse is listed in `invalid`. A range is clamped to
 * `lineCount` before it is expanded.
 */
export function parseHighlightLines(
  value: unknown,
  lineCount: number,
): { lines: ReadonlySet<number>; invalid: string[] } {
  const lines = new Set<number>();
  const invalid: string[] = [];
  if (typeof value !== 'string' || value.trim() === '') return { lines, invalid };
  for (const raw of value.split(',')) {
    const item = raw.trim();
    if (item === '') continue;
    const match = ITEM.exec(item);
    const first = match ? Number(match[1]) : NaN;
    const last = match ? Number(match[2] ?? match[1]) : NaN;
    if (!match || first < 1 || first > last) {
      invalid.push(item);
      continue;
    }
    const to = Math.min(last, lineCount);
    for (let line = first; line <= to; line += 1) lines.add(line);
  }
  return { lines, invalid };
}
