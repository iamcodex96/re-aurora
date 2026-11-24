/**
 * Shared by `au-accordion` and `au-accordion-item` (spec phase5-step6-accordion, D12). A component
 * never imports another component's files, so what both need lives here, as
 * `navigation/internal/reveal.ts` does for the navigation domain. Literals only.
 */

export const ACCORDION_MODE = {
  multiple: 'multiple',
  single: 'single',
} as const;

export const ACCORDION_DEFAULT_HEADING_LEVEL = 3;

export type AccordionMode = (typeof ACCORDION_MODE)[keyof typeof ACCORDION_MODE];
export type AccordionHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** `detail` of `au-toggle`: the new value of `open`. */
export interface AuToggleDetail {
  open: boolean;
}

const modes = new Set<string>(Object.values(ACCORDION_MODE));

export const isAccordionMode = (value: unknown): value is AccordionMode =>
  typeof value === 'string' && modes.has(value);

/**
 * The heading level to render: an integer 1 to 6 or its numeric string. An unset value (`null` or
 * `undefined`) is the default and is valid; anything else renders the default and is invalid, so the
 * caller can warn once.
 */
export function normalizeHeadingLevel(value: unknown): {
  level: AccordionHeadingLevel;
  valid: boolean;
} {
  const fallback = ACCORDION_DEFAULT_HEADING_LEVEL as AccordionHeadingLevel;
  if (value === undefined || value === null) return { level: fallback, valid: true };
  const candidate =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^[1-6]$/.test(value)
        ? Number(value)
        : Number.NaN;
  if (Number.isInteger(candidate) && candidate >= 1 && candidate <= 6) {
    return { level: candidate as AccordionHeadingLevel, valid: true };
  }
  return { level: fallback, valid: false };
}
