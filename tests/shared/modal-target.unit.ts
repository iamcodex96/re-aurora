// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import {
  deepActiveElement,
  flatParent,
  isInFlatTree,
  resolveModalDialog,
} from '../../src/shared/modal-target';

afterEach(() => {
  document.body.replaceChildren();
});

describe('Given the shared modal-target helpers', () => {
  it('AC-6.F23 When a button inside an open shadow root is focused, Then deepActiveElement returns that button', () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const button = document.createElement('button');
    root.append(button);
    document.body.append(host);
    button.focus();

    expect(deepActiveElement(document)).toBe(button);
  });

  it('AC-6.F23 When an element is slotted into a shadow slot, Then flatParent is the slot and isInFlatTree sees the wrapper around it', () => {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    const wrapper = document.createElement('section');
    const slot = document.createElement('slot');
    wrapper.append(slot);
    root.append(wrapper);
    const slotted = document.createElement('span');
    host.append(slotted);
    document.body.append(host);
    // happy-dom has no slot assignment (`assignedSlot` is undefined), so this test supplies what a
    // browser reports for a light-DOM child of a host whose shadow root has a default slot.
    if (!('assignedSlot' in slotted)) {
      Object.defineProperty(slotted, 'assignedSlot', { configurable: true, get: () => slot });
    }

    expect(flatParent(slotted)).toBe(slot);
    expect(isInFlatTree(slotted, wrapper)).toBe(true);
    expect(isInFlatTree(slotted, document.createElement('section'))).toBe(false);
  });

  it('AC-6.F23 When the environment has no :modal support, Then resolveModalDialog returns undefined and does not throw', () => {
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    expect(() => resolveModalDialog(document)).not.toThrow();
    expect(resolveModalDialog(document)).toBeUndefined();
  });
});
