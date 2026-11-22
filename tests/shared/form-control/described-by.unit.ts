import { describe, expect, it } from 'vitest';
import { joinIdRefs } from '../../../src/shared/form-control';

describe('Given joinIdRefs', () => {
  it('AC-2.2 When some IDs are undefined, Then the defined ones are joined by a space', () => {
    expect(joinIdRefs('a', undefined, 'b')).toBe('a b');
  });

  it('AC-2.2 When every ID is undefined, Then it returns undefined', () => {
    expect(joinIdRefs(undefined, undefined)).toBeUndefined();
    expect(joinIdRefs()).toBeUndefined();
  });
});
