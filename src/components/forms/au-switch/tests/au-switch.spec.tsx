import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type SwitchHost = HTMLElement & { checked: boolean; value: string };

function getNativeSwitch(root: HTMLElement): HTMLInputElement {
  const input = root.shadowRoot?.querySelector('input[type="checkbox"][role="switch"]');
  expect(input, 'au-switch must render a native role=switch checkbox in Shadow DOM').not.toBeNull();
  return input as HTMLInputElement;
}

function dispatchTargetEvent(target: HTMLElement, type: string, init: EventInit = {}): void {
  // Document.createEvent() resolves through the realm used by dispatchEvent (see docs/TESTING.md).
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, init));
}

describe('Given au-switch', () => {
  it('AC-6.1 When rendered with defaults, Then a native role=switch checkbox renders without aria-checked, the value is "on" and track and thumb are aria-hidden', async () => {
    const { root } = await render(h('au-switch', {}));
    const input = getNativeSwitch(root);

    expect(input).not.toHaveAttribute('aria-checked');
    expect(input.checked).toBe(false);
    expect((root as SwitchHost).value).toBe('on');
    expect(root.shadowRoot?.querySelector('[part="track"]')).toHaveAttribute('aria-hidden', 'true');
    expect(root.shadowRoot?.querySelector('[part="thumb"]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('AC-6.2 When checked, Then the native input is checked, the host reflects it and there is still no aria-checked', async () => {
    const { root } = await render(h('au-switch', { checked: true }));

    // happy-dom does not reflect the `checked` property to an attribute, so read the property.
    expect(getNativeSwitch(root).checked).toBe(true);
    expect(root).toHaveAttribute('checked');
    expect(getNativeSwitch(root)).not.toHaveAttribute('aria-checked');
  });

  it('AC-6.3 When an indeterminate attribute is set, Then it has no effect', async () => {
    const { root } = await render(h('au-switch', { indeterminate: true }));
    const input = getNativeSwitch(root);

    expect(input.indeterminate).toBe(false);
    expect(input).not.toHaveAttribute('aria-checked');
    expect(input.checked).toBe(false);
  });

  it('AC-6.4 When label is given without slotted content, Then the label text renders in the label wrapping the control', async () => {
    const { root } = await render(h('au-switch', { label: 'Alerts' }));

    expect(root.shadowRoot?.querySelector('[part="text"]')).toHaveTextContent('Alerts');
    expect(getNativeSwitch(root).closest('label')).toBe(root.shadowRoot?.querySelector('label'));
  });

  it('AC-6.4 When content is slotted, Then the default slot carries the label content', async () => {
    const { root } = await render(h('au-switch', { label: 'Fallback' }, 'Slotted label'));

    expect(root).toHaveTextContent('Slotted label');
    expect(root.shadowRoot?.querySelector('[part="text"] slot:not([name])')).not.toBeNull();
  });

  it('AC-6.4 When hint and error are given, Then aria-describedby and aria-invalid are set', async () => {
    const { root } = await render(
      h('au-switch', { label: 'Alerts', hint: 'Sent by email.', error: 'Required.' }),
    );
    const input = getNativeSwitch(root);
    const hint = root.shadowRoot?.querySelector('[part="hint"]');
    const error = root.shadowRoot?.querySelector('[part="error"]');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain(hint?.id ?? 'missing');
    expect(input.getAttribute('aria-describedby')).toContain(error?.id ?? 'missing');
    expect(error).toHaveAttribute('aria-live', 'polite');
  });

  it('AC-6.4 When no label but aria-label is given, Then it is forwarded; When a label exists, Then it is omitted', async () => {
    const withAriaLabel = await render(h('au-switch', { 'aria-label': 'Alerts' }));
    expect(getNativeSwitch(withAriaLabel.root)).toHaveAttribute('aria-label', 'Alerts');

    const withBoth = await render(h('au-switch', { label: 'Alerts', 'aria-label': 'Other' }));
    expect(getNativeSwitch(withBoth.root)).not.toHaveAttribute('aria-label');
  });

  it('AC-6.4 When disabled, Then the native input is disabled; When required, Then it is required', async () => {
    const { root, setProps } = await render(h('au-switch', { disabled: true }));
    expect(getNativeSwitch(root)).toHaveAttribute('disabled');
    expect(getNativeSwitch(root)).not.toHaveAttribute('required');

    await setProps({ disabled: false, required: true });
    expect(getNativeSwitch(root)).not.toHaveAttribute('disabled');
    expect(getNativeSwitch(root)).toHaveAttribute('required');
  });

  it('AC-6.5 When a native change follows the input being switched on, Then the host checked mirrors it and one composed change fires', async () => {
    const { root } = await render(h('au-switch', {}));
    const input = getNativeSwitch(root);
    const observed: Event[] = [];
    root.addEventListener('change', (event) => observed.push(event));

    input.checked = true;
    dispatchTargetEvent(input, 'change', { bubbles: true });

    expect((root as SwitchHost).checked).toBe(true);
    expect(observed).toHaveLength(1);
    expect(observed[0]?.target).toBe(root);
    expect(observed[0]?.bubbles).toBe(true);
    expect(observed[0]?.composed).toBe(true);
  });

  it('AC-6.5 When checked is toggled through setProps, Then setFormValue follows with the value and state', async () => {
    const { root, setProps } = await render(h('au-switch', {}));
    const lastFormValue = () => getTestInternals(root).setFormValue.at(-1);
    expect(lastFormValue()).toEqual([null, 'unchecked']);

    await setProps({ checked: true });
    expect(lastFormValue()).toEqual(['on', 'checked']);

    await setProps({ checked: false, value: 'yes' });
    expect(lastFormValue()).toEqual([null, 'unchecked']);

    await setProps({ checked: true });
    expect(lastFormValue()).toEqual(['yes', 'checked']);
  });
});
