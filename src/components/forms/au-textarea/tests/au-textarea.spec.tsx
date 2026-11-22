import { describe, expect, h, it, render } from '@stencil/vitest';

function getNativeTextarea(root: HTMLElement): HTMLTextAreaElement {
  const textarea = root.shadowRoot?.querySelector('textarea');
  expect(textarea, 'au-textarea must render its native textarea inside Shadow DOM').not.toBeNull();
  return textarea as HTMLTextAreaElement;
}

function dispatchTargetEvent(target: HTMLElement, type: string, init: EventInit = {}): void {
  // Document.createEvent() resolves through the realm used by dispatchEvent (see docs/TESTING.md).
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, init));
}

describe('Given au-textarea', () => {
  it('AC-4.1 When rendered with defaults, Then a native textarea with rows 3, vertical resize and medium size renders with an empty value', async () => {
    const { root } = await render(h('au-textarea', {}));
    const textarea = getNativeTextarea(root);

    expect(textarea).toHaveAttribute('rows', '3');
    expect(textarea).toHaveClass('textarea__control--resize-vertical');
    expect(root.shadowRoot?.querySelector('.textarea--medium')).not.toBeNull();
    expect(textarea.value).toBe('');
  });

  it('AC-4.2 When rows and resize are valid, Then they apply; When they are invalid, Then rows 3 and vertical apply', async () => {
    const valid = await render(h('au-textarea', { rows: 6, resize: 'both' }));
    expect(getNativeTextarea(valid.root)).toHaveAttribute('rows', '6');
    expect(getNativeTextarea(valid.root)).toHaveClass('textarea__control--resize-both');

    for (const rows of [0, -2, 'abc', 2.5]) {
      const { root } = await render(h('au-textarea', { rows, resize: 'diagonal' }));
      expect(getNativeTextarea(root), `rows=${String(rows)}`).toHaveAttribute('rows', '3');
      expect(getNativeTextarea(root)).toHaveClass('textarea__control--resize-vertical');
    }
  });

  it('AC-4.2 When size is unsupported, Then medium applies', async () => {
    const { root } = await render(h('au-textarea', { size: 'huge' }));
    expect(root.shadowRoot?.querySelector('.textarea--medium')).not.toBeNull();
  });

  it('AC-4.3 When label, hint and required are provided, Then the label targets the textarea, the hint describes it and the marker is aria-hidden', async () => {
    const { root } = await render(
      h('au-textarea', {
        label: 'Message',
        hint: 'Plain text only.',
        required: true,
      }),
    );
    const textarea = getNativeTextarea(root);
    const label = root.shadowRoot?.querySelector('label');
    const hint = root.shadowRoot?.querySelector('[part="hint"]');
    const marker = root.shadowRoot?.querySelector('.textarea__required');

    expect(label).toHaveAttribute('for', textarea.id);
    expect(label).toHaveTextContent('Message');
    expect(textarea).toHaveAttribute('required');
    expect(textarea.getAttribute('aria-describedby')).toContain(hint?.id ?? '');
    expect(marker).toHaveAttribute('aria-hidden', 'true');
  });

  it('AC-4.4 When an error is provided, Then aria-invalid is set and the error id describes the textarea', async () => {
    const { root } = await render(h('au-textarea', { label: 'Message', error: 'Too short.' }));
    const textarea = getNativeTextarea(root);
    const error = root.shadowRoot?.querySelector('[part="error"]');

    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea.getAttribute('aria-describedby')).toContain(error?.id ?? '');
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(error).toHaveTextContent('Too short.');
  });

  it('AC-4.5 When disabled, Then the textarea is disabled; When readonly, Then it is readonly and not disabled', async () => {
    const { root, setProps } = await render(h('au-textarea', { disabled: true }));
    expect(getNativeTextarea(root)).toHaveAttribute('disabled');

    await setProps({ disabled: false, readOnly: true });
    expect(getNativeTextarea(root)).toHaveAttribute('readonly');
    expect(getNativeTextarea(root)).not.toHaveAttribute('disabled');
  });

  it('AC-4.6 When optional native attributes are supplied, Then they are forwarded and spellcheck is the literal "false"', async () => {
    const { root } = await render(
      h('au-textarea', {
        minlength: 2,
        maxlength: 120,
        placeholder: 'Write here',
        autocomplete: 'off',
        spellcheck: false,
      }),
    );
    const textarea = getNativeTextarea(root);

    expect(textarea).toHaveAttribute('minlength', '2');
    expect(textarea).toHaveAttribute('maxlength', '120');
    expect(textarea).toHaveAttribute('placeholder', 'Write here');
    expect(textarea).toHaveAttribute('autocomplete', 'off');
    expect(textarea).toHaveAttribute('spellcheck', 'false');
  });

  it('AC-4.6 When optional native attributes are unset, Then they are omitted', async () => {
    const { root } = await render(h('au-textarea', {}));
    const textarea = getNativeTextarea(root);

    for (const name of ['minlength', 'maxlength', 'placeholder', 'autocomplete', 'spellcheck']) {
      expect(textarea).not.toHaveAttribute(name);
    }
  });

  it('AC-4.7 When default-value is given without value, Then it initializes the field; When both are given, Then value wins', async () => {
    const withDefault = await render(h('au-textarea', { 'default-value': 'Draft' }));
    expect(getNativeTextarea(withDefault.root).value).toBe('Draft');

    const withBoth = await render(h('au-textarea', { value: 'Current', 'default-value': 'Draft' }));
    expect(getNativeTextarea(withBoth.root).value).toBe('Current');
  });

  it('AC-4.8 When a native input event follows editing, Then the host value updates', async () => {
    const { root, setProps } = await render(h('au-textarea', { value: 'initial' }));
    const textarea = getNativeTextarea(root);
    expect(textarea.value).toBe('initial');

    textarea.value = 'line one\nline two';
    dispatchTargetEvent(textarea, 'input', { bubbles: true, composed: true });
    expect((root as HTMLElement & { value: string }).value).toBe('line one\nline two');

    await setProps({ value: 'programmatic' });
    expect(getNativeTextarea(root).value).toBe('programmatic');
  });

  it('AC-4.8 When the native change event is committed, Then exactly one composed change fires from the host', async () => {
    const { root } = await render(h('au-textarea', {}));
    const textarea = getNativeTextarea(root);
    const observed: Event[] = [];
    root.addEventListener('change', (event) => observed.push(event));

    dispatchTargetEvent(textarea, 'change', { bubbles: true });

    expect(observed).toHaveLength(1);
    expect(observed[0]?.target).toBe(root);
    expect(observed[0]?.bubbles).toBe(true);
    expect(observed[0]?.composed).toBe(true);
  });

  it('AC-4.9 When aria-label is given without a label, Then it is forwarded; When both are given, Then it is omitted', async () => {
    const withAriaLabel = await render(h('au-textarea', { 'aria-label': 'Notes' }));
    expect(getNativeTextarea(withAriaLabel.root)).toHaveAttribute('aria-label', 'Notes');

    const withBoth = await render(h('au-textarea', { label: 'Message', 'aria-label': 'Notes' }));
    expect(getNativeTextarea(withBoth.root)).not.toHaveAttribute('aria-label');
  });
});
