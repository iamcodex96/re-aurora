import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type CheckboxHost = HTMLElement & { checked: boolean; indeterminate: boolean; value: string };

function getNativeCheckbox(root: HTMLElement): HTMLInputElement {
  const input = root.shadowRoot?.querySelector('input[type="checkbox"]');
  expect(input, 'au-checkbox must render its native checkbox inside Shadow DOM').not.toBeNull();
  return input as HTMLInputElement;
}

function dispatchTargetEvent(target: HTMLElement, type: string, init: EventInit = {}): void {
  // Document.createEvent() resolves through the realm used by dispatchEvent (see docs/TESTING.md).
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, init));
}

describe('Given au-checkbox', () => {
  it('AC-5.1 When rendered with defaults, Then an unchecked native checkbox renders, the value is "on" and the indicator is aria-hidden', async () => {
    const { root } = await render(h('au-checkbox', {}));
    const input = getNativeCheckbox(root);

    expect(input.checked).toBe(false);
    expect((root as CheckboxHost).value).toBe('on');
    expect(root.shadowRoot?.querySelector('[part="indicator"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('AC-5.2 When checked, Then the native input is checked and the host reflects it', async () => {
    const { root } = await render(h('au-checkbox', { checked: true }));

    // happy-dom does not reflect the `checked` property to an attribute, so read the property.
    expect(getNativeCheckbox(root).checked).toBe(true);
    expect(root).toHaveAttribute('checked');
  });

  it('AC-5.3 When indeterminate, Then the host reflects the indeterminate attribute', async () => {
    const { root } = await render(h('au-checkbox', { indeterminate: true }));

    expect(root).toHaveAttribute('indeterminate');
  });

  it('AC-5.4 When label is given without slotted content, Then the label text renders', async () => {
    const { root } = await render(h('au-checkbox', { label: 'Accept' }));

    expect(root.shadowRoot?.querySelector('[part="text"]')).toHaveTextContent('Accept');
    expect(getNativeCheckbox(root).closest('label')).toBe(root.shadowRoot?.querySelector('label'));
  });

  it('AC-5.4 When content is slotted, Then the default slot carries the label content', async () => {
    const { root } = await render(h('au-checkbox', { label: 'Fallback' }, 'Slotted label'));

    expect(root).toHaveTextContent('Slotted label');
    expect(root.shadowRoot?.querySelector('[part="text"] slot:not([name])')).not.toBeNull();
  });

  it('AC-5.5 When hint and error are given, Then aria-describedby and aria-invalid are set', async () => {
    const { root } = await render(
      h('au-checkbox', { label: 'Accept', hint: 'Required by law.', error: 'You must accept.' }),
    );
    const input = getNativeCheckbox(root);
    const hint = root.shadowRoot?.querySelector('[part="hint"]');
    const error = root.shadowRoot?.querySelector('[part="error"]');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain(hint?.id ?? 'missing');
    expect(input.getAttribute('aria-describedby')).toContain(error?.id ?? 'missing');
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(error).toHaveTextContent('You must accept.');
  });

  it('AC-5.5 When no label but aria-label is given, Then it is forwarded; When a label exists, Then it is omitted', async () => {
    const withAriaLabel = await render(h('au-checkbox', { 'aria-label': 'Notes' }));
    expect(getNativeCheckbox(withAriaLabel.root)).toHaveAttribute('aria-label', 'Notes');

    const withBoth = await render(h('au-checkbox', { label: 'Accept', 'aria-label': 'Notes' }));
    expect(getNativeCheckbox(withBoth.root)).not.toHaveAttribute('aria-label');
  });

  it('AC-5.6 When disabled, Then the native input is disabled; When required, Then it is required', async () => {
    const { root, setProps } = await render(h('au-checkbox', { disabled: true }));
    expect(getNativeCheckbox(root)).toHaveAttribute('disabled');
    expect(getNativeCheckbox(root)).not.toHaveAttribute('required');

    await setProps({ disabled: false, required: true });
    expect(getNativeCheckbox(root)).not.toHaveAttribute('disabled');
    expect(getNativeCheckbox(root)).toHaveAttribute('required');
  });

  it('AC-5.7 When a native change follows the input being checked, Then the host checked mirrors it and one composed change fires', async () => {
    const { root } = await render(h('au-checkbox', {}));
    const input = getNativeCheckbox(root);
    const observed: Event[] = [];
    root.addEventListener('change', (event) => observed.push(event));

    input.checked = true;
    dispatchTargetEvent(input, 'change', { bubbles: true });

    expect((root as CheckboxHost).checked).toBe(true);
    expect(observed).toHaveLength(1);
    expect(observed[0]?.target).toBe(root);
    expect(observed[0]?.bubbles).toBe(true);
    expect(observed[0]?.composed).toBe(true);
  });

  it('AC-5.8 When checked is toggled through setProps, Then setFormValue follows with the value and state', async () => {
    const { root, setProps } = await render(h('au-checkbox', { value: 'on' }));
    const lastFormValue = () => getTestInternals(root).setFormValue.at(-1);
    expect(lastFormValue()).toEqual([null, 'unchecked']);

    await setProps({ checked: true });
    expect(lastFormValue()).toEqual(['on', 'checked']);

    await setProps({ checked: false });
    expect(lastFormValue()).toEqual([null, 'unchecked']);
  });

  it('AC-5.8 When a custom value is set, Then it is the submitted value while checked', async () => {
    const { root } = await render(h('au-checkbox', { checked: true, value: 'yes' }));

    expect(getTestInternals(root).setFormValue.at(-1)).toEqual(['yes', 'checked']);
  });
});
