import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import {
  dispatchBeforeToggle,
  installPopoverStub,
  type PopoverStub,
} from '../../../../../tests/helpers/popover-stub';

type TooltipHost = HTMLElement & {
  open: boolean;
  htmlFor?: string;
  placement: string;
  show(): Promise<void>;
  hide(): Promise<void>;
};

let stub: PopoverStub;

beforeEach(() => {
  // Popover API, `hint` and anchor positioning are all supported.
  stub = installPopoverStub();
});

afterEach(() => {
  vi.useRealTimers();
  stub.restore();
  vi.restoreAllMocks();
});

/** Build an event from the target's owning document (see docs/TESTING.md). */
function createEvent(target: Element, type: string, props: Record<string, unknown> = {}): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  const event = new EventConstructor(type, { bubbles: false, cancelable: true, composed: true });
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(event, key, { value });
  }
  return event;
}

const pointer = (target: Element, type: 'pointerenter' | 'pointerleave', pointerType = 'mouse') =>
  target.dispatchEvent(createEvent(target, type, { pointerType }));

function keydown(key: string): Event {
  const event = createEvent(document.documentElement, 'keydown', { key });
  Object.defineProperty(event, 'bubbles', { value: true });
  document.dispatchEvent(event);
  return event;
}

const VALID = `<button id="b" aria-describedby="tip">B</button><au-tooltip id="tip" for="b">Saves</au-tooltip>`;

/** Render markup, wait for hydration and return the wrapper, the tooltip and the triggers. */
async function renderMarkup(markup: string) {
  expect(
    customElements.get('au-tooltip'),
    'au-tooltip must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<div>${markup}</div>`);
  await result.waitForChanges();
  const wrapper = result.root as HTMLElement;
  return {
    ...result,
    wrapper,
    tooltip: wrapper.querySelector('au-tooltip') as TooltipHost,
    b: wrapper.querySelector('#b') as HTMLElement,
    c: wrapper.querySelector('#c') as HTMLElement | null,
  };
}

describe('Given au-tooltip structure and warnings', () => {
  it('AC-4.T2 When the API and hint are supported, Then the host is a hint popover with role tooltip and a default placement', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { tooltip } = await renderMarkup(VALID);

    expect(tooltip).toHaveAttribute('popover', 'hint');
    expect(tooltip).toHaveAttribute('role', 'tooltip');
    expect(tooltip).toHaveAttribute('placement', 'top');
    expect(tooltip.hasAttribute('tabindex')).toBe(false);
    expect(tooltip.hasAttribute('open')).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-4.T2 When the markup carries a role and a popover value, Then the component overwrites them', async () => {
    const { tooltip } = await renderMarkup(
      `<button id="b" aria-describedby="tip">B</button><au-tooltip id="tip" for="b" role="note" popover="auto">Saves</au-tooltip>`,
    );
    expect(tooltip).toHaveAttribute('role', 'tooltip');
    expect(tooltip).toHaveAttribute('popover', 'hint');
  });

  it('AC-4.T4 When for does not resolve, Then one warning names au-tooltip and for', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderMarkup('<au-tooltip id="tip" for="missing">Saves</au-tooltip>');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('au-tooltip');
    expect(String(warn.mock.calls[0]?.[0])).toContain('for');
  });

  it('AC-4.T4 When the trigger has no aria-describedby, Then one warning names aria-describedby and the trigger is not changed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { b } = await renderMarkup(
      '<button id="b">B</button><au-tooltip id="tip" for="b">Saves</au-tooltip>',
    );

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('aria-describedby');
    expect(b.getAttributeNames().sort()).toEqual(['id']);
  });

  it('AC-4.T4 When the trigger lists other ids only, Then the warning is the same', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderMarkup(
      '<button id="b" aria-describedby="other">B</button><au-tooltip id="tip" for="b">Saves</au-tooltip>',
    );

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('aria-describedby');
  });

  it('AC-4.T4 When the tooltip has no id, Then one warning names id', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderMarkup('<button id="b">B</button><au-tooltip for="b">Saves</au-tooltip>');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('id');
    expect(String(warn.mock.calls[0]?.[0])).toContain('au-tooltip');
  });

  it('AC-4.T4 When a valid setup is re-rendered after a placement change, Then no warning is logged', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { tooltip, waitForChanges } = await renderMarkup(VALID);

    tooltip.placement = 'bottom';
    await waitForChanges();

    expect(warn).not.toHaveBeenCalled();
  });
});

describe('Given au-tooltip hover', () => {
  it('AC-4.T5 When a mouse pointer enters the trigger, Then it shows at 500 ms and hides 150 ms after the pointer leaves', async () => {
    const { tooltip, b } = await renderMarkup(VALID);
    vi.useFakeTimers();

    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(499);
    expect(stub.showPopover).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]).toEqual({ source: b });
    expect(tooltip.open).toBe(true);

    pointer(b, 'pointerleave');
    vi.advanceTimersByTime(149);
    expect(tooltip.open).toBe(true);
    expect(stub.hidePopover).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
    expect(tooltip.open).toBe(false);
  });

  it('AC-4.T5 When the pointer is a touch, Then nothing is shown after 1000 ms', async () => {
    const { tooltip, b } = await renderMarkup(VALID);
    vi.useFakeTimers();

    pointer(b, 'pointerenter', 'touch');
    vi.advanceTimersByTime(1000);

    expect(stub.showPopover).not.toHaveBeenCalled();
    expect(tooltip.open).toBe(false);
  });

  it('AC-4.T6 When the pointer moves from the trigger onto the tooltip within the grace period, Then it stays open until it leaves the tooltip', async () => {
    const { tooltip, b } = await renderMarkup(VALID);
    vi.useFakeTimers();
    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(500);
    expect(tooltip.open).toBe(true);

    pointer(b, 'pointerleave');
    vi.advanceTimersByTime(100);
    pointer(tooltip, 'pointerenter');
    vi.advanceTimersByTime(1000);
    expect(tooltip.open).toBe(true);
    expect(stub.hidePopover).not.toHaveBeenCalled();

    pointer(tooltip, 'pointerleave');
    vi.advanceTimersByTime(149);
    expect(tooltip.open).toBe(true);
    vi.advanceTimersByTime(1);
    expect(tooltip.open).toBe(false);
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
  });
});

describe('Given au-tooltip hint mode dismissal', () => {
  it('AC-4.T8 When Escape is pressed in hint mode, Then the keydown is left to the platform and a native close dismisses the tooltip until the hover ends', async () => {
    const { tooltip, b } = await renderMarkup(VALID);
    vi.useFakeTimers();
    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(500);
    expect(tooltip.open).toBe(true);

    const escape = keydown('Escape');
    expect(escape.defaultPrevented).toBe(false);

    // The platform closes the hint popover: a closing beforetoggle the tooltip did not request.
    dispatchBeforeToggle(tooltip, { oldState: 'open', newState: 'closed', source: null });
    expect(tooltip.open).toBe(false);
    expect(stub.hidePopover).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(tooltip.open).toBe(false);
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
  });

  it('AC-4.T9 When the trigger is clicked while the tooltip is open by hover, Then it hides and stays hidden while still hovered', async () => {
    const { tooltip, b } = await renderMarkup(VALID);
    vi.useFakeTimers();
    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(500);
    expect(tooltip.open).toBe(true);

    b.dispatchEvent(createEvent(b, 'click'));
    expect(tooltip.open).toBe(false);
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2000);
    expect(tooltip.open).toBe(false);
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
  });
});

describe('Given au-tooltip API', () => {
  it('AC-4.T10 When show() and hide() are awaited, Then the native calls follow, pointer leave does not close an API open, and no au- event is dispatched', async () => {
    const { tooltip, b, waitForChanges } = await renderMarkup(VALID);
    const dispatched: string[] = [];
    const original = tooltip.dispatchEvent.bind(tooltip);
    tooltip.dispatchEvent = (event: Event) => {
      dispatched.push(event.type);
      return original(event);
    };
    document.addEventListener('au-open', (event) => dispatched.push(event.type));
    document.addEventListener('au-close', (event) => dispatched.push(event.type));

    await tooltip.show();
    await waitForChanges();
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]).toEqual({ source: b });
    expect(tooltip.open).toBe(true);

    vi.useFakeTimers();
    pointer(b, 'pointerenter');
    pointer(b, 'pointerleave');
    vi.advanceTimersByTime(1000);
    expect(stub.hidePopover).not.toHaveBeenCalled();
    expect(tooltip.open).toBe(true);
    vi.useRealTimers();

    await tooltip.hide();
    await waitForChanges();
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
    expect(tooltip.open).toBe(false);
    expect(dispatched.filter((type) => type.startsWith('au-'))).toEqual([]);
  });
});

describe('Given au-tooltip rebinding', () => {
  it('AC-4.T11 When for changes to another trigger, Then the old trigger shows nothing and the new one shows at 500 ms', async () => {
    const { tooltip, b, c, waitForChanges } = await renderMarkup(
      `<button id="b" aria-describedby="tip">B</button><button id="c" aria-describedby="tip">C</button><au-tooltip id="tip" for="b">Saves</au-tooltip>`,
    );

    tooltip.htmlFor = 'c';
    await waitForChanges();
    vi.useFakeTimers();

    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(1000);
    expect(stub.showPopover).not.toHaveBeenCalled();

    pointer(c as HTMLElement, 'pointerenter');
    vi.advanceTimersByTime(499);
    expect(stub.showPopover).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.showPopover.mock.calls[0]?.[0]).toEqual({ source: c });
  });

  it('AC-4.T11 When the host is removed before the show delay ends, Then showPopover is never called', async () => {
    const { tooltip, b } = await renderMarkup(VALID);
    vi.useFakeTimers();

    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(300);
    tooltip.remove();
    vi.advanceTimersByTime(1000);

    expect(stub.showPopover).not.toHaveBeenCalled();
  });
});
