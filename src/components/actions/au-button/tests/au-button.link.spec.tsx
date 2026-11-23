import { describe, expect, it, render } from '@stencil/vitest';

type ButtonHost = HTMLElement & { formDisabledCallback(disabled: boolean): void };
type ForwardedControl = HTMLElement & {
  popoverTargetElement?: Element | null;
  ariaDescribedByElements?: readonly Element[] | null;
  ariaControlsElements?: readonly Element[] | null;
};

const NEW_TAB = '(opens in a new tab)';

async function renderButton(attributes: string, siblings = '') {
  const result = await render(`<div><au-button ${attributes}>Docs</au-button>${siblings}</div>`);
  await result.waitForChanges();
  const host = result.root.querySelector('au-button') as ButtonHost;
  const shadow = (): ShadowRoot => host.shadowRoot as ShadowRoot;
  const link = (): ForwardedControl | null => shadow().querySelector('a');
  const button = (): ForwardedControl | null => shadow().querySelector('button');
  return { ...result, host, shadow, link, button };
}

const byId = (root: ParentNode, id: string): Element | null => root.querySelector(`#${id}`);

/** The visually hidden element inside the link that holds `text`. */
const hiddenText = (link: Element | null, text: string): Element | undefined =>
  Array.from(link?.querySelectorAll('span') ?? []).find((span) => span.textContent === text);

describe('Given au-button in link mode', () => {
  it('AC-5.L1 When href is set, Then the shadow root renders one a[part=control] in place of the button', async () => {
    const { shadow, link, button } = await renderButton(
      'href="/docs" variant="outline" size="small"',
    );
    expect(shadow().querySelectorAll('a[part="control"]')).toHaveLength(1);
    const anchor = link() as HTMLElement;
    expect(anchor).toHaveAttribute('href', '/docs');
    expect(anchor).toHaveClass('button--outline');
    expect(anchor).toHaveClass('button--small');
    expect(anchor.hasAttribute('type')).toBe(false);
    expect(anchor.hasAttribute('role')).toBe(false);
    expect(anchor.querySelector('slot')).not.toBeNull();
    expect(button()).toBeNull();
    expect(shadow().querySelector('[part="new-tab-icon"]')).toBeNull();
    expect(anchor.hasAttribute('target')).toBe(false);
    expect(anchor.hasAttribute('rel')).toBe(false);
  });

  it('AC-5.L2 When href is empty or whitespace, Then a button renders; removing and re-adding href swaps the element', async () => {
    for (const blank of ['href=""', 'href="   "']) {
      const { link, button } = await renderButton(blank);
      expect(button()).not.toBeNull();
      expect(link()).toBeNull();
    }

    const { host, link, button, waitForChanges } = await renderButton('href="/a"');
    expect(link()).toHaveAttribute('href', '/a');

    host.removeAttribute('href');
    await waitForChanges();
    expect(button()).not.toBeNull();
    expect(link()).toBeNull();

    host.setAttribute('href', '/b');
    await waitForChanges();
    expect(link()).toHaveAttribute('href', '/b');
    expect(button()).toBeNull();
  });

  it('AC-5.L3 When target is _blank, Then the link gets rel, hidden text and an aria-hidden icon after the slot; other targets get none', async () => {
    const { shadow, link } = await renderButton('href="https://example.com" target="_BLANK"');
    const anchor = link() as HTMLElement;
    expect(anchor).toHaveAttribute('target', '_BLANK');
    expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');

    const hidden = hiddenText(anchor, NEW_TAB);
    expect(hidden, 'a hidden element with the default new-tab text').toBeDefined();
    const content = anchor.querySelector('.button__content') as Element;
    // DOCUMENT_POSITION_FOLLOWING (4): the hidden text comes after the slotted content.
    expect(content.compareDocumentPosition(hidden as Element) & 4).toBe(4);
    const icon = shadow().querySelector('svg[part="new-tab-icon"]');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(content.compareDocumentPosition(icon as Element) & 4).toBe(4);

    const self = await renderButton('href="/x" target="_self" rel="author"');
    const selfAnchor = self.link() as HTMLElement;
    expect(selfAnchor).toHaveAttribute('target', '_self');
    expect(selfAnchor).toHaveAttribute('rel', 'author');
    expect(hiddenText(selfAnchor, NEW_TAB)).toBeUndefined();
    expect(self.shadow().querySelector('[part="new-tab-icon"]')).toBeNull();
  });

  it('AC-5.L4 When rel is written with target _blank, Then the tokens are merged without removing consumer tokens', async () => {
    const merged = await renderButton('href="/x" target="_blank" rel="Author noreferrer"');
    expect(merged.link()).toHaveAttribute('rel', 'author noreferrer noopener');

    const opener = await renderButton('href="/x" target="_blank" rel="opener"');
    expect(opener.link()).toHaveAttribute('rel', 'opener noreferrer');
  });

  it('AC-5.L5 When new-tab-label and aria-label are written, Then the hidden text and the accessible name follow', async () => {
    const french = await renderButton(
      `href="/x" target="_blank" new-tab-label="(s'ouvre dans un nouvel onglet)"`,
    );
    expect(hiddenText(french.link(), "(s'ouvre dans un nouvel onglet)")).toBeDefined();

    const blank = await renderButton('href="/x" target="_blank" new-tab-label="  "');
    expect(hiddenText(blank.link(), NEW_TAB)).toBeDefined();

    const labelled = await renderButton('href="/x" target="_blank" aria-label="GitHub"');
    expect(labelled.link()).toHaveAttribute('aria-label', 'GitHub (opens in a new tab)');

    const plain = await renderButton('href="/x" aria-label="GitHub"');
    expect(plain.link()).toHaveAttribute('aria-label', 'GitHub');
  });

  it('AC-5.L6 When disabled, loading or form-disabled, Then the link is an unavailable link and returns to a link when cleared', async () => {
    const cases: Array<{
      name: string;
      on: (host: ButtonHost) => void;
      off: (host: ButtonHost) => void;
    }> = [
      {
        name: 'disabled',
        on: (host) => host.setAttribute('disabled', ''),
        off: (host) => host.removeAttribute('disabled'),
      },
      {
        name: 'loading',
        on: (host) => host.setAttribute('loading', ''),
        off: (host) => host.removeAttribute('loading'),
      },
      {
        name: 'formDisabled',
        on: (host) => host.formDisabledCallback(true),
        off: (host) => host.formDisabledCallback(false),
      },
    ];
    for (const { name, on, off } of cases) {
      const { host, shadow, link, waitForChanges } = await renderButton(
        'href="/x" target="_blank" rel="author"',
      );
      on(host);
      await waitForChanges();

      const anchor = link() as HTMLElement;
      expect(anchor, name).toHaveAttribute('role', 'link');
      expect(anchor, name).toHaveAttribute('aria-disabled', 'true');
      for (const absent of ['href', 'target', 'rel', 'tabindex']) {
        expect(anchor.hasAttribute(absent), `${name}: ${absent}`).toBe(false);
      }
      expect(hiddenText(anchor, NEW_TAB), name).toBeDefined();
      expect(shadow().querySelector('[part="new-tab-icon"]'), name).not.toBeNull();
      if (name === 'loading') {
        expect(anchor).toHaveAttribute('aria-busy', 'true');
        expect(shadow().querySelector('[part="spinner"]')).not.toBeNull();
      }

      off(host);
      await waitForChanges();
      const restored = link() as HTMLElement;
      expect(restored, name).toHaveAttribute('href', '/x');
      expect(restored, name).toHaveAttribute('target', '_blank');
      expect(restored, name).toHaveAttribute('rel', 'author noopener noreferrer');
      expect(restored.hasAttribute('role'), name).toBe(false);
      expect(restored.hasAttribute('aria-disabled'), name).toBe(false);
    }
  });

  it('AC-5.L7 When a click reaches a disabled link, Then it is stopped and canceled; an available link lets it through', async () => {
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
      const { host, link } = await renderButton(disabled ? 'href="#x" disabled' : 'href="#x"');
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
      }
    }
  });

  it('AC-5.L8 When ARIA attributes are written, Then the link and the button after removing href carry the same attributes and references', async () => {
    const { root, host, link, button, waitForChanges } = await renderButton(
      'href="/x" aria-label="Open" aria-describedby="d" aria-controls="c" aria-expanded="false" aria-haspopup="dialog" aria-current="page"',
      '<span id="d">D</span><div id="c">C</div>',
    );
    const check = (element: ForwardedControl | null): void => {
      expect(element).not.toBeNull();
      expect(element).toHaveAttribute('aria-label', 'Open');
      expect(element).toHaveAttribute('aria-expanded', 'false');
      expect(element).toHaveAttribute('aria-haspopup', 'dialog');
      expect(element).toHaveAttribute('aria-current', 'page');
      expect(element?.ariaDescribedByElements).toEqual([byId(root, 'd')]);
      expect(element?.ariaControlsElements).toEqual([byId(root, 'c')]);
    };
    check(link());

    host.removeAttribute('href');
    await waitForChanges();
    check(button());
  });

  it('AC-5.L9 When aria-pressed and popovertarget are written in link mode, Then they are not forwarded; aria-expanded still is', async () => {
    const pressed = await renderButton(
      'href="/x" aria-pressed="true" popovertarget="p"',
      '<div id="p" popover></div>',
    );
    const anchor = pressed.link() as ForwardedControl;
    expect(anchor.hasAttribute('aria-pressed')).toBe(false);
    expect(anchor.popoverTargetElement).toBeUndefined();

    const expanded = await renderButton(
      'href="/x" popovertarget="p" aria-expanded="false"',
      '<div id="p" popover></div>',
    );
    expect(expanded.link()).toHaveAttribute('aria-expanded', 'false');
  });
});
