import { describe, expect, h, it, render } from '@stencil/vitest';

function getNativeButton(root: HTMLElement): HTMLButtonElement {
  const button = root.shadowRoot?.querySelector('button');
  expect(button, 'au-button must render its native button inside Shadow DOM').not.toBeNull();
  return button as HTMLButtonElement;
}

describe('Given au-button', () => {
  it('When rendered without explicit options, Then it exposes a native button with safe defaults', async () => {
    const { root } = await render(h('au-button', {}, 'Save'));
    const button = getNativeButton(root);

    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('button--primary');
    expect(button).toHaveClass('button--medium');
    expect(root).toHaveLightTextContent('Save');
  });

  it('When a supported variant and size are provided, Then the matching visual variants are rendered', async () => {
    const { root } = await render(
      h('au-button', { variant: 'outline', size: 'large' }, 'Continue'),
    );
    const button = getNativeButton(root);

    expect(button).toHaveClass('button--outline');
    expect(button).toHaveClass('button--large');
  });

  it('When an unsupported public attribute is provided, Then safe defaults are used', async () => {
    const { root } = await render(
      h('au-button', { variant: 'unknown', size: 'huge', type: 'link' }, 'Save'),
    );
    const button = getNativeButton(root);

    expect(button).toHaveClass('button--primary');
    expect(button).toHaveClass('button--medium');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('When disabled is true, Then the native button is disabled', async () => {
    const { root } = await render(h('au-button', { disabled: true }, 'Save'));
    const button = getNativeButton(root);

    // Stencil's component renderer exposes the reflected attribute. Native
    // HTMLButtonElement.disabled behavior is asserted in the Playwright suite.
    expect(button).toHaveAttribute('disabled');
  });

  it('When loading is true, Then the button is disabled and exposes its busy state without removing its label', async () => {
    const { root, setProps } = await render(h('au-button', {}, 'Saving changes'));
    await setProps({ loading: true });

    const button = getNativeButton(root);
    const spinner = root.shadowRoot?.querySelector('[part="spinner"]');

    expect(button).toHaveAttribute('disabled');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(root).toHaveLightTextContent('Saving changes');
    expect(spinner).toHaveAttribute('aria-hidden', 'true');
  });

  it('When loading returns to false, Then the button becomes available again', async () => {
    const { root, setProps } = await render(h('au-button', { loading: true }, 'Save'));
    await setProps({ loading: false });

    const button = getNativeButton(root);

    expect(button).not.toHaveAttribute('disabled');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(root.shadowRoot?.querySelector('[part="spinner"]')).toBeNull();
  });

  it('When an accessible label is provided, Then it is forwarded to the native button', async () => {
    const { root } = await render(h('au-button', { 'aria-label': 'Close dialog' }));

    expect(getNativeButton(root)).toHaveAttribute('aria-label', 'Close dialog');
  });

  it('When an empty accessible label is provided, Then it does not override the native content name with an empty value', async () => {
    const { root } = await render(h('au-button', { 'aria-label': '   ' }, 'Save'));
    const button = getNativeButton(root);

    expect(button).not.toHaveAttribute('aria-label');
    expect(root).toHaveLightTextContent('Save');
  });
});

describe('Given au-button form association', () => {
  it('AC-1.1 When rendered, Then the host is form-associated and the inner button keeps type="button"', async () => {
    const { root } = await render(h('au-button', {}, 'Save'));
    const definition = customElements.get('au-button') as
      (CustomElementConstructor & { formAssociated?: boolean }) | undefined;

    expect(definition?.formAssociated).toBe(true);
    expect(getNativeButton(root)).toHaveAttribute('type', 'button');
  });

  it('AC-1.2 When form is set, Then the host reflects the form attribute', async () => {
    const { root, setProps, waitForChanges } = await render(h('au-button', {}, 'Save'));
    await setProps({ form: 'external' });
    await waitForChanges();

    expect(root).toHaveAttribute('form', 'external');
  });
});
