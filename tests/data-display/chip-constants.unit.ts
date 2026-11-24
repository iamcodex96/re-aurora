import { describe, expect, it } from 'vitest';
import {
  CHIP_DEFAULT_REMOVE_LABEL,
  CHIP_REMOVE_REASON,
  CHIP_SIZE,
  CHIP_VARIANT,
  isChipRemoveReason,
  isChipSize,
  isChipVariant,
} from '../../src/components/data-display/au-chip/au-chip.constants';

const REJECTED: unknown[] = ['', 'Small', undefined];

describe('Given the au-chip constants module (spec phase5-step6-chip, CH-D14)', () => {
  it('AC-6.CHU2 When read, Then CHIP_SIZE is exactly small and medium', () => {
    expect(CHIP_SIZE).toEqual({ small: 'small', medium: 'medium' });
    expect(Object.keys(CHIP_SIZE)).toEqual(['small', 'medium']);
  });

  it('AC-6.CHU2 When read, Then CHIP_VARIANT is exactly soft and outline', () => {
    expect(CHIP_VARIANT).toEqual({ soft: 'soft', outline: 'outline' });
    expect(Object.keys(CHIP_VARIANT)).toEqual(['soft', 'outline']);
  });

  it('AC-6.CHU2 When read, Then CHIP_REMOVE_REASON is exactly removeButton and keyboard', () => {
    expect(CHIP_REMOVE_REASON).toEqual({ removeButton: 'remove-button', keyboard: 'keyboard' });
    expect(Object.keys(CHIP_REMOVE_REASON)).toEqual(['removeButton', 'keyboard']);
  });

  it('AC-6.CHU2 When read, Then the default remove label is Remove', () => {
    expect(CHIP_DEFAULT_REMOVE_LABEL).toBe('Remove');
  });

  it('AC-6.CHU2 When the guards read values, Then each accepts every value and rejects the rest', () => {
    for (const value of Object.values(CHIP_SIZE)) expect(isChipSize(value)).toBe(true);
    for (const value of Object.values(CHIP_VARIANT)) expect(isChipVariant(value)).toBe(true);
    for (const value of Object.values(CHIP_REMOVE_REASON)) {
      expect(isChipRemoveReason(value)).toBe(true);
    }
    for (const value of REJECTED) {
      expect(isChipSize(value)).toBe(false);
      expect(isChipVariant(value)).toBe(false);
      expect(isChipRemoveReason(value)).toBe(false);
    }
    expect(isChipSize('outline')).toBe(false);
    expect(isChipVariant('small')).toBe(false);
  });
});
