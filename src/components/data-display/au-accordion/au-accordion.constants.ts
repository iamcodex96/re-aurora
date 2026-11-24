/**
 * The public constants of the accordion (`@re-code/aurora/data-display/au-accordion/constants`).
 * Literals only: this file is published as plain ESM, where a relative runtime import without a
 * file extension does not resolve in Node. The values are the same as in the shared
 * `../internal/accordion.ts` that both components use; a unit test pins them to each other.
 */
export const ACCORDION_MODE = {
  multiple: 'multiple',
  single: 'single',
} as const;

export const ACCORDION_DEFAULT_HEADING_LEVEL = 3;

export type { AccordionHeadingLevel, AccordionMode, AuToggleDetail } from '../internal/accordion';
