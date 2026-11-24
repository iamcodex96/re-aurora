import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document and the document is shared by the whole file. This file has no
 * warning-count criterion (those are in `au-chip.warnings.spec.tsx`), so `console.warn` is silenced
 * for the chips without a label that some cases use.
 */

type ChipHost = HTMLElement & {
  selectable: boolean;
  selected: boolean;
  removable: boolean;
  removed: boolean;
  disabled: boolean;
  removeLabel: string;
  size: string;
  variant: string;
};

function expectRegistered(): void {
  expect(
    customElements.get('au-chip'),
    'au-chip must be a registered custom element',
  ).toBeDefined();
}

async function renderChip(markup: string) {
  expectRegistered();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as ChipHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-chip must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const part = (root: HTMLElement, name: string): HTMLElement | null =>
  shadow(root).querySelector<HTMLElement>(`[part="${name}"]`);

const required = (root: HTMLElement, name: string): HTMLElement => {
  const found = part(root, name);
  expect(found, `[part="${name}"] must exist`).not.toBeNull();
  return found as HTMLElement;
};

const buttons = (root: HTMLElement): HTMLElement[] =>
  Array.from(shadow(root).querySelectorAll<HTMLElement>('button'));

/** An event built from the target's own document, as the browser would deliver it. */
function eventOn(
  target: Element,
  type: string,
  props: Record<string, unknown> = {},
  cancelable = true,
): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  const event = new EventConstructor(type, { bubbles: true, composed: true, cancelable });
  for (const [name, value] of Object.entries(props)) {
    Object.defineProperty(event, name, { value });
  }
  return event;
}

/** A click on a control. It is dispatched, never `.click()`ed, so a disabled button is tested too. */
const click = (target: Element): Event => {
  const event = eventOn(target, 'click');
  target.dispatchEvent(event);
  return event;
};

/** A `keydown` on a control, with the modifier flags a browser reports. */
function keydown(
  target: Element,
  key: string,
  flags: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; repeat?: boolean } = {},
): Event {
  const event = eventOn(target, 'keydown', {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    repeat: false,
    isComposing: false,
    ...flags,
  });
  target.dispatchEvent(event);
  return event;
}

/** The deepest active element, through open shadow roots. */
function deepActive(): Element | null {
  let element: Element | null = document.activeElement;
  while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
  return element;
}

const hostById = (id: string): ChipHost => document.getElementById(id) as ChipHost;
const buttonOf = (host: HTMLElement): HTMLElement => required(host, 'button');
const removeOf = (host: HTMLElement): HTMLElement => required(host, 'remove-button');

/** What a listener saw of one event, read at dispatch time. */
interface Recorded {
  event: Event;
  detail: unknown;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  /** `selected` of the event target's chip, read inside the listener. */
  selected: boolean | undefined;
  /** `removed` of the event target's chip, read inside the listener. */
  removed: boolean | undefined;
}

const cleanups: Array<() => void> = [];

/**
 * Records the events of one type on the document. happy-dom re-enters `dispatchEvent` while it
 * propagates across a shadow root, so a listener can run twice for one event: events are kept by
 * identity.
 */
function listen(type: string, react?: (event: Event) => void): Recorded[] {
  const recorded = new Map<Event, Recorded>();
  const listener = (event: Event): void => {
    if (!recorded.has(event)) {
      const target = event.target as
        (HTMLElement & { selected?: boolean; removed?: boolean }) | null;
      recorded.set(event, {
        event,
        detail: (event as CustomEvent).detail,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        selected: target?.selected,
        removed: target?.removed,
      });
      react?.(event);
    }
  };
  document.addEventListener(type, listener);
  cleanups.push(() => document.removeEventListener(type, listener));
  const view: Recorded[] = [];
  return new Proxy(view, {
    get: (_target, key) => Reflect.get(Array.from(recorded.values()), key),
  });
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.restoreAllMocks();
  for (const chip of Array.from(document.querySelectorAll('au-chip'))) chip.remove();
});

describe('Given a static au-chip', () => {
  it('AC-6.CH1 When rendered with a label, Then the host has no role and reflects its size and variant defaults', async () => {
    const { root } = await renderChip('<au-chip>Draft</au-chip>');
    expect(root).not.toHaveAttribute('role');
    expect(root).toHaveAttribute('size', 'medium');
    expect(root).toHaveAttribute('variant', 'soft');
  });

  it('AC-6.CH1 When rendered, Then the shadow root has no button and the content holds the start and label parts', async () => {
    const { root } = await renderChip('<au-chip>Draft</au-chip>');
    expect(buttons(root)).toHaveLength(0);
    const content = required(root, 'content');
    expect(required(root, 'base').contains(content)).toBe(true);

    const start = content.querySelector<HTMLElement>('[part="start"]');
    expect(start, '[part=start] must be inside [part=content]').not.toBeNull();
    expect(start?.querySelector('slot[name="start"]')).not.toBeNull();

    const label = content.querySelector<HTMLElement>('[part="label"]');
    expect(label, '[part=label] must be inside [part=content]').not.toBeNull();
    expect(label).toHaveAttribute('id', 'label');
    const defaultSlot = label?.querySelector('slot:not([name])');
    expect(defaultSlot, '[part=label] must hold the default slot').not.toBeNull();
  });

  it('AC-6.CH1 When neither selectable nor removable, Then there is no check part and no remove text', async () => {
    const { root } = await renderChip('<au-chip>Draft</au-chip>');
    expect(part(root, 'check')).toBeNull();
    expect(shadow(root).querySelector('#remove-text')).toBeNull();
    expect(part(root, 'remove-button')).toBeNull();
  });
});

describe('Given a selectable au-chip', () => {
  it('AC-6.CH2 When selectable, Then exactly one toggle button has aria-pressed false and holds the start and label parts', async () => {
    const { root } = await renderChip('<au-chip selectable>Rust</au-chip>');
    expect(buttons(root)).toHaveLength(1);
    const toggle = required(root, 'button');
    expect(toggle.tagName.toLowerCase()).toBe('button');
    expect(toggle).toHaveAttribute('type', 'button');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(toggle.querySelector('[part="start"]')).not.toBeNull();
    expect(toggle.querySelector('[part="label"]')).not.toBeNull();
    expect(part(root, 'content')).toBeNull();
    expect(part(root, 'check')).toBeNull();
  });

  it('AC-6.CH2 When selected is set, Then aria-pressed is true, the host reflects selected and a decorative check icon precedes the start part', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip selectable>Rust</au-chip>');
    root.selected = true;
    await waitForChanges();

    expect(root).toHaveAttribute('selected');
    const toggle = required(root, 'button');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    const check = toggle.querySelector<HTMLElement & { decorative?: boolean }>('[part="check"]');
    expect(check, 'the toggle must hold [part=check]').not.toBeNull();
    expect(check?.tagName.toLowerCase()).toBe('au-icon');
    expect(check).toHaveAttribute('icon', 'check');
    // Stencil sets the non-reflected `decorative` prop on au-icon as a property, not an attribute.
    expect(check?.decorative).toBe(true);
    const start = toggle.querySelector('[part="start"]') as HTMLElement;
    expect(
      check?.compareDocumentPosition(start) ?? 0,
      'the check icon must come before [part=start]',
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('AC-6.CH2 When selected without selectable, Then there is no button and no aria-pressed anywhere', async () => {
    const { root } = await renderChip('<au-chip selected>Rust</au-chip>');
    expect(buttons(root)).toHaveLength(0);
    expect(shadow(root).querySelector('[aria-pressed]')).toBeNull();
    expect(part(root, 'check')).toBeNull();
    expect(part(root, 'content')).not.toBeNull();
  });
});

describe('Given a removable au-chip', () => {
  it('AC-6.CH4 When removable, Then a remove button follows the content as a sibling, named through aria-labelledby, holding a decorative x icon', async () => {
    const { root } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const remove = required(root, 'remove-button');
    expect(remove.tagName.toLowerCase()).toBe('button');
    expect(remove).toHaveAttribute('type', 'button');
    expect(remove).toHaveAttribute('aria-labelledby', 'remove-text label');
    expect(remove).not.toHaveAttribute('aria-label');

    const content = required(root, 'content');
    expect(remove.parentElement).toBe(content.parentElement);
    expect(
      content.compareDocumentPosition(remove),
      'the remove button must follow the content',
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    const icon = remove.querySelector<HTMLElement & { decorative?: boolean }>('au-icon');
    expect(icon, 'the remove button must hold an au-icon').not.toBeNull();
    expect(icon).toHaveAttribute('icon', 'x');
    expect(icon?.decorative).toBe(true);
  });

  it('AC-6.CH4 When removable, Then #remove-text is hidden and reads Remove', async () => {
    const { root } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const text = shadow(root).querySelector<HTMLElement>('#remove-text');
    expect(text, '#remove-text must exist').not.toBeNull();
    expect(text).toHaveAttribute('hidden');
    expect(text?.textContent).toBe('Remove');
  });

  it('AC-6.CH4 When remove-label is Supprimer, Then it reads Supprimer; when blank, Then Remove', async () => {
    const french = await renderChip(
      '<au-chip removable remove-label="Supprimer">TypeScript</au-chip>',
    );
    expect(shadow(french.root).querySelector('#remove-text')?.textContent).toBe('Supprimer');

    const blank = await renderChip('<au-chip removable remove-label="  ">TypeScript</au-chip>');
    expect(shadow(blank.root).querySelector('#remove-text')?.textContent).toBe('Remove');
  });

  it('AC-6.CH4 When selectable and removable, Then no button in the shadow root has a button ancestor', async () => {
    const { root } = await renderChip('<au-chip selectable removable>TypeScript</au-chip>');
    const all = buttons(root);
    expect(all).toHaveLength(2);
    for (const button of all) expect(button.parentElement?.closest('button')).toBeNull();
    expect(required(root, 'button').contains(required(root, 'remove-button'))).toBe(false);
  });
});

describe('Given a selectable au-chip and a document listener', () => {
  it('AC-6.CH3 When the toggle is clicked, Then selected is already true in the listener and one au-chip-change carries it', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip selectable>Rust</au-chip>');
    const changes = listen('au-chip-change');

    click(required(root, 'button'));
    await waitForChanges();

    expect(changes).toHaveLength(1);
    const [first] = changes as [Recorded];
    expect(first.selected, 'selected must be true at dispatch time').toBe(true);
    expect(first.detail).toEqual({ selected: true });
    expect(first.bubbles).toBe(true);
    expect(first.composed).toBe(true);
    expect(first.cancelable).toBe(false);
    expect(root.selected).toBe(true);
    expect(required(root, 'button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('AC-6.CH3 When the toggle is clicked a second time, Then a second event carries selected false', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip selectable>Rust</au-chip>');
    const changes = listen('au-chip-change');

    click(required(root, 'button'));
    await waitForChanges();
    click(required(root, 'button'));
    await waitForChanges();

    expect(changes).toHaveLength(2);
    expect((changes[1] as Recorded).detail).toEqual({ selected: false });
    expect((changes[1] as Recorded).selected).toBe(false);
    expect(root.selected).toBe(false);
  });

  it('AC-6.CH3 When selected is set from code after a click, Then no further event is recorded', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip selectable>Rust</au-chip>');
    const changes = listen('au-chip-change');

    click(required(root, 'button'));
    await waitForChanges();
    expect(changes, 'the click must have been recorded first').toHaveLength(1);

    root.selected = false;
    await waitForChanges();
    root.selected = true;
    await waitForChanges();
    expect(changes).toHaveLength(1);
  });
});

describe('Given au-chip changes from code', () => {
  it('AC-6.CH11 When selected, disabled, size and remove-label change, Then the host dispatches nothing', async () => {
    const { root, waitForChanges } = await renderChip(
      '<au-chip selectable removable>Rust</au-chip>',
    );
    const spy = vi.spyOn(root, 'dispatchEvent');

    root.selected = true;
    await waitForChanges();
    root.disabled = true;
    await waitForChanges();
    root.disabled = false;
    await waitForChanges();
    root.size = 'small';
    await waitForChanges();
    root.removeLabel = 'Supprimer';
    await waitForChanges();

    expect(root).toHaveAttribute('size', 'small');
    expect(spy, 'a prop change must not dispatch an event').not.toHaveBeenCalled();
  });

  it('AC-6.CH11 When the toggle is clicked once, Then the only event the host dispatches is one au-chip-change', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip selectable>Rust</au-chip>');
    const dispatched = new Set<Event>();
    const original = root.dispatchEvent.bind(root);
    vi.spyOn(root, 'dispatchEvent').mockImplementation((event: Event) => {
      dispatched.add(event);
      return original(event);
    });

    click(required(root, 'button'));
    await waitForChanges();

    // happy-dom re-enters the host's dispatchEvent with the native click while it crosses the shadow root.
    const custom = Array.from(dispatched, (event) => event.type).filter((type) => type !== 'click');
    expect(custom).toEqual(['au-chip-change']);
  });
});

describe('Given a removable au-chip and a document listener', () => {
  it('AC-6.CH5 When the remove button is clicked, Then one cancelable au-before-remove with reason remove-button is dispatched before the host is removed', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const events = listen('au-before-remove');

    click(removeOf(root));
    await waitForChanges();

    expect(events).toHaveLength(1);
    const [first] = events as [Recorded];
    expect(first.detail).toEqual({ reason: 'remove-button' });
    expect(first.bubbles).toBe(true);
    expect(first.composed).toBe(true);
    expect(first.cancelable).toBe(true);
    expect(first.removed, 'removed must still be false while the listener runs').toBe(false);
    expect(root.removed).toBe(true);
    expect(root).toHaveAttribute('removed');
  });

  it('AC-6.CH5 When a listener cancels au-before-remove, Then removed stays false', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const events = listen('au-before-remove', (event) => event.preventDefault());

    click(removeOf(root));
    await waitForChanges();

    expect(events, 'the event must have been dispatched').toHaveLength(1);
    expect(root.removed).toBe(false);
    expect(root).not.toHaveAttribute('removed');
  });

  it('AC-6.CH6 When Delete is pressed on the remove button, Then one keyboard removal starts, the key is prevented and the host is removed', async () => {
    const { root, waitForChanges } = await renderChip(
      '<au-chip removable selectable>TypeScript</au-chip>',
    );
    const events = listen('au-before-remove');

    const key = keydown(removeOf(root), 'Delete');
    await waitForChanges();

    expect(events).toHaveLength(1);
    expect((events[0] as Recorded).detail).toEqual({ reason: 'keyboard' });
    expect(key.defaultPrevented).toBe(true);
    expect(root.removed).toBe(true);
  });

  it('AC-6.CH6 When Backspace is pressed on the toggle button of a fresh chip, Then it does the same', async () => {
    const { root, waitForChanges } = await renderChip(
      '<au-chip removable selectable>TypeScript</au-chip>',
    );
    const events = listen('au-before-remove');

    const key = keydown(buttonOf(root), 'Backspace');
    await waitForChanges();

    expect(events).toHaveLength(1);
    expect((events[0] as Recorded).detail).toEqual({ reason: 'keyboard' });
    expect(key.defaultPrevented).toBe(true);
    expect(root.removed).toBe(true);
  });

  for (const [name, flags] of [
    ['ctrlKey', { ctrlKey: true }],
    ['metaKey', { metaKey: true }],
    ['altKey', { altKey: true }],
    ['repeat', { repeat: true }],
  ] as const) {
    it(`AC-6.CH6 When Delete is pressed with ${name}, Then nothing is recorded and the key is not prevented`, async () => {
      const { root, waitForChanges } = await renderChip(
        '<au-chip removable selectable>TypeScript</au-chip>',
      );
      const events = listen('au-before-remove');

      const key = keydown(removeOf(root), 'Delete', flags);
      await waitForChanges();

      expect(events).toHaveLength(0);
      expect(key.defaultPrevented).toBe(false);
      expect(root.removed).toBe(false);
    });
  }

  it('AC-6.CH6 When Backspace is pressed on the toggle of a chip that is not removable, Then nothing is recorded and it is not prevented', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip selectable>TypeScript</au-chip>');
    const events = listen('au-before-remove');

    const key = keydown(buttonOf(root), 'Backspace');
    await waitForChanges();

    expect(events).toHaveLength(0);
    expect(key.defaultPrevented).toBe(false);
    expect(root.removed).toBe(false);
  });

  it('AC-6.CH6 When another key is pressed on a removable chip, Then it is not prevented', async () => {
    const { root, waitForChanges } = await renderChip(
      '<au-chip removable selectable>TypeScript</au-chip>',
    );
    const events = listen('au-before-remove');

    const key = keydown(buttonOf(root), 'Enter');
    await waitForChanges();

    expect(events).toHaveLength(0);
    expect(key.defaultPrevented).toBe(false);
  });
});

describe('Given a disabled au-chip', () => {
  it('AC-6.CH7 When disabled, Then both buttons carry disabled and aria-pressed keeps its value', async () => {
    const { root } = await renderChip(
      '<au-chip disabled selectable selected removable>TypeScript</au-chip>',
    );
    expect(buttonOf(root)).toHaveAttribute('disabled');
    expect(removeOf(root)).toHaveAttribute('disabled');
    expect(buttonOf(root)).toHaveAttribute('aria-pressed', 'true');
  });

  it('AC-6.CH7 When click and Delete are dispatched on each button, Then no event is recorded and selected and removed keep their values', async () => {
    const { root, waitForChanges } = await renderChip(
      '<au-chip disabled selectable selected removable>TypeScript</au-chip>',
    );
    const changes = listen('au-chip-change');
    const removals = listen('au-before-remove');

    for (const button of [buttonOf(root), removeOf(root)]) {
      click(button);
      keydown(button, 'Delete');
    }
    await waitForChanges();

    expect(changes).toHaveLength(0);
    expect(removals).toHaveLength(0);
    expect(root.selected).toBe(true);
    expect(root.removed).toBe(false);
  });
});

describe('Given the removed state', () => {
  it('AC-6.CH8 When removed is set from code and back, Then no event is recorded and the attribute follows', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const removals = listen('au-before-remove');
    const changes = listen('au-chip-change');
    const spy = vi.spyOn(root, 'dispatchEvent');

    root.removed = true;
    await waitForChanges();
    expect(root).toHaveAttribute('removed');

    root.removed = false;
    await waitForChanges();
    expect(root).not.toHaveAttribute('removed');

    expect(removals).toHaveLength(0);
    expect(changes).toHaveLength(0);
    expect(spy).not.toHaveBeenCalled();
  });

  it('AC-6.CH8 When a removal is triggered on a chip that is already removed, Then no event is recorded', async () => {
    const { root, waitForChanges } = await renderChip(
      '<au-chip removable selectable removed>TypeScript</au-chip>',
    );
    const removals = listen('au-before-remove');

    click(removeOf(root));
    keydown(removeOf(root), 'Delete');
    keydown(buttonOf(root), 'Backspace');
    await waitForChanges();

    expect(removals).toHaveLength(0);
  });
});

describe('Given removal events on the host', () => {
  it('AC-6.CH11 When removed is set from code, Then the host dispatches nothing', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const spy = vi.spyOn(root, 'dispatchEvent');

    root.removed = true;
    await waitForChanges();

    expect(spy).not.toHaveBeenCalled();
  });

  it('AC-6.CH11 When the remove button is clicked once, Then the only event the host dispatches is one au-before-remove', async () => {
    const { root, waitForChanges } = await renderChip('<au-chip removable>TypeScript</au-chip>');
    const dispatched = new Set<Event>();
    const original = root.dispatchEvent.bind(root);
    vi.spyOn(root, 'dispatchEvent').mockImplementation((event: Event) => {
      dispatched.add(event);
      return original(event);
    });

    click(removeOf(root));
    await waitForChanges();

    const custom = Array.from(dispatched, (event) => event.type).filter((type) => type !== 'click');
    expect(custom).toEqual(['au-before-remove']);
  });
});

describe('Given a row of removable chips (focus after removal)', () => {
  const RECT = { x: 0, y: 0, width: 10, height: 10, top: 0, left: 0, right: 10, bottom: 10 };
  let errors: unknown[];
  const onError = (event: Event): void => {
    errors.push((event as ErrorEvent).error ?? event);
  };

  beforeEach(() => {
    // happy-dom has no layout; a chip is "displayed" when it reports a rect.
    vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(
      () => [RECT] as unknown as DOMRectList,
    );
    errors = [];
    window.addEventListener('error', onError);
  });

  afterEach(() => {
    window.removeEventListener('error', onError);
    for (const extra of Array.from(document.querySelectorAll('input#input'))) extra.remove();
  });

  const LIST = (attributes: { a?: string; b?: string; c?: string } = {}): string => `
    <ul>
      <li><au-chip id="a" removable selectable ${attributes.a ?? ''}>A</au-chip></li>
      <li><au-chip id="b" removable selectable ${attributes.b ?? ''}>B</au-chip></li>
      <li><au-chip id="c" removable selectable ${attributes.c ?? ''}>C</au-chip></li>
    </ul>`;

  it('AC-6.CH9 When Delete is pressed on the toggle of #b, Then focus lands on the toggle of #c', async () => {
    const { waitForChanges } = await renderChip(LIST());
    buttonOf(hostById('b')).focus();
    expect(deepActive()).toBe(buttonOf(hostById('b')));

    keydown(buttonOf(hostById('b')), 'Delete');
    await waitForChanges();

    expect(hostById('b').removed).toBe(true);
    expect(deepActive()).toBe(buttonOf(hostById('c')));
  });

  it('AC-6.CH9 When the remove button of the last chip #c is clicked, Then focus lands on the remove button of #b', async () => {
    const { waitForChanges } = await renderChip(LIST());
    removeOf(hostById('c')).focus();

    click(removeOf(hostById('c')));
    await waitForChanges();

    expect(hostById('c').removed).toBe(true);
    expect(deepActive()).toBe(removeOf(hostById('b')));
  });

  it('AC-6.CH9 When #b is disabled and the remove button of #a is removed, Then focus skips #b and lands on the remove button of #c', async () => {
    const { waitForChanges } = await renderChip(LIST({ b: 'disabled' }));
    removeOf(hostById('a')).focus();

    click(removeOf(hostById('a')));
    await waitForChanges();

    expect(deepActive()).toBe(removeOf(hostById('c')));
  });

  it('AC-6.CH9 When the chips are direct siblings in a div, Then the same rules hold', async () => {
    const { waitForChanges } = await renderChip(`
      <div>
        <au-chip id="a" removable selectable>A</au-chip>
        <au-chip id="b" removable selectable>B</au-chip>
        <au-chip id="c" removable selectable>C</au-chip>
      </div>`);
    buttonOf(hostById('b')).focus();
    keydown(buttonOf(hostById('b')), 'Delete');
    await waitForChanges();
    expect(deepActive()).toBe(buttonOf(hostById('c')));

    removeOf(hostById('c')).focus();
    click(removeOf(hostById('c')));
    await waitForChanges();
    // #b is removed by now, so the previous displayed chip is #a.
    expect(deepActive()).toBe(removeOf(hostById('a')));
  });

  it('AC-6.CH9 When #c is not displayed and the toggle of #b is removed, Then focus lands on the toggle of #a', async () => {
    const { waitForChanges } = await renderChip(LIST());
    // An own property: a spy on the instance would also change the prototype's mock for every chip.
    Object.defineProperty(hostById('c'), 'getClientRects', {
      configurable: true,
      value: () => [] as unknown as DOMRectList,
    });
    buttonOf(hostById('b')).focus();

    keydown(buttonOf(hostById('b')), 'Delete');
    await waitForChanges();

    expect(deepActive()).toBe(buttonOf(hostById('a')));
  });

  it('AC-6.CH9 When a chip has no button, Then it is not a neighbor', async () => {
    const { waitForChanges } = await renderChip(`
      <div>
        <au-chip id="a" removable selectable>A</au-chip>
        <au-chip id="b" removable selectable>B</au-chip>
        <au-chip id="c">static</au-chip>
      </div>`);
    buttonOf(hostById('b')).focus();

    keydown(buttonOf(hostById('b')), 'Delete');
    await waitForChanges();

    expect(deepActive()).toBe(buttonOf(hostById('a')));
  });

  it('AC-6.CH10 When a listener removes #b from the DOM at once, Then focus lands on the matching button of #c and nothing throws', async () => {
    const { waitForChanges } = await renderChip(LIST());
    listen('au-before-remove', () => hostById('b').remove());
    removeOf(hostById('b')).focus();

    click(removeOf(hostById('b')));
    await waitForChanges();

    expect(hostById('b')).toBeNull();
    expect(deepActive()).toBe(removeOf(hostById('c')));
    expect(errors).toEqual([]);
  });

  it('AC-6.CH10 When a listener focuses an outside input, Then focus stays on the input', async () => {
    const { waitForChanges } = await renderChip(`${LIST()}<input id="input" />`);
    const input = document.getElementById('input') as HTMLInputElement;
    listen('au-before-remove', () => input.focus());
    buttonOf(hostById('b')).focus();

    keydown(buttonOf(hostById('b')), 'Delete');
    await waitForChanges();

    expect(hostById('b').removed).toBe(true);
    expect(deepActive()).toBe(input);
  });

  it('AC-6.CH10 When a single chip has no neighbor, Then the component does not move focus', async () => {
    const { root, waitForChanges } = await renderChip(
      '<ul><li><au-chip id="only" removable>Only</au-chip></li></ul>',
    );
    expect(root).toBeTruthy();
    const remove = removeOf(hostById('only'));
    remove.focus();

    click(remove);
    await waitForChanges();

    expect(hostById('only').removed).toBe(true);
    expect(deepActive()).toBe(remove);
    expect(errors).toEqual([]);
  });

  it('AC-6.CH10 When a listener cancels, Then focus stays on the original button and no removal happens', async () => {
    const { waitForChanges } = await renderChip(LIST());
    listen('au-before-remove', (event) => event.preventDefault());
    buttonOf(hostById('b')).focus();

    keydown(buttonOf(hostById('b')), 'Delete');
    await waitForChanges();

    expect(hostById('b').removed).toBe(false);
    expect(deepActive()).toBe(buttonOf(hostById('b')));
  });

  it('AC-6.CH9 When focus is not inside the chip, Then the component does not move focus', async () => {
    const { waitForChanges } = await renderChip(`${LIST()}<input id="input" />`);
    const input = document.getElementById('input') as HTMLInputElement;
    input.focus();

    // A removal triggered without focus (for example a synthetic click) must not steal focus.
    click(removeOf(hostById('b')));
    await waitForChanges();

    expect(hostById('b').removed).toBe(true);
    expect(deepActive()).toBe(input);
  });
});
