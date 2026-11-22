import { describe, expect, it } from 'vitest';
import { omitUndefinedAttributes } from '../../../src/shared/form-control';

describe('Given omitUndefinedAttributes', () => {
  it('AC-2.3 When values include false, 0, empty string and null, Then only undefined entries are removed', () => {
    const result = omitUndefinedAttributes({ a: undefined, b: false, c: 0, d: '', e: null });
    expect(result).toEqual({ b: false, c: 0, d: '', e: null });
    expect('a' in result).toBe(false);
  });
});
