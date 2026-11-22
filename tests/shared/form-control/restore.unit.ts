import { describe, expect, it } from 'vitest';
import { restoredText } from '../../../src/shared/form-control';

describe('Given restoredText', () => {
  it('AC-2.5 When the state is a string, Then it returns that string', () => {
    expect(restoredText('saved')).toBe('saved');
    expect(restoredText('')).toBe('');
  });

  it('AC-2.5 When the state is a File, FormData or null, Then it returns undefined', () => {
    expect(restoredText(new File(['x'], 'x.txt'))).toBeUndefined();
    expect(restoredText(new FormData())).toBeUndefined();
    expect(restoredText(null)).toBeUndefined();
  });
});
