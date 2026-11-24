import type { ChipRemoveReason } from './au-chip.constants';

export type { ChipRemoveReason, ChipSize, ChipVariant } from './au-chip.constants';

/** `detail` of `au-chip-change`: the new value of `selected`. */
export interface AuChipChangeDetail {
  selected: boolean;
}

/** `detail` of `au-before-remove`. */
export interface AuChipBeforeRemoveDetail {
  reason: ChipRemoveReason;
}
