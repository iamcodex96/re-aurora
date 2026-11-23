import { NEW_TAB_DEFAULT_LABEL, isNewTabTarget, resolveLinkRel } from './navigation';

export interface LinkStateInput {
  href: unknown;
  target: unknown;
  rel: unknown;
  newTabLabel: unknown;
  ariaLabel?: unknown;
  /** Disabled, loading or a disabled fieldset, as the caller defines it. */
  unavailable: boolean;
}

export interface LinkState {
  /** `href` is a string that trims to non-empty (Navigation API, rule 3). */
  isLink: boolean;
  /**
   * Attributes for the inner `<a>`.
   * - Available link: `{ href, target?, rel? }`, with `href` as written, `target` trimmed and
   *   omitted when blank, and `rel` from `resolveLinkRel`.
   * - Otherwise (unavailable, or `isLink` false): `{ role: 'link', 'aria-disabled': 'true' }`.
   */
  attributes: Record<string, string>;
  /** `isNewTabTarget(target)`, independent of availability (the indicator survives unavailability). */
  opensNewTab: boolean;
  /** The trimmed `newTabLabel`, or `NEW_TAB_DEFAULT_LABEL`, when `opensNewTab`. Null otherwise. */
  newTabText: string | null;
  /** The trimmed `ariaLabel` with the new-tab text appended when `opensNewTab`. Null when blank. */
  ariaLabel: string | null;
}

const trimmed = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/**
 * The one implementation of the link rules (Navigation API, rules 3 to 6) for every component that
 * renders a link: `au-button` in link mode, `au-nav-link` and `au-breadcrumb-item`. Pure and
 * DOM-free: the caller renders the result and logs any warning.
 */
export function resolveLinkState(input: LinkStateInput): LinkState {
  const isLink = typeof input.href === 'string' && input.href.trim() !== '';
  const opensNewTab = isNewTabTarget(input.target);
  const newTabText = opensNewTab ? trimmed(input.newTabLabel) || NEW_TAB_DEFAULT_LABEL : null;
  const label = trimmed(input.ariaLabel);
  const ariaLabel = label ? (newTabText ? `${label} ${newTabText}` : label) : null;

  let attributes: Record<string, string>;
  if (isLink && !input.unavailable) {
    const target = trimmed(input.target);
    const rel = resolveLinkRel(input.rel, input.target);
    attributes = {
      href: input.href as string,
      ...(target ? { target } : {}),
      ...(rel ? { rel } : {}),
    };
  } else {
    attributes = { role: 'link', 'aria-disabled': 'true' };
  }

  return { isLink, attributes, opensNewTab, newTabText, ariaLabel };
}

/** The three `d` values of the new-tab icon (24x24 viewBox) that every link component renders. */
export const NEW_TAB_ICON_PATHS = [
  'M15 3h6v6',
  'M10 14 21 3',
  'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
] as const satisfies readonly [string, string, string];
