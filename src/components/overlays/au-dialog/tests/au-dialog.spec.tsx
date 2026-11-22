import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

type DialogHost = HTMLElement & {
  open: boolean;
  nonModal: boolean;
  label?: string;
  size: string;
  show(): Promise<void>;
  hide(returnValue?: string): Promise<void>;
};

const SIZES = ['small', 'medium', 'large'] as const;

/** Fails fast and clearly when the component is not registered, instead of waiting for a hydration that never comes. */
function expectRegistered(): void {
  expect(
    customElements.get('au-dialog'),
    'au-dialog must be a registered custom element',
  ).toBeDefined();
}

async function renderDialog(attributes = '', content = '') {
  expectRegistered();
  const result = await render(`<au-dialog ${attributes}>${content}</au-dialog>`);
  await result.waitForChanges();
  return { ...result, root: result.root as DialogHost };
}

const part = (root: HTMLElement, name: string): HTMLElement => {
  const element = root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  expect(element, `au-dialog must render [part="${name}"] inside Shadow DOM`).toBeTruthy();
  return element as HTMLElement;
};

function dispatchSlotchange(slot: Element): void {
  slot.dispatchEvent(createNativeEvent(slot, 'slotchange', {}));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Given au-dialog structure', () => {
  it('AC-4.D2 When rendered with no attributes, Then the host is closed and medium and the shadow tree has one closed dialog with header, body and footer', async () => {
    const { root } = await renderDialog('label="A"');

    expect(root.hasAttribute('open')).toBe(false);
    expect(root).toHaveAttribute('size', 'medium');

    const dialogs = root.shadowRoot?.querySelectorAll('dialog') ?? [];
    expect(dialogs.length).toBe(1);
    const dialog = dialogs[0] as HTMLElement;
    expect(dialog).toHaveAttribute('part', 'dialog');
    expect(dialog).toHaveAttribute('tabindex', '-1');
    expect(dialog.hasAttribute('open')).toBe(false);

    const header = part(root, 'header');
    const title = part(root, 'title');
    const closeButton = part(root, 'close-button');
    const body = part(root, 'body');
    const footer = part(root, 'footer');
    for (const element of [header, body, footer]) {
      expect(dialog.contains(element)).toBe(true);
    }
    expect(header.contains(title)).toBe(true);
    expect(header.contains(closeButton)).toBe(true);
    expect(title.querySelector('slot[name="title"]')).not.toBeNull();
    expect(body.querySelector('slot:not([name])')).not.toBeNull();
    expect(footer.querySelector('slot[name="actions"]')).not.toBeNull();
  });

  it('AC-4.D3 When rendered, Then the close button is a type=button named Close with a decorative x icon', async () => {
    const { root } = await renderDialog('label="A"');
    const button = part(root, 'close-button');

    expect(button.tagName.toLowerCase()).toBe('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-label', 'Close');
    const icon = button.querySelector('au-icon');
    expect(icon).toHaveAttribute('icon', 'x');
    // Stencil sets the non-reflected `decorative` prop on au-icon as a property, not an attribute.
    expect((icon as HTMLElement & { decorative?: boolean }).decorative).toBe(true);
  });

  it('AC-4.D3 When close-label has surrounding spaces, Then the button name is trimmed', async () => {
    const { root } = await renderDialog('label="A" close-label="  Fermer  "');
    expect(part(root, 'close-button')).toHaveAttribute('aria-label', 'Fermer');
  });

  it('AC-4.D3 When close-label is whitespace only, Then the button name falls back to Close', async () => {
    const { root } = await renderDialog('label="A" close-label="   "');
    expect(part(root, 'close-button')).toHaveAttribute('aria-label', 'Close');
  });

  it('AC-4.D3 When no-close-button is set, Then no button exists in the shadow root', async () => {
    const { root } = await renderDialog('label="A" no-close-button');
    expect(root.shadowRoot?.querySelectorAll('button').length).toBe(0);
  });

  it('AC-4.D4 When a title is slotted, Then the dialog is labelled by the title part in the same shadow root', async () => {
    const { root } = await renderDialog('', '<h2 slot="title">Delete file</h2>');
    const dialog = part(root, 'dialog');
    const title = part(root, 'title');

    expect(title.id).not.toBe('');
    expect(dialog).toHaveAttribute('aria-labelledby', title.id);
    expect(root.shadowRoot?.getElementById(title.id)).toBe(title);
    expect(dialog.hasAttribute('aria-label')).toBe(false);
  });

  it('AC-4.D4 When label is set, Then it overrides the title slot as a trimmed aria-label', async () => {
    const { root } = await renderDialog(
      'label="  Confirm deletion  "',
      '<h2 slot="title">Delete file</h2>',
    );
    const dialog = part(root, 'dialog');

    expect(dialog).toHaveAttribute('aria-label', 'Confirm deletion');
    expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('AC-4.D5 When there is no name, Then the dialog has neither aria-label nor aria-labelledby and warns exactly once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { root, waitForChanges } = await renderDialog('label="   "');

    const dialog = part(root, 'dialog');
    expect(dialog.hasAttribute('aria-label')).toBe(false);
    expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('au-dialog');

    root.size = 'large';
    await waitForChanges();
    root.size = 'small';
    await waitForChanges();

    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-4.D5 When a title is added later and slotchange fires, Then aria-labelledby appears', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { root, waitForChanges } = await renderDialog('label="   "');
    expect(part(root, 'dialog').hasAttribute('aria-labelledby')).toBe(false);

    const heading = root.ownerDocument.createElement('h2');
    heading.setAttribute('slot', 'title');
    heading.textContent = 'Late title';
    root.appendChild(heading);
    dispatchSlotchange(root.shadowRoot?.querySelector('slot[name="title"]') as Element);
    await waitForChanges();

    expect(part(root, 'dialog')).toHaveAttribute('aria-labelledby', part(root, 'title').id);
  });

  it('AC-4.D6 When there is no title content and no-close-button, Then the dialog has dialog--no-header', async () => {
    const { root } = await renderDialog('label="A" no-close-button');
    expect(part(root, 'dialog')).toHaveClass('dialog--no-header');
  });

  it('AC-4.D6 When there is a close button but no title, Then the header is still displayed', async () => {
    const { root } = await renderDialog('label="A"');
    expect(part(root, 'dialog')).not.toHaveClass('dialog--no-header');
  });

  it('AC-4.D6 When there is no actions content, Then the dialog has dialog--no-footer', async () => {
    const { root } = await renderDialog('label="A"', 'Body');
    expect(part(root, 'dialog')).toHaveClass('dialog--no-footer');
  });

  it('AC-4.D6 When there is title content and an actions child, Then neither emptiness class is present', async () => {
    const { root } = await renderDialog(
      'no-close-button',
      '<h2 slot="title">T</h2><button slot="actions" type="button">OK</button>',
    );
    const dialog = part(root, 'dialog');

    expect(dialog).not.toHaveClass('dialog--no-header');
    expect(dialog).not.toHaveClass('dialog--no-footer');
  });

  it('AC-4.D6 When actions are added later and slotchange fires, Then dialog--no-footer is removed', async () => {
    const { root, waitForChanges } = await renderDialog('label="A"');
    expect(part(root, 'dialog')).toHaveClass('dialog--no-footer');

    const action = root.ownerDocument.createElement('button');
    action.setAttribute('slot', 'actions');
    action.textContent = 'OK';
    root.appendChild(action);
    dispatchSlotchange(root.shadowRoot?.querySelector('slot[name="actions"]') as Element);
    await waitForChanges();

    expect(part(root, 'dialog')).not.toHaveClass('dialog--no-footer');
  });

  it('AC-4.D6 When size is unsupported, Then the attribute is kept and the dialog renders as medium', async () => {
    const { root } = await renderDialog('label="A" size="bogus"');

    expect(root).toHaveAttribute('size', 'bogus');
    expect(part(root, 'dialog')).toHaveClass('dialog--medium');
  });

  for (const size of SIZES) {
    it(`AC-4.D6 When size is ${size}, Then the dialog has dialog--${size}`, async () => {
      const { root } = await renderDialog(`label="A" size="${size}"`);
      expect(part(root, 'dialog')).toHaveClass(`dialog--${size}`);
    });
  }
});

interface RecordedEvent {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: unknown;
}

const EVENT_TYPES = ['au-open', 'au-close', 'au-before-close'];

/** Record the dialog's public events with the properties the contract documents. */
function record(target: EventTarget, types: string[] = EVENT_TYPES): RecordedEvent[] {
  const events: RecordedEvent[] = [];
  for (const type of types) {
    target.addEventListener(type, (event) => {
      events.push({
        type: event.type,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        detail: (event as CustomEvent).detail,
      });
    });
  }
  return events;
}

const ofType = (events: RecordedEvent[], type: string) =>
  events.filter((event) => event.type === type);

/** Build an event from the target's owning document (see docs/TESTING.md). */
function createNativeEvent(target: Element, type: string, init: EventInit): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  return new EventConstructor(type, init);
}

function dispatchKeydown(target: Element, key: string): Event {
  const event = createNativeEvent(target, 'keydown', {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  Object.defineProperty(event, 'key', { value: key });
  target.dispatchEvent(event);
  return event;
}

/** Renders an already open dialog, then returns the inner dialog with spies installed. */
async function renderOpenDialog(attributes = 'label="A"') {
  const result = await renderDialog(`open ${attributes}`);
  const inner = part(result.root, 'dialog') as HTMLDialogElement;
  const spies = {
    showModal: vi.spyOn(inner, 'showModal'),
    show: vi.spyOn(inner, 'show'),
    close: vi.spyOn(inner, 'close'),
  };
  return { ...result, inner, spies, events: record(result.root) };
}

async function renderClosedDialog(attributes = 'label="A"') {
  const result = await renderDialog(attributes);
  const inner = part(result.root, 'dialog') as HTMLDialogElement;
  const spies = {
    showModal: vi.spyOn(inner, 'showModal'),
    show: vi.spyOn(inner, 'show'),
    close: vi.spyOn(inner, 'close'),
  };
  return { ...result, inner, spies, events: record(result.root) };
}

describe('Given au-dialog open state', () => {
  it('AC-4.D7 When rendered with open, Then showModal is called once, show never, and one au-open fires', async () => {
    const prototype = window.HTMLDialogElement.prototype;
    const showModal = vi.spyOn(prototype, 'showModal');
    const show = vi.spyOn(prototype, 'show');
    const opens = record(document, ['au-open']);

    const { root } = await renderDialog('open label="A"');

    expect(showModal).toHaveBeenCalledTimes(1);
    expect(show).not.toHaveBeenCalled();
    expect(opens.length).toBe(1);
    expect(opens[0]).toMatchObject({
      type: 'au-open',
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: null,
    });
    expect(root).toHaveAttribute('open');
  });

  it('AC-4.D7 When rendered with non-modal open, Then show is called once and showModal never', async () => {
    const prototype = window.HTMLDialogElement.prototype;
    const showModal = vi.spyOn(prototype, 'showModal');
    const show = vi.spyOn(prototype, 'show');

    await renderDialog('non-modal open label="A"');

    expect(show).toHaveBeenCalledTimes(1);
    expect(showModal).not.toHaveBeenCalled();
  });

  it('AC-4.D8 When open is set to true, Then showModal is called once and one au-open fires', async () => {
    const { root, spies, events, waitForChanges } = await renderClosedDialog();

    root.open = true;
    await waitForChanges();

    expect(spies.showModal).toHaveBeenCalledTimes(1);
    expect(ofType(events, 'au-open').length).toBe(1);
    expect(root).toHaveAttribute('open');
  });

  it('AC-4.D8 When open is set to true again or show() is awaited, Then there are no further calls or events', async () => {
    const { root, spies, events, waitForChanges } = await renderClosedDialog();
    root.open = true;
    await waitForChanges();

    root.open = true;
    await root.show();
    await waitForChanges();

    expect(spies.showModal).toHaveBeenCalledTimes(1);
    expect(spies.show).not.toHaveBeenCalled();
    expect(ofType(events, 'au-open').length).toBe(1);
  });

  it('AC-4.D8 When show() is awaited on a closed dialog, Then it opens it', async () => {
    const { root, spies, events, waitForChanges } = await renderClosedDialog();

    await root.show();
    await waitForChanges();

    expect(spies.showModal).toHaveBeenCalledTimes(1);
    expect(ofType(events, 'au-open').length).toBe(1);
    expect(root).toHaveAttribute('open');
  });

  it('AC-4.D9 When hide(value) is awaited, Then close is called with the value and one au-close reports reason api and the value', async () => {
    const { root, spies, events, waitForChanges } = await renderOpenDialog();

    await root.hide('saved');
    await waitForChanges();

    expect(root.hasAttribute('open')).toBe(false);
    expect(spies.close).toHaveBeenCalledTimes(1);
    expect(spies.close).toHaveBeenCalledWith('saved');
    expect(ofType(events, 'au-before-close').length).toBe(0);
    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toEqual({ reason: 'api', returnValue: 'saved' });
    expect(closes[0]).toMatchObject({ bubbles: true, composed: true, cancelable: false });

    await root.hide();
    await waitForChanges();

    expect(spies.close).toHaveBeenCalledTimes(1);
    expect(events.length).toBe(1);
  });

  it('AC-4.D9 When open is set to false, Then one au-close reports reason api and an empty return value', async () => {
    const { root, events, waitForChanges } = await renderOpenDialog();

    root.open = false;
    await waitForChanges();

    expect(ofType(events, 'au-before-close').length).toBe(0);
    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toEqual({ reason: 'api', returnValue: '' });
  });

  it('AC-4.D10 When the close button is clicked, Then au-before-close then au-close report close-button', async () => {
    const { root, spies, events, waitForChanges } = await renderOpenDialog();

    (part(root, 'close-button') as HTMLButtonElement).click();
    await waitForChanges();

    const befores = ofType(events, 'au-before-close');
    expect(befores.length).toBe(1);
    expect(befores[0]).toMatchObject({
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { reason: 'close-button' },
    });
    expect(root.open).toBe(false);
    expect(spies.close).toHaveBeenCalledTimes(1);
    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toEqual({ reason: 'close-button', returnValue: '' });
    expect(events.map((event) => event.type)).toEqual(['au-before-close', 'au-close']);
  });

  it('AC-4.D11 When au-before-close is canceled, Then the close button leaves the dialog open', async () => {
    const { root, spies, events, waitForChanges } = await renderOpenDialog();
    root.addEventListener('au-before-close', (event) => event.preventDefault());

    (part(root, 'close-button') as HTMLButtonElement).click();
    await waitForChanges();

    expect(ofType(events, 'au-before-close').length).toBe(1);
    expect(root.open).toBe(true);
    expect(spies.close).not.toHaveBeenCalled();
    expect(ofType(events, 'au-close').length).toBe(0);
  });

  it('AC-4.D12 When a cancelable cancel is dispatched, Then au-before-close escape fires, the native cancel is left alone and the dialog closes with reason escape', async () => {
    const { root, inner, events, waitForChanges } = await renderOpenDialog();
    const cancel = createNativeEvent(inner, 'cancel', { cancelable: true });

    inner.dispatchEvent(cancel);
    await waitForChanges();

    const befores = ofType(events, 'au-before-close');
    expect(befores.length).toBe(1);
    expect(befores[0]).toMatchObject({ cancelable: true, detail: { reason: 'escape' } });
    expect(cancel.defaultPrevented).toBe(false);
    expect(root.open).toBe(false);
    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toEqual({ reason: 'escape', returnValue: '' });
  });

  it('AC-4.D12 When a listener cancels au-before-close, Then the native cancel is prevented and the dialog stays open', async () => {
    const { root, inner, spies, events, waitForChanges } = await renderOpenDialog();
    root.addEventListener('au-before-close', (event) => event.preventDefault());
    const cancel = createNativeEvent(inner, 'cancel', { cancelable: true });

    inner.dispatchEvent(cancel);
    await waitForChanges();

    expect(cancel.defaultPrevented).toBe(true);
    expect(root.open).toBe(true);
    expect(spies.close).not.toHaveBeenCalled();
    expect(ofType(events, 'au-close').length).toBe(0);
  });

  it('AC-4.D13 When a non-cancelable cancel is followed by the native close, Then au-before-close is not cancelable and one au-close reports escape', async () => {
    const { root, inner, events, waitForChanges } = await renderOpenDialog();
    root.addEventListener('au-before-close', (event) => event.preventDefault());

    inner.dispatchEvent(createNativeEvent(inner, 'cancel', { cancelable: false }));
    inner.close();
    await waitForChanges();

    const befores = ofType(events, 'au-before-close');
    expect(befores.length).toBe(1);
    expect(befores[0]).toMatchObject({ cancelable: false, detail: { reason: 'escape' } });
    expect(root.open).toBe(false);
    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toMatchObject({ reason: 'escape' });
  });

  it('AC-4.D14 When the native close is called with no component request, Then open becomes false and au-close reports api', async () => {
    const { root, inner, events, waitForChanges } = await renderOpenDialog();

    inner.close();
    await waitForChanges();

    expect(root.open).toBe(false);
    expect(ofType(events, 'au-before-close').length).toBe(0);
    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toMatchObject({ reason: 'api' });
  });

  it('AC-4.D15 When Escape is pressed in a non-modal dialog, Then au-before-close escape fires and the dialog closes', async () => {
    const { root, inner, events, waitForChanges } = await renderOpenDialog('label="A" non-modal');

    const keydown = dispatchKeydown(inner, 'Escape');
    await waitForChanges();

    const befores = ofType(events, 'au-before-close');
    expect(befores.length).toBe(1);
    expect(befores[0]).toMatchObject({ cancelable: true, detail: { reason: 'escape' } });
    expect(root.open).toBe(false);
    expect(keydown.defaultPrevented).toBe(true);
    expect(ofType(events, 'au-close').length).toBe(1);
  });

  it('AC-4.D15 When Escape is pressed in a non-modal dialog and au-before-close is canceled, Then it stays open', async () => {
    const { root, inner, events, waitForChanges } = await renderOpenDialog('label="A" non-modal');
    root.addEventListener('au-before-close', (event) => event.preventDefault());

    dispatchKeydown(inner, 'Escape');
    await waitForChanges();

    expect(ofType(events, 'au-before-close').length).toBe(1);
    expect(root.open).toBe(true);
    expect(ofType(events, 'au-close').length).toBe(0);
  });

  it('AC-4.D15 When the keydown alone reaches a modal dialog, Then no au-before-close fires', async () => {
    const { root, inner, events, waitForChanges } = await renderOpenDialog();

    dispatchKeydown(inner, 'Escape');
    await waitForChanges();

    expect(events.length).toBe(0);
    expect(root.open).toBe(true);
  });

  it('AC-4.D16 When non-modal is set on an open modal dialog, Then no native method is called and no event fires until it is reopened with show', async () => {
    const { root, spies, events, waitForChanges } = await renderOpenDialog();

    root.nonModal = true;
    await waitForChanges();

    expect(spies.showModal).not.toHaveBeenCalled();
    expect(spies.show).not.toHaveBeenCalled();
    expect(spies.close).not.toHaveBeenCalled();
    expect(events.length).toBe(0);

    root.open = false;
    await waitForChanges();
    root.open = true;
    await waitForChanges();

    expect(spies.show).toHaveBeenCalledTimes(1);
    expect(spies.showModal).not.toHaveBeenCalled();
  });

  it('AC-4.D17 When an au-before-close listener calls hide(value), Then exactly one au-close reports api and that value', async () => {
    const { root, events, waitForChanges } = await renderOpenDialog();
    root.addEventListener('au-before-close', () => {
      void root.hide('x');
    });

    (part(root, 'close-button') as HTMLButtonElement).click();
    await waitForChanges();
    await waitForChanges();

    const closes = ofType(events, 'au-close');
    expect(closes.length).toBe(1);
    expect(closes[0]?.detail).toEqual({ reason: 'api', returnValue: 'x' });
  });
});
