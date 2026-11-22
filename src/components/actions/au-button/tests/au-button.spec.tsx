import { describe, expect, h, it, render } from '@stencil/vitest';

function getNativeButton(root: HTMLElement): HTMLButtonElement {
  const button = root.shadowRoot?.querySelector('button');
  expect(button, 'au-button must render its native button inside Shadow DOM').not.toBeNull();
  return button as HTMLButtonElement;
}

describe('Given au-button', () => {
  it('When rendered without explicit options, Then it exposes a native button with safe defaults', async () => {
    const { root } = await render(h('au-button', {}, 'Save'));
    const button = getNativeButton(root);

    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('button--primary');
    expect(button).toHaveClass('button--medium');
    expect(root).toHaveLightTextContent('Save');
  });

  it('When a supported variant and size are provided, Then the matching visual variants are rendered', async () => {
    const { root } = await render(
      h('au-button', { variant: 'outline', size: 'large' }, 'Continue'),
    );
    const button = getNativeButton(root);

    expect(button).toHaveClass('button--outline');
    expect(button).toHaveClass('button--large');
  });

  it('When an unsupported public attribute is provided, Then safe defaults are used', async () => {
    const { root } = await render(
      h('au-button', { variant: 'unknown', size: 'huge', type: 'link' }, 'Save'),
    );
    const button = getNativeButton(root);

    expect(button).toHaveClass('button--primary');
    expect(button).toHaveClass('button--medium');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('When disabled is true, Then the native button is disabled', async () => {
    const { root } = await render(h('au-button', { disabled: true }, 'Save'));
    const button = getNativeButton(root);

    // Stencil's component renderer exposes the reflected attribute. Native
    // HTMLButtonElement.disabled behavior is asserted in the Playwright suite.
    expect(button).toHaveAttribute('disabled');
  });

  it('When loading is true, Then the button is disabled and exposes its busy state without removing its label', async () => {
    const { root, setProps } = await render(h('au-button', {}, 'Saving changes'));
    await setProps({ loading: true });

    const button = getNativeButton(root);
    const spinner = root.shadowRoot?.querySelector('[part="spinner"]');

    expect(button).toHaveAttribute('disabled');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(root).toHaveLightTextContent('Saving changes');
    expect(spinner).toHaveAttribute('aria-hidden', 'true');
  });

  it('When loading returns to false, Then the button becomes available again', async () => {
    const { root, setProps } = await render(h('au-button', { loading: true }, 'Save'));
    await setProps({ loading: false });

    const button = getNativeButton(root);

    expect(button).not.toHaveAttribute('disabled');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(root.shadowRoot?.querySelector('[part="spinner"]')).toBeNull();
  });

  it('When an accessible label is provided, Then it is forwarded to the native button', async () => {
    const { root } = await render(h('au-button', { 'aria-label': 'Close dialog' }));

    expect(getNativeButton(root)).toHaveAttribute('aria-label', 'Close dialog');
  });

  it('When an empty accessible label is provided, Then it does not override the native content name with an empty value', async () => {
    const { root } = await render(h('au-button', { 'aria-label': '   ' }, 'Save'));
    const button = getNativeButton(root);

    expect(button).not.toHaveAttribute('aria-label');
    expect(root).toHaveLightTextContent('Save');
  });
});

describe('Given au-button form association', () => {
  it('AC-1.1 When rendered, Then the host is form-associated and the inner button keeps type="button"', async () => {
    const { root } = await render(h('au-button', {}, 'Save'));
    const definition = customElements.get('au-button') as
      (CustomElementConstructor & { formAssociated?: boolean }) | undefined;

    expect(definition?.formAssociated).toBe(true);
    expect(getNativeButton(root)).toHaveAttribute('type', 'button');
  });

  it('AC-1.2 When form is set, Then the host reflects the form attribute', async () => {
    const { root, setProps, waitForChanges } = await render(h('au-button', {}, 'Save'));
    await setProps({ form: 'external' });
    await waitForChanges();

    expect(root).toHaveAttribute('form', 'external');
  });
});

/** The inner button with the two element-reference properties that the overlay forwards set. */
type ForwardedButton = HTMLButtonElement & {
  popoverTargetElement: Element | null;
  ariaDescribedByElements: Element[] | null;
};

const inner = (root: HTMLElement): ForwardedButton => getNativeButton(root) as ForwardedButton;

/** Build an event from the target's owning document (see docs/TESTING.md). */
function dispatchOn(target: Element, type: string): void {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, { bubbles: type === 'click', composed: true }));
}

async function renderForwards(buttonAttributes: string, siblings: string) {
  const result = await render(
    `<div><au-button ${buttonAttributes}>Go</au-button>${siblings}</div>`,
  );
  await result.waitForChanges();
  const button = result.root.querySelector('au-button') as HTMLElement;
  return { ...result, button, inner: inner(button) };
}

const byId = (root: ParentNode, id: string): Element | null => root.querySelector(`#${id}`);

describe('Given au-button overlay trigger forwards', () => {
  it('AC-4.B1 When popovertarget names a sibling popover, Then the inner button popoverTargetElement is that element and follows changes', async () => {
    const {
      root,
      button,
      inner: control,
      waitForChanges,
    } = await renderForwards(
      'popovertarget="p"',
      '<div id="p" popover></div><div id="q" popover></div>',
    );
    expect(control.popoverTargetElement).toBe(byId(root, 'p'));

    button.setAttribute('popovertarget', 'q');
    await waitForChanges();
    expect(control.popoverTargetElement).toBe(byId(root, 'q'));

    button.removeAttribute('popovertarget');
    await waitForChanges();
    expect(control.popoverTargetElement).toBeNull();

    button.setAttribute('popovertarget', 'missing');
    await waitForChanges();
    expect(control.popoverTargetElement).toBeNull();
  });

  it('AC-4.B1 When popovertarget is set to an id that does not exist, Then nothing throws', async () => {
    const { inner: control } = await renderForwards('popovertarget="nope"', '');
    expect(control.popoverTargetElement ?? null).toBeNull();
  });

  it('AC-4.B2 When the type is submit or reset, Then popoverTargetElement is null, and it resolves when type changes to button', async () => {
    for (const type of ['submit', 'reset']) {
      const {
        root,
        button,
        inner: control,
        waitForChanges,
      } = await renderForwards(`type="${type}" popovertarget="p"`, '<div id="p" popover></div>');
      expect(control.popoverTargetElement ?? null).toBeNull();

      button.setAttribute('type', 'button');
      await waitForChanges();
      expect(control.popoverTargetElement).toBe(byId(root, 'p'));
    }
  });

  it('AC-4.B3 When aria-describedby lists ids, Then ariaDescribedByElements holds the resolved elements in token order, skipping missing ones', async () => {
    const {
      root,
      button,
      inner: control,
      waitForChanges,
    } = await renderForwards(
      'aria-describedby="a missing b"',
      '<span id="a">A</span><span id="b">B</span>',
    );
    expect(control.ariaDescribedByElements).toEqual([byId(root, 'a'), byId(root, 'b')]);

    button.setAttribute('aria-describedby', 'b a');
    await waitForChanges();
    expect(control.ariaDescribedByElements).toEqual([byId(root, 'b'), byId(root, 'a')]);

    button.removeAttribute('aria-describedby');
    await waitForChanges();
    expect(control.ariaDescribedByElements ?? null).toBeNull();
  });

  it('AC-4.B3 When no listed id resolves, Then ariaDescribedByElements is null', async () => {
    const { inner: control } = await renderForwards('aria-describedby="missing"', '');
    expect(control.ariaDescribedByElements ?? null).toBeNull();
  });

  it('AC-4.B3 When the button sits inside a shadow root, Then ids resolve in that shadow root and not in the document', async () => {
    const { waitForChanges } = await render('<span id="a">Document A</span>');
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML =
      '<au-button aria-describedby="a" popovertarget="p">Go</au-button><span id="a">Shadow A</span><div id="p" popover></div>';
    const button = shadow.querySelector('au-button') as HTMLElement;
    await waitForChanges();

    const control = inner(button);
    expect(control.ariaDescribedByElements).toEqual([shadow.getElementById('a')]);
    expect(control.popoverTargetElement).toBe(shadow.getElementById('p'));
    expect(shadow.getElementById('a')?.textContent).toBe('Shadow A');
  });

  it('AC-4.B4 When the targets are appended after render and the inner button receives focus, Then both references resolve', async () => {
    const { root, inner: control } = await renderForwards(
      'popovertarget="late" aria-describedby="late-tip"',
      '',
    );
    expect(control.popoverTargetElement ?? null).toBeNull();
    expect(control.ariaDescribedByElements ?? null).toBeNull();

    const popover = root.ownerDocument.createElement('div');
    popover.id = 'late';
    popover.setAttribute('popover', '');
    const tip = root.ownerDocument.createElement('span');
    tip.id = 'late-tip';
    root.appendChild(popover);
    root.appendChild(tip);

    dispatchOn(control, 'focus');

    expect(control.popoverTargetElement).toBe(popover);
    expect(control.ariaDescribedByElements).toEqual([tip]);
  });

  it('AC-4.B4 When the targets are appended after render and only a click arrives, Then popoverTargetElement is resolved before the click handler returns', async () => {
    const { root, inner: control } = await renderForwards('popovertarget="late"', '');
    expect(control.popoverTargetElement ?? null).toBeNull();

    const popover = root.ownerDocument.createElement('div');
    popover.id = 'late';
    popover.setAttribute('popover', '');
    root.appendChild(popover);

    let seenInListener: Element | null | undefined;
    control.addEventListener('click', () => {
      seenInListener = control.popoverTargetElement;
    });
    dispatchOn(control, 'click');

    expect(control.popoverTargetElement).toBe(popover);
    expect(seenInListener).toBe(popover);
  });

  it('AC-4.B4 When the target is replaced under the same id, Then the next focus resolves the new element', async () => {
    const { root, inner: control } = await renderForwards(
      'popovertarget="p"',
      '<div id="p" popover></div>',
    );
    const first = byId(root, 'p');
    expect(control.popoverTargetElement).toBe(first);

    const replacement = root.ownerDocument.createElement('div');
    replacement.id = 'p';
    replacement.setAttribute('popover', '');
    first?.replaceWith(replacement);
    dispatchOn(control, 'focus');

    expect(control.popoverTargetElement).toBe(replacement);
  });

  it('AC-4.B1 When the forwards are set, Then the host attributes stay and the host never gains aria-expanded or aria-controls', async () => {
    const { button } = await renderForwards(
      'popovertarget="p" aria-describedby="a"',
      '<div id="p" popover></div><span id="a">A</span>',
    );
    expect(button).toHaveAttribute('popovertarget', 'p');
    expect(button).toHaveAttribute('aria-describedby', 'a');
    expect(button.hasAttribute('aria-expanded')).toBe(false);
    expect(button.hasAttribute('aria-controls')).toBe(false);
  });
});
