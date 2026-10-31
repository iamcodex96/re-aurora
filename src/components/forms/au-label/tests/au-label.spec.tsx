import { describe, expect, h, it, render } from '@stencil/vitest';

describe('Given au-label', () => {
  it('When rendered without a for attribute, Then it provides an inline label fragment for composition', async () => {
    const { root } = await render(h('au-label', {}, 'Email address'));
    const label = root.querySelector('.label');

    expect(label?.tagName.toLowerCase()).toBe('span');
    expect(label).toHaveTextContent('Email address');
  });

  it('When a for attribute is provided, Then it renders a native label associated with that control id', async () => {
    const { root } = await render(h('au-label', { htmlFor: 'email' }, 'Email address'));
    const label = root.querySelector('label');

    expect(label).toHaveAttribute('for', 'email');
    expect(label).toHaveTextContent('Email address');
  });

  it('When required is true, Then it renders a decorative required indicator hidden from assistive technology', async () => {
    const { root } = await render(h('au-label', { required: true }, 'Email address'));
    const indicator = root.querySelector('.label__required-indicator');

    expect(indicator).toHaveTextContent('*');
    expect(indicator).toHaveAttribute('aria-hidden', 'true');
  });

  it('When a supported size is provided, Then it applies the corresponding size class', async () => {
    const { root } = await render(h('au-label', { size: 'small' }, 'Email address'));

    expect(root.querySelector('.label')).toHaveClass('label--small');
  });

  it('When an unsupported size is provided, Then it falls back to medium', async () => {
    const { root } = await render(h('au-label', { size: 'huge' }, 'Email address'));

    expect(root.querySelector('.label')).toHaveClass('label--medium');
  });
});
