import { afterEach, describe, expect, h, it, render, vi } from '@stencil/vitest';
import { ICONS, normalizeIconName } from '../../../../foundations/icons/icon.constants';
import {
  getRegisteredIcon,
  registerIcons,
  subscribeToIconRegistry,
  unregisterIcons,
} from '../../../../foundations/icons/icon-registry';
import { enableIconAutoload } from '../../../../foundations/icons/autoload';
import { loadBuiltInIcon } from '../icon-loader';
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
    node: [
      ['circle', { cx: 12, cy: 12, r: 10 }],
      ['path', { d: 'M12 16v-4' }],
    ],
  },
} satisfies IconRegistration;

const nestedRegistration = {
  name: 'custom:nested-group',
  data: {
    size: 24,
    node: [
      [
        'g',
        { opacity: 0.75 },
        [['g', { transform: 'translate(1 1)' }, [['path', { d: 'M1 1h10v10H1z' }]]]],
      ],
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

async function waitForRegisteredIcon(name: string): Promise<void> {
  if (getRegisteredIcon(name)) return;

  await new Promise<void>((resolve) => {
    let unsubscribe = (): void => undefined;
    unsubscribe = subscribeToIconRegistry(() => {
      if (!getRegisteredIcon(name)) return;
      unsubscribe();
      resolve();
    });
  });
}

const AUTOLOAD_KEY = Symbol.for('@re-code/aurora/icon-autoload@1');
const autoloadScope = globalThis as typeof globalThis & { [key: symbol]: unknown };

afterEach(() => {
  delete autoloadScope[AUTOLOAD_KEY];
  unregisterIcons(
    searchRegistration.name,
    infoRegistration.name,
    nestedRegistration.name,
    ICONS.outline.search,
    ICONS.outline.plus,
    ICONS.outline.house,
    'play',
  );
});

describe('Given au-icon', () => {
  it('When the preferred icon property is used, Then a single Lucide icon is lazy-loaded and registered automatically (amended AC-8.IC4)', async () => {
    enableIconAutoload();
    expect(ICONS.outline.home).toBe('house');
    expect(getRegisteredIcon(ICONS.outline.search)).toBeUndefined();

    const { root } = await render(h('au-icon', { icon: ICONS.outline.search }));
    await waitForRegisteredIcon(ICONS.outline.search);
    await waitForScheduledUpdate();

    expect(getRegisteredIcon(ICONS.outline.search)).toBeDefined();
    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
    expect(root.shadowRoot?.querySelector('svg')).toHaveAttribute('viewBox', '0 0 24 24');
  });

  it('When a legacy namespaced name is provided, Then it resolves to the matching Lucide slug (amended AC-8.IC4)', async () => {
    enableIconAutoload();
    expect(normalizeIconName('outline:home')).toBe('house');
    const { root } = await render(h('au-icon', { name: 'outline:home' }));
    await waitForRegisteredIcon('house');
    await waitForScheduledUpdate();

    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
    expect(getRegisteredIcon('outline:home')).toBeDefined();
  });

  it('When the icon changes after connection, Then the new built-in icon is loaded (amended AC-8.IC4)', async () => {
    enableIconAutoload();
    unregisterIcons(ICONS.outline.plus);
    const { root, setProps } = await render(h('au-icon', { icon: 'custom:not-registered' }));
    expect(root.shadowRoot?.querySelector('svg')).toBeNull();

    const iconLoaded = waitForRegisteredIcon(ICONS.outline.plus);
    await setProps({ icon: ICONS.outline.plus });
    await iconLoaded;
    await waitForScheduledUpdate();

    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
  });

  it('When both icon and deprecated name are provided, Then icon takes precedence (amended AC-8.IC4)', async () => {
    enableIconAutoload();
    const { root } = await render(
      h('au-icon', { icon: ICONS.outline.search, name: 'outline:home' }),
    );
    await waitForRegisteredIcon(ICONS.outline.search);
    await waitForScheduledUpdate();

    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
    expect(getRegisteredIcon(ICONS.outline.search)).toBeDefined();
    expect(getRegisteredIcon(ICONS.outline.house)).toBeUndefined();
  });

  it('When an explicit registration races with a built-in lazy load, Then the explicit registration takes precedence (amended AC-8.IC4)', async () => {
    enableIconAutoload();
    const explicitRegistration = {
      name: ICONS.outline.search,
      data: {
        size: 24,
        node: [['path', { d: 'M2 2h20v20H2z' }]],
      },
    } satisfies IconRegistration;

    const loading = loadBuiltInIcon(ICONS.outline.search);
    registerIcons(explicitRegistration);

    await expect(loading).resolves.toBe(explicitRegistration.data);
    expect(getRegisteredIcon(ICONS.outline.search)).toBe(explicitRegistration.data);
  });

  it('When a registered custom icon is rendered, Then it exposes inline SVG with the expected nodes', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { icon: searchRegistration.name }));
    const svg = root.shadowRoot?.querySelector('svg');

    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg?.querySelectorAll('circle, path')).toHaveLength(2);
  });

  it('When SVG nodes contain nested child tuples, Then every SVG level is rendered', async () => {
    registerIcons(nestedRegistration);
    const { root } = await render(h('au-icon', { icon: nestedRegistration.name }));
    const nestedPath = root.shadowRoot?.querySelector('svg > g > g > path');

    expect(nestedPath).not.toBeNull();
    expect(nestedPath).toHaveAttribute('d', 'M1 1h10v10H1z');
  });

  it('When color and fill are provided, Then they are applied to the rendered SVG', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(
      h('au-icon', {
        icon: searchRegistration.name,
        color: 'var(--aurora-color-accent)',
        fill: 'currentColor',
      }),
    );

    const svg = root.shadowRoot?.querySelector('svg');
    expect(root.style.color).toBe('var(--aurora-color-accent)');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
  });

  it('When an accessible name is provided, Then the icon is exposed as an image', async () => {
    registerIcons(infoRegistration);
    const { root } = await render(
      h('au-icon', {
        icon: infoRegistration.name,
        'aria-label': 'Information',
      }),
    );
    const svg = root.shadowRoot?.querySelector('svg');

    expect(root).toHaveAttribute('role', 'img');
    expect(root).toHaveAttribute('aria-label', 'Information');
    expect(root).not.toHaveAttribute('aria-hidden');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('When decorative is explicitly true, Then an accessible label is not exposed', async () => {
    registerIcons(infoRegistration);
    const { root } = await render(
      h('au-icon', {
        icon: infoRegistration.name,
        'aria-label': 'Information',
        decorative: true,
      }),
    );
    const svg = root.shadowRoot?.querySelector('svg');

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).not.toHaveAttribute('role');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('When decorative is false but no accessible name is supplied, Then the icon remains hidden from assistive technology', async () => {
    registerIcons(infoRegistration);
    const { root } = await render(h('au-icon', { icon: infoRegistration.name, decorative: false }));
    const svg = root.shadowRoot?.querySelector('svg');

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).not.toHaveAttribute('role');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('When an invalid size is provided, Then the medium size is used', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { icon: searchRegistration.name, size: 'huge' }));

    expect(root).toHaveAttribute('size', 'huge');
    expect(root.shadowRoot?.querySelector('svg')).toHaveClass('icon__graphic--medium');
  });

  it('When an invalid stroke width is provided, Then the safe default is used', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(
      h('au-icon', { icon: searchRegistration.name, 'stroke-width': 0 }),
    );

    expect(root.shadowRoot?.querySelector('svg')).toHaveAttribute('stroke-width', '2');
  });

  it('When an icon is registered after the component connects, Then the component rerenders with the new definition', async () => {
    const { root } = await render(h('au-icon', { icon: searchRegistration.name }));
    expect(root.shadowRoot?.querySelector('svg')).toBeNull();

    registerIcons(searchRegistration);
    await waitForScheduledUpdate();
    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
  });

  it('When a registered icon is unregistered, Then the component returns to its fallback slot', async () => {
    registerIcons(searchRegistration);
    const { root } = await render(h('au-icon', { icon: searchRegistration.name }, 'fallback'));
    expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();

    unregisterIcons(searchRegistration.name);
    await waitForScheduledUpdate();
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
  });

  it('When the icon name is unknown, Then the default slot remains available as a fallback', async () => {
    const { root } = await render(h('au-icon', { icon: 'custom:missing' }, 'fallback'));
    expect(root.shadowRoot?.querySelector('slot')).not.toBeNull();
  });

  it('AC-8.IC4 Given enableIconAutoload() is called twice, When the shared hook is read, Then exactly one hook is installed', () => {
    expect(autoloadScope[AUTOLOAD_KEY]).toBeUndefined();
    enableIconAutoload();
    const hook = autoloadScope[AUTOLOAD_KEY];
    enableIconAutoload();

    expect(hook).toBeDefined();
    expect(autoloadScope[AUTOLOAD_KEY]).toBe(hook);
  });

  it('AC-8.IC3 Given no autoload hook and a registered custom:demo, When au-icon renders it, Then it shows its SVG', async () => {
    expect(autoloadScope[AUTOLOAD_KEY]).toBeUndefined();
    registerIcons({ name: 'custom:demo', data: infoRegistration.data });
    try {
      const { root } = await render(h('au-icon', { icon: 'custom:demo' }));
      expect(root.shadowRoot?.querySelector('svg')).not.toBeNull();
    } finally {
      unregisterIcons('custom:demo');
    }
  });

  it('AC-8.IC3 Given no autoload hook, When two au-icon icon="play" (unregistered) render in one document, Then the default slot is shown and exactly one au-icon:unregistered warning names play', async () => {
    expect(autoloadScope[AUTOLOAD_KEY]).toBeUndefined();
    expect(getRegisteredIcon('play')).toBeUndefined();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const { root } = await render(
        h(
          'div',
          null,
          h('au-icon', { icon: 'play' }, 'first fallback'),
          h('au-icon', { icon: 'play' }, 'second fallback'),
        ),
      );
      await waitForScheduledUpdate();
      // Give a lazy load time to finish, so that a regression to autoloading by default is caught.
      await new Promise<void>((resolve) => setTimeout(resolve, 100));
      await waitForScheduledUpdate();

      const icons = root.querySelectorAll('au-icon');
      expect(icons).toHaveLength(2);
      for (const icon of icons) {
        expect(icon.shadowRoot?.querySelector('svg')).toBeNull();
        expect(icon.shadowRoot?.querySelector('slot')).not.toBeNull();
      }
      const messages = warn.mock.calls.map((call) => call.join(' '));
      const unregistered = messages.filter((message) => message.includes('au-icon:unregistered'));
      expect(unregistered).toHaveLength(1);
      expect(unregistered[0]).toContain('play');
    } finally {
      warn.mockRestore();
    }
  });

  it('AC-8.IC3 Given a name that is not a Lucide slug (custom:missing), When it renders unregistered, Then no warning is logged (it may be registered later)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      await render(h('au-icon', { icon: 'custom:missing' }, 'fallback'));
      await waitForScheduledUpdate();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});
