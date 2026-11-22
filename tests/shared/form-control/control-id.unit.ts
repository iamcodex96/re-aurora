import { describe, expect, it } from 'vitest';
import { controlDescriptionIds, createControlId } from '../../../src/shared/form-control';

describe('Given createControlId', () => {
  it('AC-2.1 When called twice with the same prefix, Then both IDs match aurora-<prefix>-<n> and differ', () => {
    const first = createControlId('input');
    const second = createControlId('input');
    expect(first).toMatch(/^aurora-input-\d+$/);
    expect(second).toMatch(/^aurora-input-\d+$/);
    expect(first).not.toBe(second);
  });

  it('AC-2.1 When called with different prefixes, Then each prefix keeps its own sequence', () => {
    const textarea = createControlId('textarea');
    expect(textarea).toBe('aurora-textarea-1');
    expect(createControlId('textarea')).toBe('aurora-textarea-2');
  });

  it('AC-2.1 When describing an ID, Then hint and error IDs derive from it', () => {
    expect(controlDescriptionIds('aurora-input-7')).toEqual({
      hint: 'aurora-input-7-hint',
      error: 'aurora-input-7-error',
    });
  });
});
