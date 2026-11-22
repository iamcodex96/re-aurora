import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';
import { dispatchHostChange, dispatchHostInput } from '../../../../shared/form-control';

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

describe('Given the shared form-control host input event', () => {
  it('AC-2.H3 When dispatchHostInput(host) runs, Then one composed bubbling input event fires with the host as target', async () => {
    const { root } = await render(h('au-input', {}));
    const events: Event[] = [];
    root.addEventListener('input', (event) => events.push(event));

    dispatchHostInput(root);

    expect(events).toHaveLength(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.target).toBe(root);
  });
});

describe('Given au-input with a custom invalid state', () => {
  it('AC-3.5 When invalid-message is set and the native value is valid, Then setValidity receives it with customError and nothing is rendered', async () => {
    const { root } = await render(
      h('au-input', { invalid: true, 'invalid-message': 'Bitte prüfen.' }),
    );

    const [flags, message] = getTestInternals(root).setValidity.at(-1) ?? [];
    expect(message).toBe('Bitte prüfen.');
    expect((flags as { customError?: boolean }).customError).toBe(true);
    expect(root.shadowRoot?.textContent).not.toContain('Bitte prüfen.');
  });

  it('AC-3.6 When error and invalid-message are both set, Then the visible error is the recorded message', async () => {
    const { root } = await render(
      h('au-input', { invalid: true, error: 'Visible', 'invalid-message': 'Hidden' }),
    );

    const [, message] = getTestInternals(root).setValidity.at(-1) ?? [];
    expect(message).toBe('Visible');
  });
});
