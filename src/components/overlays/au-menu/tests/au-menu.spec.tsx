import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import {
  dispatchBeforeToggle,
  dispatchToggle,
  installPopoverStub,
  type PopoverStub,
} from '../../../../../tests/helpers/popover-stub';

type MenuHost = HTMLElement & { open: boolean; placement: string };
type ItemHost = HTMLElement & {
  checked: boolean;
  disabled: boolean;
  type: string;
  value?: string;
  group: string;
};

interface RecordedEvent {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: { value?: string; item?: HTMLElement; checked?: boolean | null; reason?: string };
  /** `checked` of the event target's item at dispatch time (for `au-menu-select`). */
  itemCheckedAtDispatch: boolean | undefined;
  /** `host.open` at the time the listener ran. */
  openAtDispatch: boolean | undefined;
}

const EVENT_TYPES = ['au-menu-select', 'au-open', 'au-close', 'au-before-close'];

let stub: PopoverStub;
let restoreFocus: () => void;

/**
 * happy-dom refuses to focus any element whose `disabled` property is true, as if it were a form
 * control. In a browser, a custom element with a `disabled` property and a `tabindex` is focusable,
 * and a disabled menu item must be (MN-D9). The shim hides the property while `focus()` runs.
 */
function allowFocusOfDisabledItems(): () => void {
  const prototype = window.HTMLElement.prototype;
  const original = prototype.focus;
  prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (this.localName !== 'au-menu-item') return original.call(this, options);
    Object.defineProperty(this, 'disabled', { configurable: true, get: () => false });
    try {
      original.call(this, options);
    } finally {
      Reflect.deleteProperty(this, 'disabled');
    }
  };
  return () => {
    prototype.focus = original;
  };
}

beforeEach(() => {
  stub = installPopoverStub();
  restoreFocus = allowFocusOfDisabledItems();
});

afterEach(() => {
  restoreFocus();
  stub.restore();
  vi.restoreAllMocks();
});

function record(target: EventTarget, types: string[] = EVENT_TYPES): RecordedEvent[] {
  const events: RecordedEvent[] = [];
  for (const type of types) {
    target.addEventListener(type, (event) => {
      const detail = (event as CustomEvent).detail as RecordedEvent['detail'];
      events.push({
        type: event.type,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        detail,
        itemCheckedAtDispatch: (detail?.item as ItemHost | undefined)?.checked,
        openAtDispatch: (event.target as MenuHost | null)?.open,
      });
    });
  }
  return events;
}

const ofType = (events: RecordedEvent[], type: string) =>
  events.filter((event) => event.type === type);

/** The F3 fixture of the spec (section 3.6), with a native trigger named by the menu. */
const F3 =
  '<button id="trigger" popovertarget="row-actions" aria-haspopup="menu">Actions</button>' +
  '<au-menu id="row-actions" aria-labelledby="trigger">' +
  '<au-menu-item value="rename">Rename</au-menu-item>' +
  '<au-menu-item value="duplicate">Duplicate</au-menu-item>' +
  '<hr />' +
  '<au-menu-item type="checkbox" value="pin" checked>Pinned</au-menu-item>' +
  '<au-menu-item value="delete" disabled>Delete</au-menu-item>' +
  '</au-menu>';

async function renderMarkup(markup: string) {
  for (const tag of ['au-menu', 'au-menu-item']) {
    expect(customElements.get(tag), `${tag} must be a registered custom element`).toBeDefined();
  }
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  const wrapper = result.root as HTMLElement;
  const menu = wrapper.querySelector('au-menu') as MenuHost;
  const item = (value: string) =>
    wrapper.querySelector(`au-menu-item[value="${value}"]`) as ItemHost;
  return {
    ...result,
    wrapper,
    menu,
    trigger: wrapper.querySelector('[popovertarget]') as HTMLElement,
    item,
    items: Array.from(wrapper.querySelectorAll('au-menu-item')) as ItemHost[],
  };
}

/** F3 opened through the API, with the event log and the stub history cleared. */
async function renderOpen(markup = F3) {
  const result = await renderMarkup(markup);
  result.menu.open = true;
  await result.waitForChanges();
  stub.showPopover.mockClear();
  stub.hidePopover.mockClear();
  const events = record(document);
  return { ...result, events };
}

function keydown(
  target: EventTarget,
  key: string,
  modifiers: { ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean; metaKey?: boolean } = {},
): Event {
  const doc = (target as Document).ownerDocument ?? (target as Document);
  const EventConstructor = doc.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  const event = new EventConstructor('keydown', {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  Object.defineProperty(event, 'key', { value: key });
  for (const [name, value] of Object.entries(modifiers)) {
    Object.defineProperty(event, name, { value });
  }
  target.dispatchEvent(event);
  return event;
}

function click(target: EventTarget): void {
  const doc = (target as Document).ownerDocument ?? (target as Document);
  const EventConstructor = doc.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(
    new EventConstructor('click', { bubbles: true, cancelable: true, composed: true }),
  );
}

describe('Given au-menu and au-menu-item structure (F3)', () => {
  it('AC-7.MN2 When rendered, Then the menu host is a popover="auto" with role="menu" and the items carry their roles', async () => {
    const { menu, item } = await renderMarkup(F3);

    expect(menu).toHaveAttribute('popover', 'auto');
    expect(menu).toHaveAttribute('role', 'menu');
    for (const value of ['rename', 'duplicate', 'delete']) {
      expect(item(value)).toHaveAttribute('role', 'menuitem');
    }
    expect(item('pin')).toHaveAttribute('role', 'menuitemcheckbox');
    expect(item('pin')).toHaveAttribute('aria-checked', 'true');
  });

  it('AC-7.MN2 When an item is disabled, Then it has aria-disabled="true" and tabindex="-1", and the others only the tabindex', async () => {
    const { item } = await renderMarkup(F3);

    expect(item('delete')).toHaveAttribute('aria-disabled', 'true');
    expect(item('delete')).toHaveAttribute('tabindex', '-1');
    expect(item('delete').disabled).toBe(true);
    for (const value of ['rename', 'duplicate', 'pin']) {
      expect(item(value)).toHaveAttribute('tabindex', '-1');
      expect(item(value).hasAttribute('aria-disabled')).toBe(false);
    }
  });

  it('AC-7.MN2 When a consumer writes role="list" on the menu host, Then it is overwritten with menu', async () => {
    const { menu } = await renderMarkup(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" role="list" aria-labelledby="trigger"><au-menu-item>One</au-menu-item></au-menu>',
    );

    expect(menu).toHaveAttribute('role', 'menu');
  });

  it('AC-7.MN2 When a checkable item is rendered, Then it has a check part, and a plain item has none', async () => {
    const { item } = await renderMarkup(F3);

    expect(item('pin').shadowRoot?.querySelector('[part=check]')).not.toBeNull();
    expect(item('rename').shadowRoot?.querySelector('[part=check]')).toBeNull();
  });

  it('AC-7.MN2 When the menu has no item, Then the host is focusable with tabindex="-1" (MN-D5)', async () => {
    const { menu } = await renderMarkup(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" aria-labelledby="trigger"></au-menu>',
    );

    expect(menu).toHaveAttribute('tabindex', '-1');
  });

  it('AC-7.MN3 When an item has no value and the text is padded, Then its value in au-menu-select is the trimmed text', async () => {
    const { wrapper, menu, waitForChanges } = await renderMarkup(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" aria-labelledby="trigger"><au-menu-item>  Rename  </au-menu-item></au-menu>',
    );
    menu.open = true;
    await waitForChanges();
    const events = record(document, ['au-menu-select']);

    click(wrapper.querySelector('au-menu-item') as HTMLElement);

    expect(events[0]?.detail.value).toBe('Rename');
  });

  it('AC-7.MN3 When an item has type="bogus", Then it renders role="menuitem"', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { wrapper } = await renderMarkup(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" aria-labelledby="trigger"><au-menu-item type="bogus">One</au-menu-item></au-menu>',
    );

    expect(wrapper.querySelector('au-menu-item')).toHaveAttribute('role', 'menuitem');
    expect(wrapper.querySelector('au-menu-item')?.hasAttribute('aria-checked')).toBe(false);
  });
});

describe('Given au-menu activation (F3 open)', () => {
  it('AC-7.MN4 When a plain item is clicked, Then one au-menu-select is recorded, then the menu closes with reason select', async () => {
    const { menu, item, events, waitForChanges } = await renderOpen();

    click(item('rename'));
    await waitForChanges();

    const selects = ofType(events, 'au-menu-select');
    expect(selects).toHaveLength(1);
    expect(selects[0]?.detail).toEqual({ value: 'rename', item: item('rename'), checked: null });
    expect(selects[0]?.bubbles).toBe(true);
    expect(selects[0]?.composed).toBe(true);
    expect(selects[0]?.cancelable).toBe(false);
    expect(selects[0]?.openAtDispatch).toBe(true);
    expect(menu.open).toBe(false);
    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([{ reason: 'select' }]);
    expect(events.map((event) => event.type)).toEqual(['au-menu-select', 'au-close']);
  });

  it('AC-7.MN4 When a disabled item is clicked, Then nothing is recorded and the menu stays open', async () => {
    const { menu, item, events, waitForChanges } = await renderOpen();

    click(item('delete'));
    await waitForChanges();

    expect(ofType(events, 'au-menu-select')).toHaveLength(0);
    expect(menu.open).toBe(true);
  });

  it('AC-7.MN4 When a close is not requested by the menu, Then no au-before-close is dispatched', async () => {
    const { menu, events, waitForChanges } = await renderOpen();

    dispatchBeforeToggle(menu, { oldState: 'open', newState: 'closed' });
    dispatchToggle(menu, { oldState: 'open', newState: 'closed' });
    await waitForChanges();

    expect(ofType(events, 'au-before-close')).toHaveLength(0);
    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([
      { reason: 'light-dismiss' },
    ]);
    expect(menu.open).toBe(false);
  });

  it('AC-7.MN5 When the checked checkbox item is clicked, Then it is unchecked at dispatch time and the detail says so', async () => {
    const { item, events, waitForChanges } = await renderOpen();

    click(item('pin'));
    await waitForChanges();

    const select = ofType(events, 'au-menu-select')[0];
    expect(select?.detail.checked).toBe(false);
    expect(select?.itemCheckedAtDispatch).toBe(false);
    expect(item('pin').checked).toBe(false);
    expect(item('pin')).toHaveAttribute('aria-checked', 'false');
  });

  it('AC-7.MN5 When a radio item is clicked, Then it is checked and the others of its group are cleared, but other groups are not', async () => {
    const { item, menu, events, waitForChanges } = await renderOpen(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" aria-labelledby="trigger">' +
        '<au-menu-item type="radio" group="sort" value="asc" checked>Asc</au-menu-item>' +
        '<au-menu-item type="radio" group="sort" value="desc">Desc</au-menu-item>' +
        '<au-menu-item type="radio" group="other" value="x" checked>X</au-menu-item>' +
        '</au-menu>',
    );

    click(item('desc'));
    await waitForChanges();

    expect(item('desc').checked).toBe(true);
    expect(item('desc')).toHaveAttribute('role', 'menuitemradio');
    expect(item('desc')).toHaveAttribute('aria-checked', 'true');
    expect(item('asc').checked).toBe(false);
    expect(item('x').checked).toBe(true);
    expect(ofType(events, 'au-menu-select')[0]?.detail.checked).toBe(true);
    expect(menu.open).toBe(false);
  });
});

describe('Given au-menu keyboard activation (F3 open)', () => {
  it('AC-7.MN6 When Space is pressed on a checkbox item, Then it toggles, one au-menu-select is recorded, the key is prevented and the menu stays open', async () => {
    const { menu, item, events, waitForChanges } = await renderOpen();
    item('pin').focus();

    const event = keydown(item('pin'), ' ');
    await waitForChanges();

    expect(item('pin').checked).toBe(false);
    expect(ofType(events, 'au-menu-select')).toHaveLength(1);
    expect(event.defaultPrevented).toBe(true);
    expect(menu.open).toBe(true);
  });

  it('AC-7.MN6 When Enter is pressed on a plain item, Then a click reaches the item and the menu closes', async () => {
    const { menu, item, events, waitForChanges } = await renderOpen();
    const clicks: Event[] = [];
    item('rename').addEventListener('click', (event) => clicks.push(event));
    item('rename').focus();

    const event = keydown(item('rename'), 'Enter');
    await waitForChanges();

    expect(clicks).toHaveLength(1);
    expect(event.defaultPrevented).toBe(true);
    expect(ofType(events, 'au-menu-select')).toHaveLength(1);
    expect(menu.open).toBe(false);
  });

  it('AC-7.MN6 When Space is pressed on a plain item, Then the menu closes, and when it is pressed on a disabled item, Then nothing happens but the key is prevented', async () => {
    const first = await renderOpen();
    keydown(first.item('rename'), ' ');
    await first.waitForChanges();
    expect(first.menu.open).toBe(false);
    first.wrapper.remove();

    const second = await renderOpen();
    const event = keydown(second.item('delete'), ' ');
    await second.waitForChanges();
    expect(second.menu.open).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(ofType(second.events, 'au-menu-select')).toHaveLength(0);
  });

  it('AC-7.MN6 When Space is pressed on an item with an unsupported type, Then it acts as a plain item and the menu closes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { item, menu, events, waitForChanges } = await renderOpen(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" aria-labelledby="trigger">' +
        '<au-menu-item type="bogus" value="x">X</au-menu-item>' +
        '</au-menu>',
    );

    keydown(item('x'), ' ');
    await waitForChanges();

    expect(ofType(events, 'au-menu-select')[0]?.detail.checked).toBeNull();
    expect(menu.open).toBe(false);
  });

  it('AC-7.MN6 When Enter is pressed on a radio item, Then it is checked and the menu closes', async () => {
    const { item, menu, waitForChanges } = await renderOpen(
      '<button id="trigger" popovertarget="m" aria-haspopup="menu">A</button>' +
        '<au-menu id="m" aria-labelledby="trigger">' +
        '<au-menu-item type="radio" value="a" checked>A</au-menu-item>' +
        '<au-menu-item type="radio" value="b">B</au-menu-item>' +
        '</au-menu>',
    );

    keydown(item('b'), 'Enter');
    await waitForChanges();

    expect(item('b').checked).toBe(true);
    expect(item('a').checked).toBe(false);
    expect(menu.open).toBe(false);
  });
});

describe('Given au-menu focus and keys (F3 open)', () => {
  const focused = () => document.activeElement;

  it('AC-7.MN7 When the menu opens, Then the first item is focused', async () => {
    const { item } = await renderOpen();

    expect(focused()).toBe(item('rename'));
  });

  it('AC-7.MN7 When ArrowDown is pressed on the first item, Then the second item is focused and the key is prevented', async () => {
    const { item } = await renderOpen();

    const event = keydown(item('rename'), 'ArrowDown');

    expect(focused()).toBe(item('duplicate'));
    expect(event.defaultPrevented).toBe(true);
  });

  it('AC-7.MN7 When ArrowUp is pressed on the first item, Then focus wraps to the disabled last item', async () => {
    const { item } = await renderOpen();

    keydown(item('rename'), 'ArrowUp');

    expect(focused()).toBe(item('delete'));
  });

  it('AC-7.MN7 When End and Home are pressed, Then the last and the first item are focused', async () => {
    const { item } = await renderOpen();

    keydown(item('rename'), 'End');
    expect(focused()).toBe(item('delete'));
    keydown(item('delete'), 'Home');
    expect(focused()).toBe(item('rename'));
  });

  it('AC-7.MN7 When d and then e are pressed within 500 ms, Then the Delete item is focused', async () => {
    const { item } = await renderOpen();
    item('rename').focus();

    keydown(focused() as Element, 'd');
    expect(focused()).toBe(item('duplicate'));
    keydown(focused() as Element, 'e');
    expect(focused()).toBe(item('delete'));
  });

  it('AC-7.MN7 When the same letter is pressed twice, Then focus cycles to the next match', async () => {
    const { item } = await renderOpen();
    vi.useFakeTimers();
    try {
      item('rename').focus();

      keydown(focused() as Element, 'd');
      expect(focused()).toBe(item('duplicate'));
      keydown(focused() as Element, 'd');
      expect(focused()).toBe(item('delete'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('AC-7.MN7 When 500 ms pass between two letters, Then the buffer restarts', async () => {
    const { item } = await renderOpen();
    vi.useFakeTimers();
    try {
      item('rename').focus();

      keydown(focused() as Element, 'd');
      expect(focused()).toBe(item('duplicate'));
      vi.advanceTimersByTime(600);
      keydown(focused() as Element, 'p');
      expect(focused()).toBe(item('pin'));
    } finally {
      vi.useRealTimers();
    }
  });

  it('AC-7.MN7 When a key is pressed with ctrlKey, Then nothing moves and nothing is prevented', async () => {
    const { item } = await renderOpen();

    const arrow = keydown(item('rename'), 'ArrowDown', { ctrlKey: true });
    const letter = keydown(item('rename'), 'd', { ctrlKey: true });

    expect(focused()).toBe(item('rename'));
    expect(arrow.defaultPrevented).toBe(false);
    expect(letter.defaultPrevented).toBe(false);
  });

  it('AC-7.MN7 When ArrowLeft and ArrowRight are pressed, Then nothing moves (no submenus)', async () => {
    const { item } = await renderOpen();

    const left = keydown(item('rename'), 'ArrowLeft');
    const right = keydown(item('rename'), 'ArrowRight');

    expect(focused()).toBe(item('rename'));
    expect(left.defaultPrevented).toBe(false);
    expect(right.defaultPrevented).toBe(false);
  });

  it('AC-7.MN7 When Tab is pressed on an item, Then the menu closes with reason tab and the key is not prevented', async () => {
    const { menu, item, events, waitForChanges } = await renderOpen();

    const event = keydown(item('duplicate'), 'Tab');
    await waitForChanges();

    expect(menu.open).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(ofType(events, 'au-close').map((entry) => entry.detail)).toEqual([{ reason: 'tab' }]);
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
  });

  it('AC-7.MN7 When Shift+Tab is pressed on an item, Then the menu closes with reason tab', async () => {
    const { menu, item, events, waitForChanges } = await renderOpen();

    const event = keydown(item('duplicate'), 'Tab', { shiftKey: true });
    await waitForChanges();

    expect(menu.open).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    expect(ofType(events, 'au-close').map((entry) => entry.detail)).toEqual([{ reason: 'tab' }]);
  });
});

describe('Given au-menu opened from the trigger keys', () => {
  it('AC-7.MN7 When ArrowDown is pressed on the closed trigger, Then the menu opens anchored to it and the first item is focused', async () => {
    const { menu, trigger, item, waitForChanges } = await renderMarkup(F3);

    const event = keydown(trigger, 'ArrowDown');
    await waitForChanges();

    expect(event.defaultPrevented).toBe(true);
    expect(menu.open).toBe(true);
    expect(stub.showPopover).toHaveBeenCalledWith({ source: trigger });
    expect(document.activeElement).toBe(item('rename'));
  });

  it('AC-7.MN7 When ArrowUp is pressed on the closed trigger, Then the menu opens with the last item focused', async () => {
    const { menu, trigger, item, waitForChanges } = await renderMarkup(F3);

    keydown(trigger, 'ArrowUp');
    await waitForChanges();

    expect(menu.open).toBe(true);
    expect(document.activeElement).toBe(item('delete'));
  });

  it('AC-7.MN7 When ArrowDown is pressed on the trigger with Alt held, or while the menu is open, Then nothing is prevented', async () => {
    const { menu, trigger, waitForChanges } = await renderMarkup(F3);

    const withAlt = keydown(trigger, 'ArrowDown', { altKey: true });
    expect(withAlt.defaultPrevented).toBe(false);
    expect(menu.open).toBe(false);

    menu.open = true;
    await waitForChanges();
    const whileOpen = keydown(trigger, 'ArrowDown');
    expect(whileOpen.defaultPrevented).toBe(false);
  });
});

describe('Given au-menu code changes', () => {
  it('AC-7.MN8 When checked, disabled and open change from code, Then no au-menu-select is dispatched', async () => {
    const { menu, item, waitForChanges } = await renderMarkup(F3);
    const dispatch = vi.spyOn(menu, 'dispatchEvent');
    const events = record(document, ['au-menu-select']);

    item('pin').checked = false;
    item('delete').disabled = false;
    menu.open = true;
    await waitForChanges();
    menu.open = false;
    await waitForChanges();

    expect(events).toHaveLength(0);
    expect(dispatch.mock.calls.filter((call) => call[0]?.type === 'au-menu-select')).toHaveLength(
      0,
    );
  });

  it('AC-7.MN8 When disabled changes from code, Then aria-disabled follows it', async () => {
    const { item, waitForChanges } = await renderMarkup(F3);

    item('delete').disabled = false;
    item('rename').disabled = true;
    await waitForChanges();

    expect(item('delete').hasAttribute('aria-disabled')).toBe(false);
    expect(item('rename')).toHaveAttribute('aria-disabled', 'true');
  });

  it('AC-7.MN8 When open is set from code, Then au-open and au-close report the api reason, in order', async () => {
    const { menu, waitForChanges } = await renderMarkup(F3);
    const events = record(document, ['au-open', 'au-close']);

    menu.open = true;
    await waitForChanges();
    menu.open = false;
    await waitForChanges();

    expect(events.map((event) => event.type)).toEqual(['au-open', 'au-close']);
    expect(events[1]?.detail).toEqual({ reason: 'api' });
  });
});
