import { describe, expect, it } from 'vitest';
import {
  DIVIDER_ALIGN,
  DIVIDER_INSET,
  DIVIDER_ORIENTATION,
  isDividerAlign,
  isDividerInset,
  isDividerOrientation,
} from '../../src/components/layout/au-divider/au-divider.constants';

const REJECTED: unknown[] = ['', 'Vertical', undefined, 1];

describe('Given the au-divider constants module (spec phase5-step6-divider-avatar, DV-D10)', () => {
  it('AC-6.DVU1 When read, Then DIVIDER_ORIENTATION is exactly horizontal and vertical, values equal keys', () => {
    expect(DIVIDER_ORIENTATION).toEqual({ horizontal: 'horizontal', vertical: 'vertical' });
    expect(Object.keys(DIVIDER_ORIENTATION)).toEqual(['horizontal', 'vertical']);
  });

  it('AC-6.DVU1 When read, Then DIVIDER_INSET is exactly start, end and both, values equal keys', () => {
    expect(DIVIDER_INSET).toEqual({ start: 'start', end: 'end', both: 'both' });
    expect(Object.keys(DIVIDER_INSET)).toEqual(['start', 'end', 'both']);
  });

  it('AC-6.DVU1 When read, Then DIVIDER_ALIGN is exactly start, center and end, values equal keys', () => {
    expect(DIVIDER_ALIGN).toEqual({ start: 'start', center: 'center', end: 'end' });
    expect(Object.keys(DIVIDER_ALIGN)).toEqual(['start', 'center', 'end']);
  });

  it('AC-6.DVU1 When isDividerOrientation reads values, Then it accepts every orientation and rejects the rest', () => {
    for (const value of Object.values(DIVIDER_ORIENTATION)) {
      expect(isDividerOrientation(value)).toBe(true);
    }
    for (const value of REJECTED) expect(isDividerOrientation(value)).toBe(false);
  });

  it('AC-6.DVU1 When isDividerInset reads values, Then it accepts every inset and rejects the rest', () => {
    for (const value of Object.values(DIVIDER_INSET)) expect(isDividerInset(value)).toBe(true);
    for (const value of REJECTED) expect(isDividerInset(value)).toBe(false);
  });

  it('AC-6.DVU1 When isDividerAlign reads values, Then it accepts every alignment and rejects the rest', () => {
    for (const value of Object.values(DIVIDER_ALIGN)) expect(isDividerAlign(value)).toBe(true);
    for (const value of REJECTED) expect(isDividerAlign(value)).toBe(false);
  });
});
