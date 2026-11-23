import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import {
  dispatchBeforeToggle,
  dispatchToggle,
  installPopoverStub,
  type PopoverStub,
} from '../../../../../tests/helpers/popover-stub';

type PopoverHost = HTMLElement & {
  open: boolean;
  placement: string;
  show(): Promise<void>;
  hide(): Promise<void>;
};

interface RecordedEvent {
  type: string;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  detail: unknown;
  /** `host.open` at the time the listener ran. */
  openAtDispatch: boolean | undefined;
}

const EVENT_TYPES = ['au-open', 'au-close', 'au-before-close'];

let stub: PopoverStub;

beforeEach(() => {
  stub = installPopoverStub();
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
});

/** Record the popover's public events with the properties the contract documents. */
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
        openAtDispatch: (event.target as PopoverHost | null)?.open,
      });
    });
  }
  return events;
}

const ofType = (events: RecordedEvent[], type: string) =>
  events.filter((event) => event.type === type);

/** Render markup, wait for hydration and return the wrapper, the popover and the first trigger. */
async function renderMarkup(markup: string) {
  expect(
    customElements.get('au-popover'),
    'au-popover must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  const wrapper = result.root as HTMLElement;
  return {
    ...result,
    wrapper,
    popover: wrapper.querySelector('au-popover') as PopoverHost,
    trigger: wrapper.querySelector('[popovertarget]') as HTMLElement | null,
  };
}

const TRIGGER = '<button id="t" popovertarget="p">Open</button>';

/** A popover with its native `[popovertarget]` trigger, closed, with events recorded. */
async function renderClosed(attributes = '') {
  const events = record(document);
  const result = await renderMarkup(`${TRIGGER}<au-popover id="p" ${attributes}>Body</au-popover>`);
  return { ...result, events };
}

/** The same, opened through the API, with the stub call history cleared. */
async function renderOpen() {
  const result = await renderClosed();
  result.popover.open = true;
  await result.waitForChanges();
  stub.showPopover.mockClear();
  stub.hidePopover.mockClear();
  result.events.length = 0;
  return result;
}

function keydown(target: EventTarget, key: string): void {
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
  target.dispatchEvent(event);
}

function pointerdown(target: EventTarget): void {
  const doc = (target as Document).ownerDocument ?? (target as Document);
  const EventConstructor = doc.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor('pointerdown', { bubbles: true, composed: true }));
}

describe('Given au-popover structure', () => {
  it('AC-4.P6 When rendered with the Popover API supported, Then the host is a popover="auto" with no role and a default placement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { popover } = await renderMarkup('<au-popover id="p">Body</au-popover>');

    expect(popover).toHaveAttribute('popover', 'auto');
    expect(popover.hasAttribute('role')).toBe(false);
    expect(popover).toHaveAttribute('placement', 'bottom-start');
    expect(popover.hasAttribute('open')).toBe(false);
    const shadow = popover.shadowRoot as ShadowRoot;
    expect(shadow.querySelector('slot:not([name])')).not.toBeNull();
    expect(shadow.querySelectorAll('[part]').length).toBe(0);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-4.P6 When the markup carries popover="manual", Then the host ends with popover="auto"', async () => {
    const { popover } = await renderMarkup('<au-popover id="p" popover="manual">Body</au-popover>');
    expect(popover).toHaveAttribute('popover', 'auto');
  });

  it('AC-4.P16 When placement is unsupported, Then the attribute is kept as written', async () => {
    const { popover } = await renderMarkup(
      '<au-popover id="p" placement="bogus">Body</au-popover>',
    );
    expect(popover).toHaveAttribute('placement', 'bogus');
  });

  it('AC-4.P16 When each supported placement is set, Then it is reflected as written', async () => {
    for (const placement of [
      'top',
      'top-start',
      'top-end',
      'bottom',
      'bottom-start',
      'bottom-end',
      'start',
      'end',
    ]) {
      const { popover } = await renderMarkup(
        `<au-popover id="p" placement="${placement}">Body</au-popover>`,
      );
      expect(popover).toHaveAttribute('placement', placement);
    }
  });
});

describe('Given au-popover open state', () => {
  it('AC-4.P8 When open is set to true, Then showPopover is called once with the trigger as source and one au-open fires', async () => {
    const { popover, trigger, events, waitForChanges } = await renderClosed();

    popover.open = true;
    await waitForChanges();

    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]).toEqual({ source: trigger });
    const opens = ofType(events, 'au-open');
    expect(opens.length).toBe(1);
    expect(opens[0]).toMatchObject({
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: null,
    });
    expect(popover).toHaveAttribute('open');
  });

  it('AC-4.P8 When open is set to true again or show() is awaited, Then there are no further calls or events', async () => {
    const { popover, events, waitForChanges } = await renderClosed();
    popover.open = true;
    await waitForChanges();

    popover.open = true;
    await waitForChanges();
    await popover.show();
    await waitForChanges();

    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(ofType(events, 'au-open').length).toBe(1);
  });

  it('AC-4.P9 When the last native opening had a second trigger as source, Then the next open anchors to it, then to the first trigger, then to nothing with one warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { wrapper, popover, trigger, waitForChanges } = await renderMarkup(
      `${TRIGGER}<button id="second" popovertarget="p">Second</button><au-popover id="p">Body</au-popover>`,
    );
    const second = wrapper.querySelector('#second') as HTMLElement;

    // A native invoker click: the platform opens it with the second trigger as source.
    dispatchBeforeToggle(popover, {
      oldState: 'closed',
      newState: 'open',
      source: second,
      cancelable: true,
    });
    dispatchToggle(popover, { oldState: 'closed', newState: 'open', source: second });
    await waitForChanges();
    await popover.hide();
    await waitForChanges();
    stub.showPopover.mockClear();

    await popover.show();
    await waitForChanges();
    expect(stub.showPopover.mock.calls.at(-1)?.[0]).toEqual({ source: second });

    await popover.hide();
    second.remove();
    await waitForChanges();
    await popover.show();
    await waitForChanges();
    expect(stub.showPopover.mock.calls.at(-1)?.[0]).toEqual({ source: trigger });
    expect(warn).not.toHaveBeenCalled();

    await popover.hide();
    (trigger as HTMLElement).remove();
    await waitForChanges();
    stub.showPopover.mockClear();
    await popover.show();
    await waitForChanges();
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]?.source).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('au-popover');
    expect(String(warn.mock.calls[0]?.[0])).toContain('anchor');
  });

  it('AC-4.P10 When hide() is awaited on an open popover, Then hidePopover is called once and one au-close fires with reason api and no au-before-close', async () => {
    const { popover, events, waitForChanges } = await renderOpen();

    await popover.hide();
    await waitForChanges();

    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
    expect(ofType(events, 'au-before-close').length).toBe(0);
    expect(popover.open).toBe(false);
    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([{ reason: 'api' }]);

    await popover.hide();
    await waitForChanges();
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
    expect(ofType(events, 'au-close').length).toBe(1);
  });

  it('AC-4.P10 When open is set to false on an open popover, Then au-close has reason api', async () => {
    const { popover, events, waitForChanges } = await renderOpen();

    popover.open = false;
    await waitForChanges();

    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([{ reason: 'api' }]);
    expect(ofType(events, 'au-before-close').length).toBe(0);
  });
});

describe('Given au-popover native invokers', () => {
  it('AC-4.P11 When a native opening beforetoggle and toggle arrive, Then open becomes true, showPopover is not called and one au-open fires', async () => {
    const { popover, trigger, events, waitForChanges } = await renderClosed();

    dispatchBeforeToggle(popover, {
      oldState: 'closed',
      newState: 'open',
      source: trigger,
      cancelable: true,
    });
    dispatchToggle(popover, { oldState: 'closed', newState: 'open', source: trigger });
    await waitForChanges();

    expect(popover.open).toBe(true);
    expect(popover).toHaveAttribute('open');
    expect(stub.showPopover).not.toHaveBeenCalled();
    expect(ofType(events, 'au-open').length).toBe(1);
  });

  it('AC-4.P12 When a native closing beforetoggle with a source arrives, Then au-before-close fires non-cancelable with reason trigger before open is synced', async () => {
    const { popover, trigger, events, waitForChanges } = await renderOpen();
    popover.addEventListener('au-before-close', (event) => event.preventDefault());

    dispatchBeforeToggle(popover, { oldState: 'open', newState: 'closed', source: trigger });
    await waitForChanges();

    const before = ofType(events, 'au-before-close');
    expect(before.length).toBe(1);
    expect(before[0]).toMatchObject({
      bubbles: true,
      composed: true,
      cancelable: false,
      detail: { reason: 'trigger' },
      openAtDispatch: true,
    });
    expect(popover.open).toBe(false);
    expect(stub.hidePopover).not.toHaveBeenCalled();

    dispatchToggle(popover, { oldState: 'open', newState: 'closed', source: trigger });
    await waitForChanges();
    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([
      { reason: 'trigger' },
    ]);
  });

  it('AC-4.P13 When an Escape keydown precedes a sourceless closing beforetoggle, Then the reason is escape on both events', async () => {
    const { popover, events, waitForChanges } = await renderOpen();

    keydown(document, 'Escape');
    dispatchBeforeToggle(popover, { oldState: 'open', newState: 'closed', source: null });
    dispatchToggle(popover, { oldState: 'open', newState: 'closed', source: null });
    await waitForChanges();

    expect(ofType(events, 'au-before-close').map((event) => event.detail)).toEqual([
      { reason: 'escape' },
    ]);
    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([{ reason: 'escape' }]);
  });

  it('AC-4.P13 When a sourceless closing beforetoggle arrives with no keydown, Then the reason is light-dismiss', async () => {
    const { popover, events, waitForChanges } = await renderOpen();

    dispatchBeforeToggle(popover, { oldState: 'open', newState: 'closed', source: null });
    dispatchToggle(popover, { oldState: 'open', newState: 'closed', source: null });
    await waitForChanges();

    expect(ofType(events, 'au-before-close').map((event) => event.detail)).toEqual([
      { reason: 'light-dismiss' },
    ]);
    expect(ofType(events, 'au-close').map((event) => event.detail)).toEqual([
      { reason: 'light-dismiss' },
    ]);
  });

  it('AC-4.P13 When an Escape keydown is followed by a pointerdown, Then a sourceless close is a light-dismiss', async () => {
    const { popover, events, waitForChanges } = await renderOpen();

    keydown(document, 'Escape');
    pointerdown(document);
    dispatchBeforeToggle(popover, { oldState: 'open', newState: 'closed', source: null });
    await waitForChanges();

    expect(ofType(events, 'au-before-close').map((event) => event.detail)).toEqual([
      { reason: 'light-dismiss' },
    ]);
  });

  it('AC-4.P13 When a non-Escape keydown follows an Escape keydown, Then the escape flag is cleared', async () => {
    const { popover, events, waitForChanges } = await renderOpen();

    keydown(document, 'Escape');
    keydown(document, 'a');
    dispatchBeforeToggle(popover, { oldState: 'open', newState: 'closed', source: null });
    await waitForChanges();

    expect(ofType(events, 'au-before-close').map((event) => event.detail)).toEqual([
      { reason: 'light-dismiss' },
    ]);
  });

  it('AC-4.P14 When a closing toggle is followed by a second closed toggle, Then exactly one au-close fires', async () => {
    const { popover, trigger, events, waitForChanges } = await renderOpen();

    dispatchBeforeToggle(popover, { oldState: 'open', newState: 'closed', source: trigger });
    dispatchToggle(popover, { oldState: 'open', newState: 'closed', source: trigger });
    dispatchToggle(popover, { oldState: 'open', newState: 'closed', source: trigger });
    await waitForChanges();

    expect(ofType(events, 'au-close').length).toBe(1);
  });

  it('AC-4.P14 When open is set true then false in one task and one coalesced toggle arrives, Then no au-open and no au-close fire', async () => {
    stub.deferToggle = true;
    const { popover, events, waitForChanges } = await renderClosed();

    popover.open = true;
    popover.open = false;
    await waitForChanges();
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
    dispatchToggle(popover, { oldState: 'closed', newState: 'closed' });
    await waitForChanges();

    expect(ofType(events, 'au-open').length).toBe(0);
    expect(ofType(events, 'au-close').length).toBe(0);
  });
});

describe('Given au-popover loading and reconnecting', () => {
  it('AC-4.P15 When it loads with open, Then showPopover is called once with the trigger as source and one au-open fires', async () => {
    const events = record(document);
    const { popover, trigger } = await renderMarkup(
      `${TRIGGER}<au-popover id="p" open>Body</au-popover>`,
    );

    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]).toEqual({ source: trigger });
    expect(ofType(events, 'au-open').length).toBe(1);
    expect(popover.open).toBe(true);
  });

  it('AC-4.P15 When an open popover is removed and appended again, Then it is shown once more with the remembered source and no event fires', async () => {
    const events = record(document);
    const { wrapper, popover, trigger, waitForChanges } = await renderMarkup(
      `${TRIGGER}<au-popover id="p" open>Body</au-popover>`,
    );
    stub.showPopover.mockClear();
    events.length = 0;

    popover.remove();
    wrapper.appendChild(popover);
    await waitForChanges();

    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]).toEqual({ source: trigger });
    expect(events.length).toBe(0);
    expect(popover.open).toBe(true);
  });
});
