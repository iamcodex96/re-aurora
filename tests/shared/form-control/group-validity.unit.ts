import { describe, expect, it } from 'vitest';
import { requiredSelectionFlags } from '../../../src/shared/form-control';

describe('Given requiredSelectionFlags', () => {
  it('AC-2.H1 When required and there is no value, Then valueMissing is true', () => {
    expect(requiredSelectionFlags(true, false)).toEqual({ valueMissing: true });
  });

  it('AC-2.H1 When not required or a value exists, Then valueMissing is false', () => {
    expect(requiredSelectionFlags(true, true)).toEqual({ valueMissing: false });
    expect(requiredSelectionFlags(false, false)).toEqual({ valueMissing: false });
    expect(requiredSelectionFlags(false, true)).toEqual({ valueMissing: false });
  });
});
