import { describe, expect, h, it, render } from '@stencil/vitest';
import { dispatchItemUpdate, ITEM_UPDATE_EVENT } from '../../../../shared/roving-focus';

describe('Given the shared roving-focus item-update event', () => {
  it('AC-2.F12 When dispatchItemUpdate(host) runs, Then one non-composed bubbling au-item-update reaches the parent with the host as target', async () => {
    const { root } = await render(h('au-input', {}));
    const parent = root.ownerDocument.createElement('div');
    root.parentNode?.insertBefore(parent, root);
    parent.appendChild(root);
    const events: Event[] = [];
    parent.addEventListener(ITEM_UPDATE_EVENT, (event) => events.push(event));

    dispatchItemUpdate(root);

    expect(ITEM_UPDATE_EVENT).toBe('au-item-update');
    expect(events).toHaveLength(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(false);
    expect(events[0]?.cancelable).toBe(false);
    expect(events[0]?.target).toBe(root);
  });
});
