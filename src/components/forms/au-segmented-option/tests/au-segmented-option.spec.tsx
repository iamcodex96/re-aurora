import { describe, expect, h, it, render } from '@stencil/vitest';

type OptionHost = HTMLElement & {
  selected: boolean;
  disabled: boolean;
  mode: string;
  value: string;
};

async function renderOption(props: Record<string, unknown> = {}, ...children: unknown[]) {
  expect(
    customElements.get('au-segmented-option'),
    'au-segmented-option must be a registered custom element',
  ).toBeDefined();
  const result = await render(h('au-segmented-option', props, ...(children as never[])));
  await result.waitForChanges();
  return { ...result, root: result.root as OptionHost };
}

describe('Given au-segmented-option on its own (spec phase5-step7, section 1.3)', () => {
  it('AC-7.SG1 When rendered with defaults, Then it is a radio with value on, aria-checked false and the content, start and label parts', async () => {
    const { root } = await renderOption({ label: 'List' });

    expect(root).toHaveAttribute('role', 'radio');
    expect(root).toHaveAttribute('aria-checked', 'false');
    expect(root).not.toHaveAttribute('aria-pressed');
    expect(root.value).toBe('on');
    expect(
      root.shadowRoot?.querySelector('[part="content"] [part="start"] slot[name="start"]'),
    ).not.toBeNull();
    expect(root.shadowRoot?.querySelector('[part="content"] [part="label"]')).toHaveTextContent(
      'List',
    );
  });

  it('AC-7.SG2 When mode is toggle, Then it is a button with aria-pressed and no aria-checked', async () => {
    const { root, waitForChanges } = await renderOption({ label: 'List' });

    root.mode = 'toggle';
    root.selected = true;
    await waitForChanges();

    expect(root).toHaveAttribute('role', 'button');
    expect(root).toHaveAttribute('aria-pressed', 'true');
    expect(root).not.toHaveAttribute('aria-checked');
  });

  it('AC-7.SG3 When selected is set, Then it is reflected and aria-checked follows', async () => {
    const { root, waitForChanges } = await renderOption({ label: 'List' });

    root.selected = true;
    await waitForChanges();

    expect(root).toHaveAttribute('selected');
    expect(root).toHaveAttribute('aria-checked', 'true');
  });

  it('AC-7.SG8 When value, disabled, selected or mode change, Then it dispatches the internal au-item-update (bubbling, not composed) and never writes tabindex or aria-disabled itself', async () => {
    const { root, waitForChanges } = await renderOption({ label: 'List' });
    const updates: Event[] = [];
    root.addEventListener('au-item-update', (event) => updates.push(event));

    root.value = 'x';
    root.disabled = true;
    root.selected = true;
    root.mode = 'toggle';
    await waitForChanges();

    expect(updates).toHaveLength(4);
    expect(updates.every((event) => event.bubbles && !event.composed)).toBe(true);
    expect(root).not.toHaveAttribute('tabindex');
    expect(root).not.toHaveAttribute('aria-disabled');
  });

  it('AC-7.SG9 When the default slot has content, Then it is the name and label is not needed', async () => {
    const { root } = await renderOption({}, h('strong', {}, 'Grid'));

    expect(root.querySelector('strong')).toHaveTextContent('Grid');
    expect(root.shadowRoot?.querySelector('[part="label"] slot')).not.toBeNull();
  });
});
