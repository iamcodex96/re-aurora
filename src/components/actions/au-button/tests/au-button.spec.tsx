import { describe, expect, h, it, render } from '@stencil/vitest';

describe('Given au-button', () => {
  it('When rendered without explicit options, Then it exposes a native button with safe defaults', async () => {
    const { root } = await render(h('au-button', {}, 'Save'));
    const button = root.shadowRoot?.querySelector('button');

    expect(button).not.toBeNull();
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('button--primary');
    expect(button).toHaveClass('button--medium');
    expect(button).toHaveTextContent('Save');
  });

  it('When a supported variant and size are provided, Then the matching visual variants are rendered', async () => {
    const { root } = await render(h('au-button', { variant: 'outline', size: 'large' }, 'Continue'));
    const button = root.shadowRoot?.querySelector('button');

    expect(button).toHaveClass('button--outline');
    expect(button).toHaveClass('button--large');
  });

  it('When an unsupported public attribute is provided, Then safe defaults are used', async () => {
    const { root } = await render(h('au-button', { variant: 'unknown', size: 'huge', type: 'link' }, 'Save'));
    const button = root.shadowRoot?.querySelector('button');

    expect(button).toHaveClass('button--primary');
    expect(button).toHaveClass('button--medium');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('When disabled is true, Then the native button is disabled', async () => {
    const { root } = await render(h('au-button', { disabled: true }, 'Save'));

    expect(root.shadowRoot?.querySelector('button')?.disabled).toBe(true);
  });

  it('When loading is true, Then the button is disabled and exposes its busy state without removing its label', async () => {
    const { root, setProps } = await render(h('au-button', {}, 'Saving changes'));
    await setProps({ loading: true });

    const button = root.shadowRoot?.querySelector('button');
    const spinner = root.shadowRoot?.querySelector('[part="spinner"]');

    expect(button?.disabled).toBe(true);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveTextContent('Saving changes');
    expect(spinner).toHaveAttribute('aria-hidden', 'true');
  });

  it('When loading returns to false, Then the button becomes available again', async () => {
    const { root, setProps } = await render(h('au-button', { loading: true }, 'Save'));
    await setProps({ loading: false });

    const button = root.shadowRoot?.querySelector('button');

    expect(button?.disabled).toBe(false);
    expect(button).not.toHaveAttribute('aria-busy');
    expect(root.shadowRoot?.querySelector('[part="spinner"]')).toBeNull();
  });

  it('When an accessible label is provided, Then it is forwarded to the native button', async () => {
    const { root } = await render(h('au-button', { 'aria-label': 'Close dialog' }));

    expect(root.shadowRoot?.querySelector('button')).toHaveAttribute('aria-label', 'Close dialog');
  });

  it('When an empty accessible label is provided, Then it does not override the native content name with an empty value', async () => {
    const { root } = await render(h('au-button', { 'aria-label': '   ' }, 'Save'));

    expect(root.shadowRoot?.querySelector('button')).not.toHaveAttribute('aria-label');
    expect(root.shadowRoot?.querySelector('button')).toHaveTextContent('Save');
  });
});
