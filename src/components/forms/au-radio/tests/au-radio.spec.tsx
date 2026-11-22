import { describe, expect, h, it, render } from '@stencil/vitest';

type RadioHost = HTMLElement & { value: string; checked: boolean; disabled: boolean };

async function renderRadioInGroup(
  radioProps: Record<string, unknown>,
  ...radioChildren: unknown[]
) {
  const result = await render(
    h(
      'au-radio-group',
      { label: 'Plan' },
      h('au-radio', { value: 'a', label: 'a' }),
      h('au-radio', { value: 'b', ...radioProps }, ...(radioChildren as string[])),
      h('au-radio', { value: 'c', label: 'c' }),
    ),
  );
  await result.waitForChanges();
  return result.root.querySelectorAll('au-radio')[1] as RadioHost;
}

describe('Given au-radio inside a group', () => {
  it('AC-2.R12 When it has a label and no slotted content, Then the text part shows the label', async () => {
    const radio = await renderRadioInGroup({ label: 'Basic' });

    expect(radio.shadowRoot?.querySelector('[part="text"]')).toHaveTextContent('Basic');
  });

  it('AC-2.R12 When content is slotted, Then the default slot carries the content and takes precedence over the label', async () => {
    const radio = await renderRadioInGroup({ label: 'Basic' }, 'Slotted label');

    expect(radio).toHaveTextContent('Slotted label');
    expect(radio.shadowRoot?.querySelector('[part="text"] slot:not([name])')).not.toBeNull();
  });

  it('AC-2.R12 When no value is given, Then the value defaults to on and is reflected', async () => {
    const result = await render(h('au-radio', {}));

    expect((result.root as RadioHost).value).toBe('on');
    expect(result.root).toHaveAttribute('value', 'on');
  });

  it('AC-2.R12 When rendered on its own, Then it sets role and aria-checked but never tabindex or aria-disabled', async () => {
    const result = await render(h('au-radio', { checked: true, disabled: true }));

    expect(result.root).toHaveAttribute('role', 'radio');
    expect(result.root).toHaveAttribute('aria-checked', 'true');
    expect(result.root).not.toHaveAttribute('tabindex');
    expect(result.root).not.toHaveAttribute('aria-disabled');
  });
});
