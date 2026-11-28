import { describe, expect, it } from 'vitest';
import { splitterKeyValue } from '../../src/components/layout/internal/splitter';

const base = {
  value: 50,
  min: 10,
  max: 90,
  step: 5,
  orientation: 'horizontal' as const,
  rtl: false,
};

describe('Given splitterKeyValue (spec phase5-step7, SP-D4)', () => {
  it('AC-7.SPU1 When horizontal, Then ArrowRight adds a step and ArrowLeft takes one away', () => {
    expect(splitterKeyValue({ ...base, key: 'ArrowRight' })).toBe(55);
    expect(splitterKeyValue({ ...base, key: 'ArrowLeft' })).toBe(45);
  });

  it('AC-7.SPU1 When rtl, Then the horizontal arrows swap', () => {
    expect(splitterKeyValue({ ...base, key: 'ArrowRight', rtl: true })).toBe(45);
    expect(splitterKeyValue({ ...base, key: 'ArrowLeft', rtl: true })).toBe(55);
  });

  it('AC-7.SPU1 When horizontal, Then the vertical arrows are not handled', () => {
    expect(splitterKeyValue({ ...base, key: 'ArrowUp' })).toBeNull();
    expect(splitterKeyValue({ ...base, key: 'ArrowDown' })).toBeNull();
  });

  it('AC-7.SPU1 When vertical, Then ArrowDown adds a step, ArrowUp takes one away and the horizontal arrows are not handled', () => {
    const vertical = { ...base, orientation: 'vertical' as const };
    expect(splitterKeyValue({ ...vertical, key: 'ArrowDown' })).toBe(55);
    expect(splitterKeyValue({ ...vertical, key: 'ArrowUp' })).toBe(45);
    expect(splitterKeyValue({ ...vertical, key: 'ArrowLeft' })).toBeNull();
    expect(splitterKeyValue({ ...vertical, key: 'ArrowRight' })).toBeNull();
  });

  it('AC-7.SPU1 When vertical and rtl, Then the vertical arrows do not swap', () => {
    const vertical = { ...base, orientation: 'vertical' as const, rtl: true };
    expect(splitterKeyValue({ ...vertical, key: 'ArrowDown' })).toBe(55);
  });

  it('AC-7.SPU1 When Home or End, Then the value is min or max', () => {
    expect(splitterKeyValue({ ...base, key: 'Home' })).toBe(10);
    expect(splitterKeyValue({ ...base, key: 'End' })).toBe(90);
  });

  it('AC-7.SPU1 When a step would pass a limit, Then it stops at the limit', () => {
    expect(splitterKeyValue({ ...base, key: 'ArrowRight', value: 88 })).toBe(90);
    expect(splitterKeyValue({ ...base, key: 'ArrowLeft', value: 12 })).toBe(10);
    expect(splitterKeyValue({ ...base, key: 'ArrowRight', value: 90 })).toBe(90);
  });

  it('AC-7.SPU1 When the key is not a splitter key, Then it is null', () => {
    for (const key of ['Enter', 'a', 'Tab', 'PageUp', ' ']) {
      expect(splitterKeyValue({ ...base, key }), key).toBeNull();
    }
  });
});
