/** A token scope is used (as `token-<scope>`) only when it matches this pattern (spec D6). */
const CODE_TOKEN_SCOPE_PATTERN = /^[a-z][a-z0-9-]{0,31}$/;

/**
 * A run of text on one line. `scope` is the token scope. An own `scope` key means "render a token
 * element": its value is the validated scope, or `undefined` when the highlighter gave a scope that
 * fails the pattern (the element then has part `token` only). No key means plain text.
 */
export interface LineSegment {
  text: string;
  scope?: string | undefined;
}

export type HighlightFailure = 'none' | 'not-array' | 'invalid-token' | 'mismatch';

export type HighlightOutcome =
  { ok: true; lines: LineSegment[][] } | { ok: false; reason: HighlightFailure };

/**
 * Validates a highlighter result against the code it was asked about and splits it into lines
 * (spec section 3.2, step 6). `reason: 'none'` is the highlighter declining (not a failure). Token
 * text is only ever kept as a string; scopes that fail D6 make that token unscoped.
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
    if (typeof scope === 'string' && CODE_TOKEN_SCOPE_PATTERN.test(scope)) {
      tokens.push({ text, scope });
    } else if (scope === undefined || scope === null) {
      tokens.push({ text });
    } else {
      tokens.push({ text, scope: undefined });
    }
  }
  if (joined !== code) return { ok: false, reason: 'mismatch' };

  const lines: LineSegment[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part === '') return;
      (lines[lines.length - 1] as LineSegment[]).push(
        'scope' in token ? { text: part, scope: token.scope } : { text: part },
      );
    });
  }
  return { ok: true, lines };
}
