import { describe, expect, it, render } from '@stencil/vitest';

type NavLinkHost = HTMLElement & {
  href?: string;
  target?: string;
  ariaCurrent?: string;
  disabled: boolean;
};

const NEW_TAB = '(opens in a new tab)';
const ICON_PATHS = [
  'M15 3h6v6',
  'M10 14 21 3',
  'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
];

async function renderLink(attributes: string, content = 'Docs') {
  const result = await render(`<div><au-nav-link ${attributes}>${content}</au-nav-link></div>`);
  await result.waitForChanges();
  const div = result.root as HTMLElement;
  const host = div.querySelector('au-nav-link') as NavLinkHost;
  const shadow = (): ShadowRoot => host.shadowRoot as ShadowRoot;
  const link = (): HTMLAnchorElement | null => shadow().querySelector('a');
  return { ...result, div, host, shadow, link };
}

const hiddenText = (link: Element | null, text: string): Element | undefined =>
  Array.from(link?.querySelectorAll('span') ?? []).find((span) => span.textContent === text);

describe('Given au-nav-link', () => {
  it('AC-5.NBL1 When rendered with start and end slots, Then the shadow root holds one a[part=link] with the slots in order and no role on the host', async () => {
    const { host, shadow, link } = await renderLink(
      'href="/docs"',
      '<span slot="start">S</span>Docs<span slot="end">E</span>',
    );
    expect(shadow().querySelectorAll('a[part="link"]')).toHaveLength(1);
    expect(shadow().querySelectorAll('a')).toHaveLength(1);
    const anchor = link() as HTMLAnchorElement;
    expect(anchor).toHaveAttribute('href', '/docs');
    for (const name of ['role', 'target', 'rel', 'tabindex']) {
      expect(anchor.hasAttribute(name), name).toBe(false);
    }
    const children = Array.from(anchor.children);
    const start = children.findIndex((child) => child.matches('slot[name="start"]'));
    const content = children.findIndex((child) => child.matches('[part="content"]'));
    const end = children.findIndex((child) => child.matches('slot[name="end"]'));
    expect(start).toBeGreaterThanOrEqual(0);
    expect(content).toBeGreaterThan(start);
    expect(end).toBeGreaterThan(content);
    const contentPart = children[content] as Element;
    expect(contentPart.querySelector('slot:not([name])')).not.toBeNull();
    expect(shadow().querySelector('[part="new-tab-icon"]')).toBeNull();
    expect(host.hasAttribute('role')).toBe(false);
    expect(host.hasAttribute('tabindex')).toBe(false);
  });

  it('AC-5.NBL2 When aria-current is " PAGE ", Then the inner a has page and the host attribute is untouched; invalid values omit it', async () => {
    const { host, link, waitForChanges } = await renderLink('href="/docs" aria-current=" PAGE "');
    expect(link()).toHaveAttribute('aria-current', 'page');
    expect(host.getAttribute('aria-current')).toBe(' PAGE ');

    const mutations: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) mutations.push(record.attributeName ?? '');
    });
    observer.observe(host, { attributes: true });

    let written = 0;
    for (const value of ['false', '', 'bogus']) {
      host.setAttribute('aria-current', value);
      written += 1;
      await waitForChanges();
      expect(link()?.hasAttribute('aria-current'), value).toBe(false);
    }
    host.setAttribute('aria-current', 'location');
    written += 1;
    await waitForChanges();
    expect(link()).toHaveAttribute('aria-current', 'location');
    observer.disconnect();

    // Only the writes of this test: the component wrote and removed nothing.
    expect(mutations).toHaveLength(written);
    expect(mutations.every((name) => name === 'aria-current')).toBe(true);
    expect(host.getAttribute('aria-current')).toBe('location');
  });

  it('AC-5.NBL4 When target is _blank with a rel, Then the a has target and the merged rel, the hidden text and the icon', async () => {
    const { shadow, link } = await renderLink(
      'href="https://example.com" target="_blank" rel="author"',
    );
    const anchor = link() as HTMLAnchorElement;
    expect(anchor).toHaveAttribute('target', '_blank');
    expect(anchor).toHaveAttribute('rel', 'author noopener noreferrer');
    expect(hiddenText(anchor, NEW_TAB)).toBeDefined();
    const icon = shadow().querySelector('svg[part="new-tab-icon"]') as SVGElement;
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(Array.from(icon.querySelectorAll('path')).map((path) => path.getAttribute('d'))).toEqual(
      ICON_PATHS,
    );
    // After the end slot.
    const children = Array.from(anchor.children);
    const end = children.findIndex((child) => child.matches('slot[name="end"]'));
    expect(children.indexOf(icon as unknown as Element)).toBeGreaterThan(end);
    expect(children.indexOf(hiddenText(anchor, NEW_TAB) as Element)).toBeGreaterThan(end);
  });

  it('AC-5.NBL4 When new-tab-label is set, Then the hidden text is that value', async () => {
    const { link } = await renderLink(
      'href="https://example.com" target="_blank" new-tab-label="(nouvel onglet)"',
    );
    expect(hiddenText(link(), '(nouvel onglet)')).toBeDefined();
    expect(hiddenText(link(), NEW_TAB)).toBeUndefined();
  });

  it('AC-5.NBL5 When disabled with a new-tab target, Then the a is the unavailable form, keeps the indicator and recovers when disabled is removed', async () => {
    const { host, shadow, link, waitForChanges } = await renderLink(
      'href="/x" target="_blank" rel="author" disabled',
    );
    const anchor = (): HTMLAnchorElement => link() as HTMLAnchorElement;
    expect(anchor()).toHaveAttribute('role', 'link');
    expect(anchor()).toHaveAttribute('aria-disabled', 'true');
    for (const name of ['href', 'target', 'rel', 'tabindex']) {
      expect(anchor().hasAttribute(name), name).toBe(false);
    }
    expect(hiddenText(anchor(), NEW_TAB)).toBeDefined();
    expect(shadow().querySelector('[part="new-tab-icon"]')).not.toBeNull();

    host.removeAttribute('disabled');
    await waitForChanges();
    expect(anchor()).toHaveAttribute('href', '/x');
    expect(anchor()).toHaveAttribute('target', '_blank');
    expect(anchor()).toHaveAttribute('rel', 'author noopener noreferrer');
    expect(anchor().hasAttribute('role')).toBe(false);
    expect(anchor().hasAttribute('aria-disabled')).toBe(false);
  });

  it('AC-5.NBL5 When href is blank without disabled, Then the a is the same unavailable form', async () => {
    for (const blank of ['href=""', 'href="   "']) {
      const { link } = await renderLink(blank);
      const anchor = link() as HTMLAnchorElement;
      expect(anchor, blank).toHaveAttribute('role', 'link');
      expect(anchor, blank).toHaveAttribute('aria-disabled', 'true');
      expect(anchor.hasAttribute('href'), blank).toBe(false);
    }
  });

  it('AC-5.NBL6 When a click reaches a disabled link, Then neither the host nor the document sees it and it is canceled; an enabled link lets it through', async () => {
    const dispatchClick = (target: Element): Event => {
      const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
        new (type: string, init?: EventInit): Event;
      };
      const event = new EventConstructor('click', {
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      return event;
    };

    for (const disabled of [true, false]) {
      const { host, link } = await renderLink(disabled ? 'href="#x" disabled' : 'href="#x"');
      let onHost = 0;
      let onDocument = 0;
      const countHost = (): void => {
        onHost += 1;
      };
      const countDocument = (): void => {
        onDocument += 1;
      };
      host.addEventListener('click', countHost);
      document.addEventListener('click', countDocument);
      const event = dispatchClick(link() as Element);
      host.removeEventListener('click', countHost);
      document.removeEventListener('click', countDocument);

      if (disabled) {
        expect(onHost).toBe(0);
        expect(onDocument).toBe(0);
        expect(event.defaultPrevented).toBe(true);
      } else {
        expect(onHost).toBe(1);
        expect(onDocument).toBe(1);
        expect(event.defaultPrevented).toBe(false);
      }
    }
  });

  it('AC-5.NBL7 When ariaCurrent, href and disabled change, Then au-item-update bubbles three times without composing; a text change dispatches none', async () => {
    const { div, host, waitForChanges } = await renderLink('href="/a"');
    const events: Event[] = [];
    div.addEventListener('au-item-update', (event) => events.push(event));

    host.ariaCurrent = 'page';
    await waitForChanges();
    host.href = '/b';
    await waitForChanges();
    host.disabled = true;
    await waitForChanges();

    expect(events).toHaveLength(3);
    for (const event of events) {
      expect(event.bubbles).toBe(true);
      expect(event.composed).toBe(false);
    }

    host.textContent = 'Changed';
    await waitForChanges();
    host.target = '_self';
    await waitForChanges();
    expect(events).toHaveLength(3);
  });
});
