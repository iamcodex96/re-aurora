import { describe, expect, it, render } from '@stencil/vitest';

/** The inner native button with the element-reference properties that the forwards set. */
type ForwardedControl = HTMLButtonElement & {
  popoverTargetElement?: Element | null;
  ariaDescribedByElements?: Element[] | null;
  ariaControlsElements?: Element[] | null;
};

type ButtonHost = HTMLElement & { formDisabledCallback(disabled: boolean): void };

const control = (host: HTMLElement): ForwardedControl => {
  const button = host.shadowRoot?.querySelector('button');
  expect(button, 'au-button must render its native button inside Shadow DOM').not.toBeNull();
  return button as ForwardedControl;
};

const byId = (root: ParentNode, id: string): Element | null => root.querySelector(`#${id}`);

/** Build an event from the target's owning document (see docs/TESTING.md). */
function dispatchOn(target: Element, type: string): void {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, { bubbles: type === 'click', composed: true }));
}

async function renderButton(attributes: string, siblings = '') {
  const result = await render(`<div><au-button ${attributes}>Go</au-button>${siblings}</div>`);
  await result.waitForChanges();
  const host = result.root.querySelector('au-button') as ButtonHost;
  return { ...result, host, inner: () => control(host) };
}

describe('Given au-button ARIA state forwards', () => {
  it('AC-5.A2 When aria-pressed is written on the host, Then the inner button gets the normalized value and the host keeps what was written', async () => {
    const { host, inner, waitForChanges } = await renderButton('aria-pressed=" TRUE "');
    expect(inner()).toHaveAttribute('aria-pressed', 'true');
    expect(host.getAttribute('aria-pressed')).toBe(' TRUE ');

    host.setAttribute('aria-pressed', 'false');
    await waitForChanges();
    expect(inner()).toHaveAttribute('aria-pressed', 'false');

    host.setAttribute('aria-pressed', 'mixed');
    await waitForChanges();
    expect(inner()).toHaveAttribute('aria-pressed', 'mixed');

    for (const unset of [null, '', 'on']) {
      host.setAttribute('aria-pressed', 'true');
      await waitForChanges();
      expect(inner()).toHaveAttribute('aria-pressed', 'true');

      if (unset === null) host.removeAttribute('aria-pressed');
      else host.setAttribute('aria-pressed', unset);
      await waitForChanges();
      expect(inner().hasAttribute('aria-pressed')).toBe(false);
    }
  });

  it('AC-5.A3 When aria-expanded and aria-haspopup are written, Then the inner button gets the normalized values and the host keeps its attributes', async () => {
    const { host, inner, waitForChanges } = await renderButton(
      'aria-expanded="false" aria-haspopup="Menu"',
    );
    expect(inner()).toHaveAttribute('aria-expanded', 'false');
    expect(inner()).toHaveAttribute('aria-haspopup', 'menu');

    host.setAttribute('aria-haspopup', 'false');
    await waitForChanges();
    expect(inner().hasAttribute('aria-haspopup')).toBe(false);

    host.setAttribute('aria-expanded', 'true');
    await waitForChanges();
    expect(inner()).toHaveAttribute('aria-expanded', 'true');

    expect(host.getAttribute('aria-expanded')).toBe('true');
    expect(host.getAttribute('aria-haspopup')).toBe('false');
  });

  it('AC-5.A4 When aria-current is "page", Then the inner button has it, and "false", "" or "bogus" give no attribute', async () => {
    const { inner } = await renderButton('aria-current="page"');
    expect(inner()).toHaveAttribute('aria-current', 'page');

    for (const value of ['false', '', 'bogus']) {
      const result = await renderButton(`aria-current="${value}"`);
      expect(result.inner().hasAttribute('aria-current')).toBe(false);
    }
  });

  it('AC-5.A6 When aria-controls lists ids, Then ariaControlsElements holds the resolved elements in token order and is null once the attribute is removed', async () => {
    const { root, host, inner, waitForChanges } = await renderButton(
      'aria-controls="a missing b"',
      '<div id="a">A</div><div id="b">B</div>',
    );
    expect(inner().ariaControlsElements).toEqual([byId(root, 'a'), byId(root, 'b')]);

    host.removeAttribute('aria-controls');
    await waitForChanges();
    expect(inner().ariaControlsElements ?? null).toBeNull();
  });

  it('AC-5.A6 When the button sits inside a shadow root, Then aria-controls resolves in that shadow root and not in the document', async () => {
    const { waitForChanges } = await render('<div id="a">Document A</div>');
    const outer = document.createElement('div');
    document.body.appendChild(outer);
    const shadow = outer.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<au-button aria-controls="a">Go</au-button><div id="a">Shadow A</div>';
    const host = shadow.querySelector('au-button') as HTMLElement;
    await waitForChanges();

    expect(control(host).ariaControlsElements).toEqual([shadow.getElementById('a')]);
  });

  it('AC-5.A6 When the target is appended after render and the inner button receives focus, Then it resolves', async () => {
    const { root, inner } = await renderButton('aria-controls="late"');
    expect(inner().ariaControlsElements ?? null).toBeNull();

    const late = root.ownerDocument.createElement('div');
    late.id = 'late';
    root.appendChild(late);
    dispatchOn(inner(), 'focus');

    expect(inner().ariaControlsElements).toEqual([late]);
  });

  it('AC-5.A6 When the target is appended after render and only a click arrives, Then it is resolved before the click handler returns', async () => {
    const { root, inner } = await renderButton('aria-controls="late"');
    const late = root.ownerDocument.createElement('div');
    late.id = 'late';
    root.appendChild(late);

    let seenInListener: Element[] | null | undefined;
    inner().addEventListener('click', () => {
      seenInListener = inner().ariaControlsElements;
    });
    dispatchOn(inner(), 'click');

    expect(seenInListener).toEqual([late]);
  });

  it('AC-5.A7 When popovertarget is in effect, Then aria-expanded is not forwarded, but it is once the popover forward stops', async () => {
    const { host, inner, waitForChanges } = await renderButton(
      'popovertarget="p" aria-expanded="false" aria-haspopup="menu" aria-controls="p"',
      '<div id="p" popover></div>',
    );
    const forwardedElsewhere = (): void => {
      expect(inner()).toHaveAttribute('aria-haspopup', 'menu');
      expect(inner().ariaControlsElements).toEqual([byId(host.parentElement as Element, 'p')]);
    };
    expect(inner().hasAttribute('aria-expanded')).toBe(false);
    forwardedElsewhere();

    host.setAttribute('type', 'submit');
    await waitForChanges();
    expect(inner()).toHaveAttribute('aria-expanded', 'false');
    forwardedElsewhere();

    host.setAttribute('type', 'button');
    await waitForChanges();
    expect(inner().hasAttribute('aria-expanded')).toBe(false);

    for (const blank of [null, '  ']) {
      if (blank === null) host.removeAttribute('popovertarget');
      else host.setAttribute('popovertarget', blank);
      await waitForChanges();
      expect(inner()).toHaveAttribute('aria-expanded', 'false');
      forwardedElsewhere();

      host.setAttribute('popovertarget', 'p');
      await waitForChanges();
      expect(inner().hasAttribute('aria-expanded')).toBe(false);
    }
  });

  it('AC-5.A8 When disabled, loading or form-disabled, Then the inner button is disabled and keeps every forwarded state', async () => {
    const cases: Array<[string, (host: ButtonHost) => void]> = [
      ['disabled', (host) => host.setAttribute('disabled', '')],
      ['loading', (host) => host.setAttribute('loading', '')],
      ['formDisabled', (host) => host.formDisabledCallback(true)],
    ];
    for (const [name, apply] of cases) {
      const { root, host, inner, waitForChanges } = await renderButton(
        'aria-pressed="true" aria-current="page" aria-controls="a"',
        '<div id="a">A</div>',
      );
      apply(host);
      await waitForChanges();

      expect(inner(), name).toHaveAttribute('disabled');
      expect(inner(), name).toHaveAttribute('aria-pressed', 'true');
      expect(inner(), name).toHaveAttribute('aria-current', 'page');
      expect(inner().ariaControlsElements, name).toEqual([byId(root, 'a')]);
    }
  });

  it('AC-5.A9 When the host carries every forwarded attribute and re-renders, Then no host attribute differs from what was written and none mutates', async () => {
    const written: Record<string, string> = {
      'aria-pressed': ' True ',
      'aria-expanded': 'FALSE',
      'aria-haspopup': 'Menu',
      'aria-controls': 'a',
      'aria-current': ' Page',
      'aria-label': 'Label',
      'aria-describedby': 'a',
    };
    const attributes = Object.entries(written)
      .map(([name, value]) => `${name}="${value}"`)
      .join(' ');
    const { host, waitForChanges } = await renderButton(attributes, '<div id="a">A</div>');

    const mutations: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) mutations.push(record.attributeName ?? '');
    });
    observer.observe(host, { attributes: true });

    host.setAttribute('variant', 'danger');
    await waitForChanges();
    observer.disconnect();

    for (const [name, value] of Object.entries(written)) {
      expect(host.getAttribute(name), name).toBe(value);
    }
    expect(mutations.filter((name) => name.startsWith('aria-'))).toEqual([]);
  });
});
