import { describe, expect, it } from 'vitest';
import { checkableFormValue, restoredChecked } from '../../../src/shared/form-control';

describe('Given checkableFormValue', () => {
  it('AC-5.U1 When checked with value "yes", Then it returns the value and the checked state', () => {
    expect(checkableFormValue(true, 'yes')).toEqual({ value: 'yes', state: 'checked' });
  });

  it('AC-5.U1 When checked with an empty value, Then the empty string is still submitted', () => {
    expect(checkableFormValue(true, '')).toEqual({ value: '', state: 'checked' });
  });

  it('AC-5.U2 When unchecked, Then it contributes nothing and the state is unchecked', () => {
    expect(checkableFormValue(false, 'yes')).toEqual({ value: null, state: 'unchecked' });
  });
});

describe('Given restoredChecked', () => {
  it('AC-5.U3 When the state is "checked" or "unchecked", Then it returns true or false', () => {
    expect(restoredChecked('checked')).toBe(true);
    expect(restoredChecked('unchecked')).toBe(false);
  });

  it('AC-5.U3 When the state is anything else, Then it returns undefined', () => {
    expect(restoredChecked('on')).toBeUndefined();
    expect(restoredChecked('')).toBeUndefined();
    expect(restoredChecked(null)).toBeUndefined();
    expect(restoredChecked(new File(['x'], 'x.txt'))).toBeUndefined();
    expect(restoredChecked(new FormData())).toBeUndefined();
  });
});
