import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';

type TooltipHost = HTMLElement & { open: boolean };

let stub: PopoverStub;

beforeEach(() => {
  // The Popover API exists, but `popover="hint"` is not a valid value.
  stub = installPopoverStub({ hint: false });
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

const pointer = (target: Element, type: 'pointerenter' | 'pointerleave') =>
  target.dispatchEvent(createEvent(target, type, { pointerType: 'mouse' }));

async function renderValid() {
  const result = await render(
    '<div><button id="b" aria-describedby="tip">B</button><au-tooltip id="tip" for="b">Saves</au-tooltip></div>',
  );
  await result.waitForChanges();
  const wrapper = result.root as HTMLElement;
  return {
    ...result,
    tooltip: wrapper.querySelector('au-tooltip') as TooltipHost,
    b: wrapper.querySelector('#b') as HTMLElement,
  };
}

describe('Given au-tooltip without popover="hint"', () => {
  it('AC-4.T2 When hint is reported unsupported, Then the host is popover="manual" with role tooltip', async () => {
    const { tooltip } = await renderValid();

    expect(tooltip).toHaveAttribute('popover', 'manual');
    expect(tooltip).toHaveAttribute('role', 'tooltip');
  });

  it('AC-4.T7 When Escape is pressed in manual mode, Then the tooltip hides, the keydown is prevented, and it is not reshown while the pointer stays', async () => {
    const { tooltip, b } = await renderValid();
    vi.useFakeTimers();
    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(500);
    expect(tooltip.open).toBe(true);

    const escape = createEvent(document.documentElement, 'keydown', { key: 'Escape' });
    Object.defineProperty(escape, 'bubbles', { value: true });
    document.dispatchEvent(escape);

    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
    expect(tooltip.open).toBe(false);
    expect(escape.defaultPrevented).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(tooltip.open).toBe(false);
    expect(stub.showPopover).toHaveBeenCalledTimes(1);

    pointer(b, 'pointerleave');
    vi.advanceTimersByTime(150);
    pointer(b, 'pointerenter');
    vi.advanceTimersByTime(499);
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(stub.showPopover).toHaveBeenCalledTimes(2);
    expect(tooltip.open).toBe(true);
  });
});
