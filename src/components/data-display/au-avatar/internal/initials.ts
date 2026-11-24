import { AVATAR_MAX_INITIALS } from '../au-avatar.constants';

const LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;

type SegmenterConstructor = new (
  locales?: string | string[],
  options?: { granularity: 'grapheme' },
) => { segment(input: string): Iterable<{ segment: string }> };

/**
 * The grapheme clusters of `text`. `Intl.Segmenter` is read at call time (not at module load), so an
 * engine without it, or a test that removes it, gets the code-point fallback.
 */
function graphemes(text: string): string[] {
  const Segmenter = (Intl as { Segmenter?: SegmenterConstructor }).Segmenter;
  if (typeof Segmenter === 'function') {
    return Array.from(
      new Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
      (part) => part.segment,
    );
  }
  return Array.from(text);
}

/** An explicit `initials` value: trimmed, at most `AVATAR_MAX_INITIALS` whole graphemes, case kept. */
export function normalizeInitials(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  if (text === '') return '';
  return graphemes(text).slice(0, AVATAR_MAX_INITIALS).join('');
}

/**
 * Initials from a name: the first grapheme of the first word, and of the last word when there are
 * two or more. Words whose first grapheme has no letter or number (emoji, punctuation) are skipped.
 */
export function deriveInitials(label: unknown): string {
  if (typeof label !== 'string') return '';
  const initials: string[] = [];
  for (const word of label.trim().split(/\s+/u)) {
    const first = graphemes(word)[0];
    if (first !== undefined && LETTER_OR_NUMBER.test(first)) initials.push(first);
  }
  const first = initials[0];
  if (first === undefined) return '';
  const last = initials.length > 1 ? initials[initials.length - 1] : undefined;
  return `${first}${last ?? ''}`.toUpperCase();
}
