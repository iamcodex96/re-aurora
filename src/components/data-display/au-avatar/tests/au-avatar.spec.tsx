import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document and the document is shared by the whole file. This file has no
 * warning-count criterion (those are in `au-avatar.warnings.spec.tsx`), so `console.warn` is
 * silenced for the avatars without a label that some cases use.
 */

type AvatarHost = HTMLElement & {
  src?: string | undefined;
  label?: string | undefined;
  initials?: string | undefined;
  icon: string;
  decorative: boolean;
  size: string;
  shape: string;
  loading: string;
};

function expectRegistered(): void {
  expect(
    customElements.get('au-avatar'),
    'au-avatar must be a registered custom element',
  ).toBeDefined();
}

async function renderAvatar(markup: string) {
  expectRegistered();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as AvatarHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-avatar must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const part = (root: HTMLElement, name: string): HTMLElement | null =>
  shadow(root).querySelector<HTMLElement>(`[part="${name}"]`);

const required = (root: HTMLElement, name: string): HTMLElement => {
  const found = part(root, name);
  expect(found, `[part="${name}"] must exist`).not.toBeNull();
  return found as HTMLElement;
};

const imageOf = (root: HTMLElement): HTMLImageElement | null =>
  part(root, 'image') as HTMLImageElement | null;

/** An event built from the element's own document, as the browser would deliver it. */
function eventOn(target: Element, type: string): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  return new EventConstructor(type);
}

/** `HTMLImageElement.prototype` as the spec patches it, and how to put it back. */
const imagePrototype = (): object => Object.getPrototypeOf(document.createElement('img')) as object;
const originals = new Map<string, PropertyDescriptor | undefined>();

/**
 * happy-dom reports every image as `complete` with no size. This test-only patch makes it report
 * what a browser reports for an image whose request is still running (`complete: false`), or
 * for one that has settled (`complete: true` and a natural width). It is restored after each test.
 */
function patchImage(state: { complete: boolean; naturalWidth: number }): void {
  const prototype = imagePrototype();
  for (const name of ['complete', 'naturalWidth']) {
    if (!originals.has(name)) originals.set(name, Object.getOwnPropertyDescriptor(prototype, name));
  }
  Object.defineProperty(prototype, 'complete', { configurable: true, get: () => state.complete });
  Object.defineProperty(prototype, 'naturalWidth', {
    configurable: true,
    get: () => state.naturalWidth,
  });
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  const prototype = imagePrototype();
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(prototype, name, descriptor);
    else Reflect.deleteProperty(prototype, name);
  }
  originals.clear();
  vi.restoreAllMocks();
  for (const avatar of Array.from(document.querySelectorAll('au-avatar'))) avatar.remove();
});

describe('Given a named au-avatar with initials', () => {
  it('AC-6.AV1 When rendered with a label, Then the host reflects its defaults and owns no extra attribute', async () => {
    const { root } = await renderAvatar('<au-avatar label="Ada Lovelace"></au-avatar>');
    expect(root).toHaveAttribute('size', 'medium');
    expect(root).toHaveAttribute('shape', 'circle');
    expect(root).not.toHaveAttribute('image-state');
    expect(root).not.toHaveAttribute('decorative');
  });

  it('AC-6.AV1 When rendered with a label, Then the base is one named image and the initials are hidden text', async () => {
    const { root } = await renderAvatar('<au-avatar label="Ada Lovelace"></au-avatar>');
    const base = required(root, 'base');
    expect(base).toHaveAttribute('role', 'img');
    expect(base).toHaveAttribute('aria-label', 'Ada Lovelace');
    expect(base).not.toHaveAttribute('aria-hidden');
    const initials = required(root, 'initials');
    expect(initials).toHaveAttribute('aria-hidden', 'true');
    expect(initials.textContent).toBe('AL');
    expect(shadow(root).querySelector('img')).toBeNull();
    expect(shadow(root).querySelector('au-icon')).toBeNull();
  });
});

describe('Given au-avatar fallbacks', () => {
  it('AC-6.AV2 When initials are given, Then they win; when they are blank, Then the label derives them', async () => {
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="Ada Lovelace" initials="X"></au-avatar>',
    );
    expect(required(root, 'initials').textContent).toBe('X');
    root.initials = '  ';
    await waitForChanges();
    expect(required(root, 'initials').textContent).toBe('AL');
  });

  it('AC-6.AV2 When the label gives no initials, Then the icon shows, user-round by default and bot when set, and the name stays', async () => {
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="\u{1F469}‍\u{1F4BB}"></au-avatar>',
    );
    expect(part(root, 'initials')).toBeNull();
    const icon = required(root, 'icon') as HTMLElement & { decorative?: boolean };
    expect(icon.tagName.toLowerCase()).toBe('au-icon');
    expect(icon).toHaveAttribute('icon', 'user-round');
    expect(icon.decorative).toBe(true);
    expect(required(root, 'base')).toHaveAttribute('role', 'img');
    expect(required(root, 'base')).toHaveAttribute('aria-label', '\u{1F469}‍\u{1F4BB}');

    root.icon = 'bot';
    await waitForChanges();
    expect(required(root, 'icon')).toHaveAttribute('icon', 'bot');
    expect(required(root, 'base')).toHaveAttribute('aria-label', '\u{1F469}‍\u{1F4BB}');
  });

  it('AC-6.AV2 When the initials fallback shows, Then the base keeps role img and aria-label equal to the label', async () => {
    const { root } = await renderAvatar(
      '<au-avatar label="Ada Lovelace" initials="X"></au-avatar>',
    );
    expect(required(root, 'base')).toHaveAttribute('role', 'img');
    expect(required(root, 'base')).toHaveAttribute('aria-label', 'Ada Lovelace');
  });
});

describe('Given a decorative au-avatar', () => {
  it('AC-6.AV3 When decorative with a label, Then the base is hidden with no role or name and the initials still show', async () => {
    const { root } = await renderAvatar('<au-avatar decorative label="Ada Lovelace"></au-avatar>');
    const base = required(root, 'base');
    expect(base).not.toHaveAttribute('role');
    expect(base).not.toHaveAttribute('aria-label');
    expect(base).toHaveAttribute('aria-hidden', 'true');
    expect(required(root, 'initials').textContent).toBe('AL');
    expect(root).toHaveAttribute('decorative');
  });

  it('AC-6.AV3 When decorative with no label, Then the base has no role and the icon shows', async () => {
    const { root } = await renderAvatar('<au-avatar decorative></au-avatar>');
    const base = required(root, 'base');
    expect(base).not.toHaveAttribute('role');
    expect(base).not.toHaveAttribute('aria-label');
    expect(base).toHaveAttribute('aria-hidden', 'true');
    expect(required(root, 'icon')).toHaveAttribute('icon', 'user-round');
  });
});

describe('Given au-avatar with an image', () => {
  it('AC-6.AV4 When src is set, Then a lazy decorative image is rendered under the initials and the state is loading', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root } = await renderAvatar('<au-avatar label="Ada" src="/a.png"></au-avatar>');
    const image = imageOf(root);
    expect(image, 'an img[part=image] must be rendered').not.toBeNull();
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('src', '/a.png');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
    expect(root).toHaveAttribute('image-state', 'loading');
    expect(required(root, 'initials').textContent).toBe('A');
  });

  it('AC-6.AV4 When load is dispatched on the image, Then the state is loaded', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="Ada" src="/a.png"></au-avatar>',
    );
    const image = imageOf(root) as HTMLImageElement;
    Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 32 });
    image.dispatchEvent(eventOn(image, 'load'));
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'loaded');
  });

  it('AC-6.AV4 When loading is eager, Then the image is eager; when it is unsupported, Then lazy', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const eager = await renderAvatar(
      '<au-avatar label="Ada" src="/a.png" loading="eager"></au-avatar>',
    );
    expect(imageOf(eager.root)).toHaveAttribute('loading', 'eager');
    const soon = await renderAvatar(
      '<au-avatar label="Ada" src="/a.png" loading="soon"></au-avatar>',
    );
    expect(imageOf(soon.root)).toHaveAttribute('loading', 'lazy');
  });

  it('AC-6.AV5 When the image fails, Then the state is error, the img is gone and the initials stay', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="Ada Lovelace" src="/a.png"></au-avatar>',
    );
    const image = imageOf(root) as HTMLImageElement;
    image.dispatchEvent(eventOn(image, 'error'));
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'error');
    expect(imageOf(root)).toBeNull();
    expect(required(root, 'initials').textContent).toBe('AL');
  });

  it('AC-6.AV5 When src changes after a failure, Then the state resets to loading and the new image is rendered', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="Ada" src="/a.png"></au-avatar>',
    );
    const failing = imageOf(root) as HTMLImageElement;
    failing.dispatchEvent(eventOn(failing, 'error'));
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'error');

    root.src = '/b.png';
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'loading');
    expect(imageOf(root)).toHaveAttribute('src', '/b.png');
  });

  it('AC-6.AV5 When src becomes blank, Then there is no img and no image-state', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="Ada" src="/a.png"></au-avatar>',
    );
    root.src = '  ';
    await waitForChanges();
    expect(imageOf(root)).toBeNull();
    expect(root).not.toHaveAttribute('image-state');
  });

  it('AC-6.AV5 When src only gains whitespace, Then a loaded image stays loaded', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="Ada" src="/a.png"></au-avatar>',
    );
    const image = imageOf(root) as HTMLImageElement;
    image.dispatchEvent(eventOn(image, 'load'));
    await waitForChanges();
    root.src = ' /a.png ';
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'loaded');
  });
});

describe('Given an image that settled before the component listened', () => {
  it('AC-6.AV6 When the image is complete with no natural width, Then the state is error without an error event', async () => {
    patchImage({ complete: true, naturalWidth: 0 });
    const { root } = await renderAvatar('<au-avatar label="A" src="/x.png"></au-avatar>');
    expect(root).toHaveAttribute('image-state', 'error');
    expect(imageOf(root)).toBeNull();
  });

  it('AC-6.AV6 When the image is complete with a natural width, Then the state is loaded', async () => {
    patchImage({ complete: true, naturalWidth: 16 });
    const { root } = await renderAvatar('<au-avatar label="A" src="/x.png"></au-avatar>');
    expect(root).toHaveAttribute('image-state', 'loaded');
    expect(imageOf(root)).not.toBeNull();
  });

  it('AC-6.AV6 When a host whose image errored is removed and attached again, Then it keeps image-state error and renders no img', async () => {
    patchImage({ complete: true, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="A" src="/x.png"></au-avatar>',
    );
    expect(root).toHaveAttribute('image-state', 'error');
    const parent = root.parentElement as HTMLElement;
    root.remove();
    parent.append(root);
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'error');
    expect(imageOf(root)).toBeNull();
  });

  it('AC-6.AV6 When a loading image settles while the host is detached, Then reattaching classifies it at once', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const { root, waitForChanges } = await renderAvatar(
      '<au-avatar label="A" src="/x.png"></au-avatar>',
    );
    expect(root).toHaveAttribute('image-state', 'loading');
    const parent = root.parentElement as HTMLElement;
    root.remove();
    patchImage({ complete: true, naturalWidth: 16 });
    parent.append(root);
    await waitForChanges();
    expect(root).toHaveAttribute('image-state', 'loaded');
  });
});

describe('Given au-avatar as a passive element', () => {
  it('AC-6.AV7 When the image loads and when it fails, Then the host dispatches no event of its own', async () => {
    patchImage({ complete: false, naturalWidth: 0 });
    const loaded = await renderAvatar('<au-avatar label="Ada" src="/a.png"></au-avatar>');
    const failed = await renderAvatar('<au-avatar label="Bob" src="/b.png"></au-avatar>');
    const dispatched: Event[] = [];
    for (const { root } of [loaded, failed]) {
      const original = root.dispatchEvent.bind(root);
      vi.spyOn(root, 'dispatchEvent').mockImplementation((event: Event) => {
        dispatched.push(event);
        return original(event);
      });
    }
    // happy-dom re-enters `dispatchEvent` on the host while an event crosses the shadow root, so
    // the events a test sends itself are told apart from the host's own by identity.
    const sent: Event[] = [];
    const send = async (root: AvatarHost, type: string, waitForChanges: () => Promise<void>) => {
      const image = imageOf(root) as HTMLImageElement;
      const event = eventOn(image, type);
      sent.push(event);
      image.dispatchEvent(event);
      await waitForChanges();
    };
    await send(loaded.root, 'load', loaded.waitForChanges);
    await send(failed.root, 'error', failed.waitForChanges);
    expect(loaded.root).toHaveAttribute('image-state', 'loaded');
    expect(failed.root).toHaveAttribute('image-state', 'error');
    expect(dispatched.filter((event) => !sent.includes(event)).map((event) => event.type)).toEqual(
      [],
    );
  });
});
