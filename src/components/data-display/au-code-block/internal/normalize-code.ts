const isBlank = (line: string): boolean => line.trim() === '';

/** The longest string that every non-blank line starts with, taken from leading whitespace only. */
function commonIndent(lines: readonly string[]): string {
  let prefix: string | undefined;
  for (const line of lines) {
    if (isBlank(line)) continue;
    const indent = /^\s*/.exec(line)?.[0] ?? '';
    if (prefix === undefined) {
      prefix = indent;
      continue;
    }
    let length = 0;
    while (length < prefix.length && length < indent.length && prefix[length] === indent[length]) {
      length += 1;
    }
    prefix = prefix.slice(0, length);
    if (prefix === '') break;
  }
  return prefix ?? '';
}

/**
 * The one normalization of the code a block displays and copies (spec D3). CRLF and CR become LF,
 * whitespace-only lines are removed at both edges (so there is no trailing newline) and, with
 * `dedent`, the exact common leading-whitespace string of the non-blank lines is removed. Anything
 * that is not a string is `''`. It is idempotent.
 */
export function normalizeCode(text: unknown, options: { dedent: boolean }): string {
  if (typeof text !== 'string') return '';
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  let start = 0;
  let end = lines.length;
  while (start < end && isBlank(lines[start] as string)) start += 1;
  while (end > start && isBlank(lines[end - 1] as string)) end -= 1;
  const kept = lines.slice(start, end);
  if (!options.dedent) return kept.join('\n');
  const indent = commonIndent(kept);
  if (indent === '') return kept.join('\n');
  return kept
    .map((line) => (line.startsWith(indent) ? line.slice(indent.length) : line))
    .join('\n');
}
