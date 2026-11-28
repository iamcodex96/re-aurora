import { describe, expect, h, it, render } from '@stencil/vitest';

type ItemHost = HTMLElement & { type: string; checked: boolean };

async function renderItem(props: Record<string, unknown> = {}) {
  expect(
    customElements.get('au-menu-item'),
    'au-menu-item must be a registered custom element',
  ).toBeDefined();
  const result = await render(h('au-menu-item', props, 'Copy'));
  await result.waitForChanges();
  return { ...result, root: result.root as ItemHost };
}

describe('Given au-menu-item on its own (a tests directory is required by check:architecture)', () => {
  it('When rendered with defaults, Then it is a menuitem without aria-checked', async () => {
    const { root } = await renderItem();

    expect(root).toHaveAttribute('role', 'menuitem');
    expect(root).not.toHaveAttribute('aria-checked');
  });

  it('When the type is checkbox or radio, Then it has the matching role and aria-checked follows checked', async () => {
    const { root, waitForChanges } = await renderItem({ type: 'checkbox' });

    expect(root).toHaveAttribute('role', 'menuitemcheckbox');
    expect(root).toHaveAttribute('aria-checked', 'false');

    root.checked = true;
    await waitForChanges();
    expect(root).toHaveAttribute('aria-checked', 'true');

    root.type = 'radio';
    await waitForChanges();
    expect(root).toHaveAttribute('role', 'menuitemradio');
  });
});
