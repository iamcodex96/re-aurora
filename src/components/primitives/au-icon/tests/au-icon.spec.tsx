import { afterEach, describe, expect, h, it, render } from '@stencil/vitest';
import { registerIcons, unregisterIcons } from '../../../../foundations/icons/icon-registry';
import type { IconRegistration } from '../../../../foundations/icons/icon.types';

const searchRegistration = {
  name: 'custom:spec-search',
  data: {
    name: 'search',
    size: 24,
    node: [
      ['circle', { cx: 11, cy: 11, r: 8 }],
      ['path', { d: 'm21 21-4.35-4.35' }],
    ],
  },
} satisfies IconRegistration;

const infoRegistration = {
  name: 'custom:spec-info',
  data: {
    name: 'info',
    size: 24,
    node: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 16v-4' }]],
  },
} satisfies IconRegistration;

const nestedRegistration = {
  name: 'custom:nested-group',
  data: {
    size: 24,
    node: [
      ['g', { opacity: 0.75 }, [
        ['g', { transform: 'translate(1 1)' }, [
          ['path', { d: 'M1 1h10v10H1z' }],
        ]],
      ]],
    ],
  },
} satisfies IconRegistration;

async function waitForScheduledUpdate(): Promise<void> {
  await new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
}

afterEach(() => {
  unregisterIcons(searchRegistration.name, infoRegistration.name, nestedRegistration.name);
});

describe('Given au-icon', () => {
  it('When a registered icon is rendered, Then it exposes inline SVG with the expected viewBox and nodes', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { name: searchRegistration.name }));
    const svg = root.shadowRoot?.querySelector('svg');

    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg?.querySelectorAll('circle, path')).toHaveLength(2);
  });


  it('When Lucide nodes contain nested child tuples, Then every SVG level is rendered', async () => {
    registerIcons(nestedRegistration);
    const { root } = await render(h('au-icon', { name: nestedRegistration.name }));
    const nestedPath = root.shadowRoot?.querySelector('svg > g > g > path');

    expect(nestedPath).not.toBeNull();
    expect(nestedPath).toHaveAttribute('d', 'M1 1h10v10H1z');
  });

  it('When an accessible name is provided, Then the SVG is exposed as an image', async () => {
    registerIcons(infoRegistration);
    const { root } = await render(h('au-icon', {
      name: infoRegistration.name,
      'aria-label': 'Information',
    }));
    const svg = root.shadowRoot?.querySelector('svg');

    expect(root).toHaveAttribute('role', 'img');
    expect(root).toHaveAttribute('aria-label', 'Information');
    expect(root).not.toHaveAttribute('aria-hidden');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('When decorative is explicitly true, Then an accessible label is not exposed', async () => {
    registerIcons(infoRegistration);
    const { root } = await render(h('au-icon', {
      name: infoRegistration.name,
      'aria-label': 'Information',
      decorative: true,
    }));
    const svg = root.shadowRoot?.querySelector('svg');

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).not.toHaveAttribute('role');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });


  it('When decorative is false but no accessible name is supplied, Then the icon remains hidden from assistive technology', async () => {
    registerIcons(infoRegistration);
    const { root } = await render(h('au-icon', {
      name: infoRegistration.name,
      decorative: false,
    }));
    const svg = root.shadowRoot?.querySelector('svg');

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).not.toHaveAttribute('role');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('When an invalid size is provided, Then the medium size is used', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { name: searchRegistration.name, size: 'huge' }));

    expect(root).toHaveAttribute('size', 'huge');
    expect(root.shadowRoot?.querySelector('svg')).toHaveClass('icon__graphic--medium');
  });

  it('When an invalid stroke width is provided, Then the safe default is used', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { name: searchRegistration.name, 'stroke-width': 0 }));

    expect(root.shadowRoot?.querySelector('svg')).toHaveAttribute('stroke-width', '2');
  });


  it('When an icon is registered after the component connects, Then the component rerenders with the new definition', async () => {
    const { root } = await render(h('au-icon', { name: searchRegistration.name }));

    expect(root.shadowRoot?.querySelector('svg')).toBeNull();

    registerIcons(searchRegistration);

    await waitForScheduledUpdate();
    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
  });

  it('When a registered icon is unregistered, Then the component returns to its fallback slot', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { name: searchRegistration.name }, 'fallback'));

    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();

    unregisterIcons(searchRegistration.name);

    await waitForScheduledUpdate();
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
  });

  it('When the icon name is unknown, Then the default slot remains available as a fallback', async () => {
    const { root } = await render(h('au-icon', { name: 'custom:missing' }, 'fallback'));

    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
  });
});
