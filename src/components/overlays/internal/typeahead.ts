export interface TypeaheadInput {
  /** The item labels in DOM order. Disabled items are not removed (MN-D9). */
  labels: readonly string[];
  /** Index of the focused item, -1 when none. */
  current: number;
  /** The characters typed since the buffer was last reset. */
  buffer: string;
}

const normalize = (value: string): string => value.trim().toLocaleLowerCase();

/** True for a buffer that repeats one character, such as `dd`. It cycles through that character's matches. */
const isRepeated = (buffer: string): boolean =>
  buffer.length > 1 && [...buffer].every((character) => character === buffer[0]);

/**
 * Index of the item the typed buffer selects (MN-D6), or `null` when no label starts with it.
 *
 * A single character, or one repeated character, searches from the item after `current` and wraps,
 * so pressing it again cycles through the matches. A longer buffer searches from `current` itself,
 * so focus stays on an item that still matches while the user keeps typing. Labels are trimmed and
 * compared with `toLocaleLowerCase`.
 */
export function typeaheadIndex({ labels, current, buffer }: TypeaheadInput): number | null {
  const count = labels.length;
  if (count === 0 || buffer.length === 0) return null;

  const repeated = isRepeated(buffer);
  const needle = normalize(repeated ? buffer.slice(0, 1) : buffer);
  if (needle.length === 0) return null;

  const cycles = buffer.length === 1 || repeated;
  const start = cycles ? current + 1 : Math.max(current, 0);
  for (let offset = 0; offset < count; offset += 1) {
    const index = (((start + offset) % count) + count) % count;
    if (normalize(labels[index] ?? '').startsWith(needle)) return index;
  }
  return null;
}
