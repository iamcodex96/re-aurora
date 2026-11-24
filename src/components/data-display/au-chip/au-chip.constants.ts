/** Size names written as literals: no import of `BADGE_*` or the generated constants (CH-D12). */
export const CHIP_SIZE = {
  small: 'small',
  medium: 'medium',
} as const;

export const CHIP_VARIANT = {
  soft: 'soft',
  outline: 'outline',
} as const;

/** Why a user removal started (the `reason` of `au-before-remove`). */
export const CHIP_REMOVE_REASON = {
  removeButton: 'remove-button',
  keyboard: 'keyboard',
} as const;

/** The visible-to-assistive-technology verb of the remove button's name. */
export const CHIP_DEFAULT_REMOVE_LABEL = 'Remove';

export type ChipSize = (typeof CHIP_SIZE)[keyof typeof CHIP_SIZE];
export type ChipVariant = (typeof CHIP_VARIANT)[keyof typeof CHIP_VARIANT];
export type ChipRemoveReason = (typeof CHIP_REMOVE_REASON)[keyof typeof CHIP_REMOVE_REASON];

const sizes = new Set<string>(Object.values(CHIP_SIZE));
const variants = new Set<string>(Object.values(CHIP_VARIANT));
const removeReasons = new Set<string>(Object.values(CHIP_REMOVE_REASON));

export const isChipSize = (value: unknown): value is ChipSize =>
  typeof value === 'string' && sizes.has(value);

export const isChipVariant = (value: unknown): value is ChipVariant =>
  typeof value === 'string' && variants.has(value);

export const isChipRemoveReason = (value: unknown): value is ChipRemoveReason =>
  typeof value === 'string' && removeReasons.has(value);

export type { AuChipBeforeRemoveDetail, AuChipChangeDetail } from './au-chip.types';
