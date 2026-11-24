import { describe, expect, it } from 'vitest';
import { isRemoveKey } from '../../src/components/data-display/au-chip/internal/remove-key';

describe('Given isRemoveKey (spec phase5-step6-chip, CH-D7)', () => {
  it('AC-6.CHU1 When the key is Delete or Backspace with no modifier, Then it is a remove key', () => {
    expect(isRemoveKey({ key: 'Delete' })).toBe(true);
    expect(isRemoveKey({ key: 'Backspace' })).toBe(true);
  });

  it('AC-6.CHU1 When Shift is held with Backspace, Then it is still a remove key', () => {
    expect(isRemoveKey({ key: 'Backspace', shiftKey: true })).toBe(true);
    expect(isRemoveKey({ key: 'Delete', shiftKey: true })).toBe(true);
  });

  it('AC-6.CHU1 When Alt, Ctrl or Meta is held, Then it is not a remove key', () => {
    for (const key of ['Delete', 'Backspace']) {
      expect(isRemoveKey({ key, altKey: true })).toBe(false);
      expect(isRemoveKey({ key, ctrlKey: true })).toBe(false);
      expect(isRemoveKey({ key, metaKey: true })).toBe(false);
    }
  });

  it('AC-6.CHU1 When the key repeats or the event is composing, Then it is not a remove key', () => {
    expect(isRemoveKey({ key: 'Backspace', repeat: true })).toBe(false);
    expect(isRemoveKey({ key: 'Delete', repeat: true })).toBe(false);
    expect(isRemoveKey({ key: 'Backspace', isComposing: true })).toBe(false);
    expect(isRemoveKey({ key: 'Delete', isComposing: true })).toBe(false);
  });

  it('AC-6.CHU1 When the key is any other key, Then it is not a remove key', () => {
    for (const key of ['Enter', ' ', 'Del', 'Escape', 'delete', 'backspace', '']) {
      expect(isRemoveKey({ key }), JSON.stringify(key)).toBe(false);
    }
  });
});
