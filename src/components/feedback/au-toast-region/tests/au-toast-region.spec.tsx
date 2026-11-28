import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';
import {
  ANNOUNCE_CLEAR,
  ANNOUNCE_GAP,
  ANNOUNCE_INTERVAL,
  ANNOUNCE_SETTLE,
} from '../../../../shared/live-announcer/announce-timing';
import { disposeAnnouncer } from '../../../../shared/live-announcer';
import { announcerText, recordAnnouncements } from '../../../../../tests/helpers/live-announcer';
import type { ToastOptions } from '../../internal/toast-types';

type RegionHost = HTMLElement & {
  placement: string;
  maxVisible: number;
  label?: string;
  dismissLabel?: string;
  enqueue(id: string, options: ToastOptions): Promise<void>;
  dismiss(id: string): Promise<void>;
};

const REGISTRY = Symbol.for('@re-code/aurora/toast-region');
/** Only these timer APIs are faked: faking more makes Stencil's own scheduling hang (see docs/TESTING.md). */
const FAKE_TIMERS: { toFake: Array<'setTimeout' | 'clearTimeout' | 'Date'> } = {
  toFake: ['setTimeout', 'clearTimeout', 'Date'],
};

let stub: PopoverStub;
const cleanups: Array<() => void> = [];
let visibility: DocumentVisibilityState = 'visible';

beforeEach(() => {
  stub = installPopoverStub();
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility,
  });
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  // The document announcer is shared state: pending texts and timers must not leak between tests.
  disposeAnnouncer(document);
  vi.useRealTimers();
  for (const region of Array.from(document.querySelectorAll('au-toast-region'))) region.remove();
  Reflect.deleteProperty(document, REGISTRY);
  Reflect.deleteProperty(document, 'visibilityState');
  stub.restore();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Fails fast and clearly when the component is not registered. */
function expectRegistered(): void {
  expect(
    customElements.get('au-toast-region'),
    'au-toast-region must be a registered custom element',
  ).toBeDefined();
}

/** Render a region. With `fake`, the timers are faked before render so the connect time is exact. */
async function renderRegion(attributes = '', fake = false) {
  expectRegistered();
  if (fake) vi.useFakeTimers(FAKE_TIMERS);
  const result = await render(`<au-toast-region ${attributes}></au-toast-region>`);
  await result.waitForChanges();
  return { ...result, root: result.root as RegionHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-toast-region must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const stackOf = (root: HTMLElement): HTMLElement =>
  shadow(root).querySelector('[part="stack"]') as HTMLElement;

const toastsOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(shadow(root).querySelectorAll<HTMLElement>('[part="stack"] > au-toast'));

const textsOf = (root: HTMLElement): string[] =>
  toastsOf(root).map((toast) =>
    Array.from(toast.childNodes)
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent)
      .join('')
      .trim(),
  );

/** The text of the document announcer (`status` is polite, `alert` assertive), read through its shadow root. */
const announced = (politeness: 'polite' | 'assertive'): string | undefined =>
  announcerText(document, politeness);

const advance = async (ms: number): Promise<void> => {
  await vi.advanceTimersByTimeAsync(ms);
};

interface Recorded {
  type: string;
  detail: unknown;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  tag: string;
}

/** A document listener that is removed after the test, so that no test sees another's listeners. */
function onDocument(type: string, listener: (event: Event) => void): void {
  document.addEventListener(type, listener);
  cleanups.push(() => document.removeEventListener(type, listener));
}

/** Record events at the document, with the properties the contract documents. */
function record(types: string[]): Recorded[] {
  const events: Recorded[] = [];
  for (const type of types) {
    onDocument(type, (event) => {
      events.push({
        type: event.type,
        detail: (event as CustomEvent).detail,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        tag: (event.target as Element).tagName.toLowerCase(),
      });
    });
  }
  return events;
}

/** Build an event from the target's owning document (docs/TESTING.md). */
function createEvent(target: Node, type: string, props: Record<string, unknown> = {}): Event {
  const owner = (target as Node).ownerDocument ?? (target as Document);
  const EventConstructor = owner.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  const event = new EventConstructor(type, { bubbles: true, cancelable: false, composed: true });
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(event, key, { value });
  }
  return event;
}

const pointerenter = (root: HTMLElement) => root.dispatchEvent(createEvent(root, 'pointerenter'));
const pointerleave = (root: HTMLElement) => root.dispatchEvent(createEvent(root, 'pointerleave'));
const focusin = (root: HTMLElement) => root.dispatchEvent(createEvent(root, 'focusin'));
const focusout = (root: HTMLElement) =>
  root.dispatchEvent(createEvent(root, 'focusout', { relatedTarget: null }));
const setVisibility = (state: DocumentVisibilityState): void => {
  visibility = state;
  document.dispatchEvent(createEvent(document, 'visibilitychange'));
};

const part = (toast: HTMLElement, name: string): HTMLButtonElement => {
  const element = toast.shadowRoot?.querySelector<HTMLButtonElement>(`[part="${name}"]`);
  expect(element, `au-toast must render [part="${name}"]`).toBeTruthy();
  return element as HTMLButtonElement;
};

describe('Given au-toast-region', () => {
  it('AC-4.Q9 (amended AC-8.AN1) When rendered, Then it is a manual popover with reflected defaults, no live elements of its own and a hidden labeled stack', async () => {
    const { root } = await renderRegion();

    expect(root).toHaveAttribute('popover', 'manual');
    expect(root).toHaveAttribute('placement', 'bottom-end');
    expect(root).toHaveAttribute('max-visible', '3');
    expect(stub.showPopover).toHaveBeenCalledTimes(1);

    expect(shadow(root).querySelectorAll('[role="status"]').length).toBe(0);
    expect(shadow(root).querySelectorAll('[role="alert"]').length).toBe(0);

    const stack = stackOf(root);
    expect(stack).toHaveAttribute('role', 'region');
    expect(stack).toHaveAttribute('aria-label', 'Notifications');
    expect(stack.hasAttribute('hidden')).toBe(true);
    expect(shadow(root).querySelectorAll('[aria-live]').length).toBe(0);
  });

  it('AC-4.Q9 When label is whitespace, Then the name is Notifications, and when it is padded, Then it is trimmed', async () => {
    const blank = await renderRegion('label="   "');
    expect(stackOf(blank.root)).toHaveAttribute('aria-label', 'Notifications');

    document.querySelectorAll('au-toast-region').forEach((region) => region.remove());
    Reflect.deleteProperty(document, REGISTRY);

    const padded = await renderRegion('label=" Alerts "');
    expect(stackOf(padded.root)).toHaveAttribute('aria-label', 'Alerts');
  });

  it('AC-4.Q11 When a toast is enqueued, Then the stack shows one au-toast with the variant, title and message and no live semantics', async () => {
    const { root } = await renderRegion();

    await root.enqueue('a', { title: 'Saved', message: 'Stored', variant: 'success' });

    const stack = stackOf(root);
    expect(stack.hasAttribute('hidden')).toBe(false);
    const toasts = toastsOf(root);
    expect(toasts.length).toBe(1);
    expect(toasts[0]).toHaveAttribute('variant', 'success');
    expect(toasts[0]?.querySelector('[slot="title"]')?.textContent).toBe('Saved');
    expect(textsOf(root)).toEqual(['Stored']);
    expect(stack.querySelectorAll('[role="status"], [role="alert"], [aria-live]').length).toBe(0);
    expect(toasts[0]?.hasAttribute('role')).toBe(false);
    expect(toasts[0]?.hasAttribute('aria-live')).toBe(false);
  });

  it('AC-4.Q12 When max-visible is 2 and three toasts are enqueued, Then two render, and a programmatic dismiss promotes the third without an event', async () => {
    const { root } = await renderRegion('max-visible="2"');
    const events = record(['au-before-dismiss']);

    await root.enqueue('a', { message: 'A' });
    await root.enqueue('b', { message: 'B' });
    await root.enqueue('c', { message: 'C' });
    expect(textsOf(root)).toEqual(['A', 'B']);

    await root.dismiss('a');

    expect(textsOf(root)).toEqual(['B', 'C']);
    expect(events).toEqual([]);
  });
});

describe('Given au-toast-region announcements', () => {
  it('AC-4.Q13 (amended AC-8.AN2) When a success toast is enqueued at t=0, Then the document announcer status is written at settle plus gap and cleared after the clear delay', async () => {
    const { root } = await renderRegion('', true);
    await root.enqueue('a', { message: 'Saved', variant: 'success' });

    await advance(ANNOUNCE_SETTLE + ANNOUNCE_GAP - 1);
    expect(announced('polite')).toBe('');

    await advance(1);
    expect(announced('polite')).toBe('Saved');
    expect(announced('assertive')).toBe('');

    await advance(ANNOUNCE_CLEAR - 1);
    expect(announced('polite')).toBe('Saved');
    await advance(1);
    expect(announced('polite')).toBe('');
  });

  it('AC-4.Q13 (amended AC-8.AN2) When a danger toast is enqueued, Then the document announcer alert gets the text and the status one stays empty', async () => {
    const { root } = await renderRegion('', true);
    await root.enqueue('a', { message: 'Failed', variant: 'danger' });

    await advance(ANNOUNCE_SETTLE + ANNOUNCE_GAP);

    expect(announced('assertive')).toBe('Failed');
    expect(announced('polite')).toBe('');
  });

  it('AC-4.Q14 (amended AC-8.AN3) When two info toasts are enqueued in one task, Then the second text is written no earlier than the interval after the first', async () => {
    const { root } = await renderRegion('', true);

    await Promise.all([
      root.enqueue('a', { message: 'First', duration: 0 }),
      root.enqueue('b', { message: 'Second', duration: 0 }),
    ]);
    await advance(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announced('polite')).toBe('First');

    await advance(ANNOUNCE_INTERVAL - 1);
    expect(announced('polite')).not.toBe('Second');
    await advance(1 + ANNOUNCE_GAP);
    expect(announced('polite')).toBe('Second');
  });

  it('AC-4.Q14 (amended AC-8.AN3) When an announced key toast is enqueued again with the same text, Then the announcer is cleared and written again after the gap', async () => {
    const { root } = await renderRegion('', true);
    await root.enqueue('k', { key: 'k', message: 'Same', duration: 0 });
    await advance(ANNOUNCE_SETTLE + ANNOUNCE_GAP);
    expect(announced('polite')).toBe('Same');
    await advance(ANNOUNCE_INTERVAL);

    await root.enqueue('k', { key: 'k', message: 'Same', duration: 0 });

    expect(announced('polite')).toBe('');
    await advance(ANNOUNCE_GAP - 1);
    expect(announced('polite')).toBe('');
    await advance(1);
    expect(announced('polite')).toBe('Same');
    expect(toastsOf(root).length).toBe(1);
  });

  it('AC-4.Q14 (amended AC-8.AN3) When max-visible is 1 and a second toast is queued, Then its text is not written until it is promoted', async () => {
    const { root } = await renderRegion('max-visible="1"', true);
    await root.enqueue('a', { message: 'First', duration: 0 });
    await root.enqueue('b', { message: 'Second', duration: 0 });

    await advance(ANNOUNCE_SETTLE + ANNOUNCE_GAP + ANNOUNCE_INTERVAL * 2);
    expect(announced('polite')).toBe('First');

    await root.dismiss('a');
    await advance(ANNOUNCE_INTERVAL + ANNOUNCE_GAP);
    expect(announced('polite')).toBe('Second');
  });
});

describe('Given au-toast-region timers', () => {
  it('AC-4.Q15 When a 5000 ms toast times out, Then one cancelable composed au-before-dismiss fires on its au-toast and it is removed', async () => {
    const { root, waitForChanges } = await renderRegion('', true);
    const events = record(['au-before-dismiss']);
    await root.enqueue('a', { message: 'A', duration: 5000 });
    const toast = toastsOf(root)[0] as HTMLElement;
    const onToast: Event[] = [];
    toast.addEventListener('au-before-dismiss', (event) => onToast.push(event));

    await advance(4999);
    expect(toastsOf(root).length).toBe(1);
    await advance(1);
    await waitForChanges();

    expect(onToast.length).toBe(1);
    expect(events).toEqual([
      {
        type: 'au-before-dismiss',
        detail: { reason: 'timeout', id: 'a' },
        bubbles: true,
        composed: true,
        cancelable: true,
        // happy-dom does not retarget across shadow roots, so the document sees the au-toast.
        // The retargeting to the region host is asserted in the e2e suite.
        tag: 'au-toast',
      },
    ]);
    expect(toastsOf(root).length).toBe(0);
  });

  it('AC-4.Q15 When the timeout is canceled, Then the toast stays and no further event fires', async () => {
    const { root } = await renderRegion('', true);
    const events = record(['au-before-dismiss']);
    onDocument('au-before-dismiss', (event) => event.preventDefault());
    await root.enqueue('a', { message: 'A', duration: 5000 });

    await advance(5000);
    await advance(20000);

    expect(events.length).toBe(1);
    expect(toastsOf(root).length).toBe(1);
  });

  const PAUSE_SOURCES = [
    ['pointer', pointerenter, pointerleave],
    ['focus', focusin, focusout],
    ['document visibility', () => setVisibility('hidden'), () => setVisibility('visible')],
  ] as const;

  for (const [name, begin, end] of PAUSE_SOURCES) {
    it(`AC-4.Q16 When the ${name} pause starts at 2000 ms and ends later, Then the toast is removed after its remaining 3000 ms and not before`, async () => {
      const { root, waitForChanges } = await renderRegion('', true);
      await root.enqueue('a', { message: 'A', duration: 5000 });

      await advance(2000);
      begin(root);
      await advance(18000);
      expect(toastsOf(root).length).toBe(1);

      end(root);
      await advance(2999);
      expect(toastsOf(root).length).toBe(1);
      await advance(1);
      await waitForChanges();
      expect(toastsOf(root).length).toBe(0);
    });
  }

  it('AC-4.Q16 When two pause sources hold and only one ends, Then the timer stays paused', async () => {
    const { root, waitForChanges } = await renderRegion('', true);
    await root.enqueue('a', { message: 'A', duration: 5000 });

    pointerenter(root);
    focusin(root);
    pointerleave(root);
    await advance(30000);
    expect(toastsOf(root).length).toBe(1);

    focusout(root);
    await advance(5000);
    await waitForChanges();
    expect(toastsOf(root).length).toBe(0);
  });

  it('AC-4.Q17 When the duration is 0, the toast is danger, or the toast has an action, Then it is still rendered after 60000 ms with no event', async () => {
    const { root } = await renderRegion('', true);
    const events = record(['au-before-dismiss']);
    await root.enqueue('a', { message: 'Zero', duration: 0 });
    await root.enqueue('b', { message: 'Danger', variant: 'danger' });
    await root.enqueue('c', { message: 'Action', duration: 3000, action: { label: 'Undo' } });

    await advance(60000);

    expect(textsOf(root)).toEqual(['Zero', 'Danger', 'Action']);
    expect(events).toEqual([]);
  });

  it('AC-4.Q18 When a visible key toast is enqueued again at 3000 ms, Then it is updated in place and its timer restarts from the full duration', async () => {
    const { root, waitForChanges } = await renderRegion('', true);
    await root.enqueue('k', { key: 'k', message: 'Original', duration: 5000 });

    await advance(3000);
    await root.enqueue('k', { key: 'k', message: 'Updated', duration: 5000 });

    expect(toastsOf(root).length).toBe(1);
    expect(textsOf(root)).toEqual(['Updated']);
    await advance(4999);
    expect(toastsOf(root).length).toBe(1);
    await advance(1);
    await waitForChanges();
    expect(toastsOf(root).length).toBe(0);
  });

  it('AC-4.Q18 When a key toast whose timeout was canceled is enqueued again, Then it times out again after its duration', async () => {
    const { root } = await renderRegion('', true);
    const events = record(['au-before-dismiss']);
    let cancel = true;
    onDocument('au-before-dismiss', (event) => {
      if (cancel) event.preventDefault();
    });
    await root.enqueue('k', { key: 'k', message: 'One', duration: 1000 });
    await advance(1000);
    expect(events.length).toBe(1);
    expect(toastsOf(root).length).toBe(1);

    cancel = false;
    await root.enqueue('k', { key: 'k', message: 'Two', duration: 1000 });
    await advance(1000);

    expect(events.length).toBe(2);
    expect(toastsOf(root).length).toBe(0);
  });
});

describe('Given au-toast-region dismissal buttons', () => {
  it('AC-4.Q19 When the dismiss button is clicked, Then au-before-dismiss fires with dismiss-button and the id, and the toast is removed', async () => {
    const { root, waitForChanges } = await renderRegion();
    const events = record(['au-before-dismiss']);
    await root.enqueue('a', { message: 'A' });

    part(toastsOf(root)[0] as HTMLElement, 'dismiss').click();
    await waitForChanges();

    expect(events.map((event) => event.detail)).toEqual([{ reason: 'dismiss-button', id: 'a' }]);
    expect(toastsOf(root).length).toBe(0);
  });

  it('AC-4.Q19 When the before-event is canceled, Then the toast stays', async () => {
    const { root, waitForChanges } = await renderRegion();
    onDocument('au-before-dismiss', (event) => event.preventDefault());
    await root.enqueue('a', { message: 'A' });

    part(toastsOf(root)[0] as HTMLElement, 'dismiss').click();
    await waitForChanges();

    expect(toastsOf(root).length).toBe(1);
  });

  it('AC-4.Q19 When the action button is clicked, Then onAction runs once with the handle before au-before-dismiss with reason action, and the toast is removed', async () => {
    const { root, waitForChanges } = await renderRegion();
    const order: string[] = [];
    onDocument('au-before-dismiss', (event) =>
      order.push(`event:${JSON.stringify((event as CustomEvent).detail)}`),
    );
    const onAction = vi.fn((handle: { id: string }) => order.push(`action:${handle.id}`));
    await root.enqueue('a', { message: 'A', action: { label: 'Undo', onAction } });

    part(toastsOf(root)[0] as HTMLElement, 'action').click();
    await waitForChanges();

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0]?.[0]).toMatchObject({ id: 'a' });
    expect(order).toEqual(['action:a', 'event:{"reason":"action","id":"a"}']);
    expect(toastsOf(root).length).toBe(0);
  });

  it('AC-4.Q19 When onAction throws, Then the error is reported and the toast is still removed', async () => {
    const { root, waitForChanges } = await renderRegion();
    const reportError = vi.fn();
    vi.stubGlobal('reportError', reportError);
    const boom = new Error('boom');
    await root.enqueue('a', {
      message: 'A',
      action: {
        label: 'Undo',
        onAction: () => {
          throw boom;
        },
      },
    });

    part(toastsOf(root)[0] as HTMLElement, 'action').click();
    await waitForChanges();

    expect(reportError).toHaveBeenCalledWith(boom);
    expect(toastsOf(root).length).toBe(0);
  });
});

describe('Given au-toast-region state across a move', () => {
  it('AC-4.Q20 (amended AC-8.AN7) When the host is moved at 2000 ms with a text pending, Then timers continue, the popover is shown again and the document announcer writes the pending text exactly once', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root: wrapper, waitForChanges } = await render(
      '<div><div id="from"><au-toast-region></au-toast-region></div><div id="to"></div></div>',
    );
    await waitForChanges();
    const region = wrapper?.querySelector('au-toast-region') as RegionHost;
    const to = wrapper?.querySelector('#to') as HTMLElement;
    const events = record(['au-before-dismiss']);
    await region.enqueue('a', { message: 'First', duration: 5000 });
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    await advance(2000);
    await region.enqueue('b', { message: 'Second', duration: 0 });
    // 'Second' is pending now: the announcer writes it ANNOUNCE_GAP after its own start.
    const showsBefore = stub.showPopover.mock.calls.length;
    to.append(region);

    expect(region.parentElement).toBe(to);
    expect(stub.showPopover.mock.calls.length).toBe(showsBefore + 1);
    await advance(ANNOUNCE_GAP);
    expect(announced('polite')).toBe('Second');
    expect(recorder.records.map((record) => record.text)).toEqual(['First', 'Second']);

    expect(events).toEqual([]);
    expect(textsOf(region)).toEqual(['First', 'Second']);
    await advance(5000 - 2000 - ANNOUNCE_GAP - 1);
    await waitForChanges();
    expect(textsOf(region)).toEqual(['First', 'Second']);
    await advance(1);
    await waitForChanges();
    expect(events.map((event) => event.detail)).toEqual([{ reason: 'timeout', id: 'a' }]);
    expect(textsOf(region)).toEqual(['Second']);
    expect(recorder.records.map((record) => record.text)).toEqual(['First', 'Second']);
  });
});

describe('Given au-toast-region on the document announcer', () => {
  it('AC-8.AN4 When a toast id is enqueued again with a new message before its text is written, Then exactly one text, the second, is written', async () => {
    const { root } = await renderRegion('', true);
    await root.enqueue('save', { message: 'Saving', duration: 0 });
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());
    await root.enqueue('save', { message: 'Saved', duration: 0 });

    await advance(20_000);

    expect(recorder.records.map((record) => record.text)).toEqual(['Saved']);
    expect(textsOf(root)).toEqual(['Saved']);
  });

  it('AC-8.AN5 When the region drops its state with a text pending, Then that text is never written', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { root: first, waitForChanges } = await renderRegion('', true);
    await first.enqueue('gone', { message: 'Dropped', duration: 0 });
    const recorder = recordAnnouncements(document);
    cleanups.push(() => recorder.stop());

    // R13: removed at home, the region unregisters. A second region takes the document (R3), and the
    // first one, connected again, is not the registered one, so it drops its queue and its texts.
    first.remove();
    await Promise.resolve();
    await Promise.resolve();
    const second = document.createElement('au-toast-region') as RegionHost;
    document.body.append(second);
    await waitForChanges();
    await second.enqueue('kept', { message: 'Kept', duration: 0 });
    document.body.append(first);
    await waitForChanges();

    await advance(20_000);

    expect(recorder.records.map((record) => record.text)).toEqual(['Kept']);
  });
});
