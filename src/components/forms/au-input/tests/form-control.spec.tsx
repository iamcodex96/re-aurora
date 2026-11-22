import { describe, expect, h, it, render } from '@stencil/vitest';
import { dispatchHostChange } from '../../../../shared/form-control';

describe('Given the shared form-control host events', () => {
  it('AC-2.12 When dispatchHostChange(host) runs, Then one composed bubbling change event fires with the host as target', async () => {
    const { root } = await render(h('au-input', {}));
    const events: Event[] = [];
    root.addEventListener('change', (event) => events.push(event));

    dispatchHostChange(root);

    expect(events).toHaveLength(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.target).toBe(root);
  });
});
