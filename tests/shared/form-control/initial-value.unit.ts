import { describe, expect, it } from 'vitest';
import { resolveInitialValue } from '../../../src/shared/form-control';

const host = (hasValueAttribute: boolean) => ({ hasAttribute: () => hasValueAttribute });

describe('Given resolveInitialValue', () => {
  it('AC-2.4 When there is no value attribute, value is empty and a default exists, Then the default wins', () => {
    expect(resolveInitialValue(host(false), '', 'fallback')).toBe('fallback');
  });

  it('AC-2.4 When the host has the value attribute, Then value is kept even when empty', () => {
    expect(resolveInitialValue(host(true), '', 'fallback')).toBe('');
  });

  it('AC-2.4 When value is non-empty, Then value is kept', () => {
    expect(resolveInitialValue(host(false), 'typed', 'fallback')).toBe('typed');
  });

  it('AC-2.4 When no default is defined, Then value is returned', () => {
    expect(resolveInitialValue(host(false), '', undefined)).toBe('');
  });
});
