import { describe, expect, it } from 'vitest';
import { isPlainObject } from '../../src/integrations/basics';

describe('Given the Aurora Basics integration', () => {
  it('When a plain object is inspected, Then it accepts ordinary and null-prototype dictionaries', () => {
    expect(isPlainObject({ enabled: true })).toBe(true);
    expect(isPlainObject(Object.create(null))).toBe(true);
  });

  it('When non-dictionaries are inspected, Then arrays, class instances and built-ins are rejected', () => {
    class CustomValue {
      readonly value = true;
    }
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(new CustomValue())).toBe(false);
    expect(isPlainObject(new Date())).toBe(false);
    expect(isPlainObject(null)).toBe(false);
    expect(isPlainObject('value')).toBe(false);
  });
});
