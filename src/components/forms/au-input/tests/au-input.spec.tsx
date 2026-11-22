import { describe, expect, h, it, render } from '@stencil/vitest';

function getNativeInput(root: HTMLElement): HTMLInputElement {
  const input = root.shadowRoot?.querySelector('input');
  expect(input, 'au-input must render its native input inside Shadow DOM').not.toBeNull();
  return input as HTMLInputElement;
}

function dispatchTargetEvent(target: HTMLElement, type: string, init: EventInit = {}): void {
  // In the Stencil/happy-dom renderer, defaultView.Event can be a constructor
  // from a different window wrapper. Document.createEvent() resolves through
  // the document's internal window, which is the realm used by dispatchEvent.
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, init));
}

describe('Given au-input', () => {
  it('When rendered without explicit options, Then it exposes a native text input with safe defaults', async () => {
    const { root } = await render(h('au-input', {}));
    const input = getNativeInput(root);

    expect(input).toHaveAttribute('type', 'text');
    expect(root.shadowRoot?.querySelector('.input--medium')).not.toBeNull();
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('');
  });

  it('When a label and supporting text are provided, Then they are associated with the native control', async () => {
    const { root } = await render(
      h('au-input', {
        label: 'Email address',
        hint: 'We will only use this to contact you.',
        required: true,
      }),
    );
    const input = getNativeInput(root);
    const label = root.shadowRoot?.querySelector('label');
    const hint = root.shadowRoot?.querySelector('[part="hint"]');

    expect(label).toHaveAttribute('for', input.id);
    expect(label).toHaveTextContent('Email address');
    expect(input).toHaveAttribute('required');
    expect(input.getAttribute('aria-describedby')).toContain(hint?.id ?? '');
  });

  it('When a supported type and size are provided, Then the native input receives both values', async () => {
    const { root } = await render(h('au-input', { type: 'email', size: 'large' }));
    const input = getNativeInput(root);

    expect(input).toHaveAttribute('type', 'email');
    expect(root.shadowRoot?.querySelector('.input--large')).not.toBeNull();
    expect(input).toHaveClass('input__control');
  });

  it('When optional native attributes are unset, Then undefined values are omitted without losing explicit falsy values', async () => {
    const { root, setProps } = await render(
      h('au-input', {
        placeholder: '',
        spellcheck: false,
        min: 0,
        step: 0,
      }),
    );
    const input = getNativeInput(root);

    expect(input).not.toHaveAttribute('autocomplete');
    expect(input).not.toHaveAttribute('autocapitalize');
    expect(input).not.toHaveAttribute('inputmode');
    expect(input).toHaveAttribute('placeholder', '');
    expect(input).toHaveAttribute('min', '0');
    expect(input).toHaveAttribute('step', '0');
    // spellcheck is an enumerated HTML attribute; false must be serialized as the string "false".
    expect(input).toHaveAttribute('spellcheck', 'false');

    await setProps({ spellcheck: true });
    expect(getNativeInput(root)).toHaveAttribute('spellcheck', 'true');
  });

  it('When optional native attributes are supplied, Then they are forwarded to the native input', async () => {
    const { root } = await render(
      h('au-input', {
        autocomplete: 'email',
        autocapitalize: 'off',
        inputmode: 'email',
        minlength: 2,
        maxlength: 120,
        pattern: '.+@.+',
      }),
    );
    const input = getNativeInput(root);

    expect(input).toHaveAttribute('autocomplete', 'email');
    expect(input).toHaveAttribute('autocapitalize', 'off');
    expect(input).toHaveAttribute('inputmode', 'email');
    expect(input).toHaveAttribute('minlength', '2');
    expect(input).toHaveAttribute('maxlength', '120');
    expect(input).toHaveAttribute('pattern', '.+@.+');
  });

  it('When unsupported public type, size, or input mode values are provided, Then safe values are rendered', async () => {
    const { root } = await render(
      h('au-input', {
        type: 'unsupported',
        size: 'extra-large',
        inputmode: 'unsupported',
      }),
    );
    const input = getNativeInput(root);

    expect(input).toHaveAttribute('type', 'text');
    expect(root.shadowRoot?.querySelector('.input--medium')).not.toBeNull();
    expect(input).not.toHaveAttribute('inputmode');
  });

  it('When a value is supplied, Then it is rendered and remains mutable after native input', async () => {
    const { root, setProps } = await render(h('au-input', { value: 'initial' }));
    const input = getNativeInput(root);

    expect(input.value).toBe('initial');

    input.value = 'updated';
    dispatchTargetEvent(input, 'input', { bubbles: true, composed: true });
    expect((root as HTMLElement & { value: string }).value).toBe('updated');
    await setProps({ placeholder: 'Updated placeholder' });
    expect(getNativeInput(root).value).toBe('updated');

    await setProps({ value: 'programmatic' });
    expect(getNativeInput(root).value).toBe('programmatic');
  });

  it('When the native change event is committed, Then one composed change event is forwarded from the host', async () => {
    const { root } = await render(h('au-input', {}));
    const input = getNativeInput(root);
    const observed: Event[] = [];
    root.addEventListener('change', (event) => observed.push(event));

    dispatchTargetEvent(input, 'change', { bubbles: true });

    expect(observed).toHaveLength(1);
    expect(observed[0]?.target).toBe(root);
    expect(observed[0]?.bubbles).toBe(true);
    expect(observed[0]?.composed).toBe(true);
  });

  it('When an error is supplied, Then the input exposes invalid state and references the error text', async () => {
    const { root } = await render(
      h('au-input', {
        label: 'Email address',
        error: 'Enter a valid email address.',
      }),
    );
    const input = getNativeInput(root);
    const error = root.shadowRoot?.querySelector('[part="error"]');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain(error?.id ?? '');
    expect(error).toHaveTextContent('Enter a valid email address.');
  });

  it('When disabled or read-only, Then the matching native input state is applied', async () => {
    const { root, setProps } = await render(h('au-input', { disabled: true }));
    expect(getNativeInput(root).disabled).toBe(true);

    await setProps({ disabled: false, readOnly: true });
    expect(getNativeInput(root)).toHaveAttribute('readonly');
    expect(getNativeInput(root).disabled).toBe(false);
  });

  it('When defaultValue is provided without value, Then it initializes the field', async () => {
    const { root } = await render(h('au-input', { 'default-value': 'initial@example.com' }));

    expect(getNativeInput(root).value).toBe('initial@example.com');
  });

  it('When both value and defaultValue are provided, Then the explicit current value takes precedence', async () => {
    const { root } = await render(
      h('au-input', { value: 'current@example.com', 'default-value': 'default@example.com' }),
    );

    expect(getNativeInput(root).value).toBe('current@example.com');
  });

  it('When a prefix or suffix is supplied, Then the corresponding composition slot is available', async () => {
    const { root } = await render(h('au-input', {}));

    expect(root.shadowRoot?.querySelector('slot[name="prefix"]')).not.toBeNull();
    expect(root.shadowRoot?.querySelector('slot[name="suffix"]')).not.toBeNull();
  });
});
