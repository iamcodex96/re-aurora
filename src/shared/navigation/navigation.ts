/** The `aria-current` tokens (WAI-ARIA 1.2). `false` is not a token: it means "not current". */
export const ARIA_CURRENT = {
  page: 'page',
  step: 'step',
  location: 'location',
  date: 'date',
  time: 'time',
  true: 'true',
} as const;

export type AriaCurrent = (typeof ARIA_CURRENT)[keyof typeof ARIA_CURRENT];

/** The localizable default of the visually hidden text for a link that opens a new tab. */
export const NEW_TAB_DEFAULT_LABEL = '(opens in a new tab)';

const ariaCurrentValues = new Set<string>(Object.values(ARIA_CURRENT));

/**
 * Trim and lowercase an `aria-current` value. `value` is null when it is unset, empty, `false` or
 * invalid; `invalid` is true only for the last case.
 */
export function normalizeAriaCurrent(value: unknown): {
  value: AriaCurrent | null;
  invalid: boolean;
} {
  if (value === undefined || value === null) return { value: null, invalid: false };
  if (typeof value !== 'string') return { value: null, invalid: true };
  const token = value.trim().toLowerCase();
  if (token === '' || token === 'false') return { value: null, invalid: false };
  return ariaCurrentValues.has(token)
    ? { value: token as AriaCurrent, invalid: false }
    : { value: null, invalid: true };
}

/** True when `target` trims and lowercases to `_blank`. */
export function isNewTabTarget(target: unknown): boolean {
  return typeof target === 'string' && target.trim().toLowerCase() === '_blank';
}

/**
 * The `rel` of a link: the consumer's tokens (split on whitespace, lowercased, deduplicated, in
 * first-seen order) plus `noopener` and `noreferrer` for a new tab. The union never removes a
 * consumer token; an explicit `opener` suppresses `noopener`. Null when the result is empty.
 */
export function resolveLinkRel(rel: unknown, target: unknown): string | null {
  const tokens: string[] = [];
  const add = (token: string): void => {
    if (!tokens.includes(token)) tokens.push(token);
  };
  if (typeof rel === 'string') {
    for (const token of rel.toLowerCase().split(/\s+/)) {
      if (token) add(token);
    }
  }
  if (isNewTabTarget(target)) {
    if (!tokens.includes('opener')) add('noopener');
    add('noreferrer');
  }
  return tokens.length > 0 ? tokens.join(' ') : null;
}
