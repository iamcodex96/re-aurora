/**
 * Side and alignment of a tooltip relative to its trigger. The same eight values as the popover's
 * placements (kept as an independent copy: a component never imports another component's files).
 * `start` and `end` are inline sides.
 */
export const TOOLTIP_PLACEMENT = {
  top: 'top',
  topStart: 'top-start',
  topEnd: 'top-end',
  bottom: 'bottom',
  bottomStart: 'bottom-start',
  bottomEnd: 'bottom-end',
  start: 'start',
  end: 'end',
} as const;

/** Plural alias follows the naming convention used by existing component APIs. */
export const TOOLTIP_PLACEMENTS = TOOLTIP_PLACEMENT;

export type TooltipPlacement = (typeof TOOLTIP_PLACEMENT)[keyof typeof TOOLTIP_PLACEMENT];

const placements = new Set<string>(Object.values(TOOLTIP_PLACEMENT));

export const isTooltipPlacement = (value: unknown): value is TooltipPlacement =>
  typeof value === 'string' && placements.has(value);
