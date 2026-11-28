/** A token scope is used (as `token-<scope>`) only when it matches this pattern (spec D6). */
const CODE_TOKEN_SCOPE_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;

/**
 * A run of text on one line. `scope` is the validated token scope: a segment with a `scope` renders
 * a token element, and a segment without one (an absent or an invalid scope alike) is plain text.
 */
export interface LineSegment {
  text: string;
  scope?: string;
}

export type HighlightFailure = 'none' | 'not-array' | 'invalid-token' | 'mismatch';

export type HighlightOutcome =
  { ok: true; lines: LineSegment[][] } | { ok: false; reason: HighlightFailure };

/**
 * Validates a highlighter result against the code it was asked about and splits it into lines
 * (spec section 3.2, step 6). `reason: 'none'` is the highlighter declining (not a failure). Token
 * text is only ever kept as a string; a scope that fails D6 is dropped, like an absent one.
 */
export function toHighlightedLines(result: unknown, code: string): HighlightOutcome {
  if (result === null || result === undefined) return { ok: false, reason: 'none' };
  if (!Array.isArray(result)) return { ok: false, reason: 'not-array' };
  const tokens: LineSegment[] = [];
  let joined = '';
  for (const item of result as unknown[]) {
    if (typeof item !== 'object' || item === null) return { ok: false, reason: 'invalid-token' };
    const { text, scope } = item as { text?: unknown; scope?: unknown };
    if (typeof text !== 'string') return { ok: false, reason: 'invalid-token' };
    joined += text;
    if (text === '') continue;
    tokens.push(
      typeof scope === 'string' && CODE_TOKEN_SCOPE_PATTERN.test(scope)
        ? { text, scope }
        : { text },
    );
  }
  if (joined !== code) return { ok: false, reason: 'mismatch' };

  const lines: LineSegment[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part === '') return;
      (lines[lines.length - 1] as LineSegment[]).push(
        token.scope === undefined ? { text: part } : { text: part, scope: token.scope },
      );
    });
  }
  return { ok: true, lines };
}
