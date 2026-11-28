// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { deepActiveElement } from '../../../src/shared/focus/deep-active-element';
import { deepActiveElement as fromModalTarget } from '../../../src/shared/modal-target';

afterEach(() => {
  document.body.replaceChildren();
});

describe('Given the shared focus helper', () => {
  it('AC-8.FC1 When a button is focused inside an open shadow root nested in another, Then deepActiveElement(document) returns that button', () => {
    const outer = document.createElement('div');
    const outerRoot = outer.attachShadow({ mode: 'open' });
    const inner = document.createElement('div');
    outerRoot.append(inner);
    const innerRoot = inner.attachShadow({ mode: 'open' });
    const button = document.createElement('button');
    innerRoot.append(button);
    document.body.append(outer);
    button.focus();

    expect(deepActiveElement(document)).toBe(button);
  });

  it('AC-8.FC1 When focus is on body, Then deepActiveElement(document) returns body', () => {
    expect(document.activeElement).toBe(document.body);
    expect(deepActiveElement(document)).toBe(document.body);
  });

  it('AC-8.FC1 When it is read from shared/modal-target, Then it is the same function object', () => {
    expect(fromModalTarget).toBe(deepActiveElement);
  });
});
