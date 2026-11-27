import { vi, type Mock } from 'vitest';

/**
 * Test-only stub of the Popover API for happy-dom component specs.
 *
 * happy-dom (21.0.4) has no `showPopover()`, no `hidePopover()` and no `ToggleEvent`, and it reads
 * `popover="hint"` back as `manual`. The overlay components detect those features through
 * `src/shared/anchored/popover-support.ts`, but the component specs run against the
 * built `dist/` bundle, so that module cannot be mocked. A spec forces each detection result by
 * stubbing the platform instead, as the end-to-end suite does with init scripts. The detection is
 * cached per document and a spec file has one document, so each file installs one configuration.
 *
 * The stub is installed on the test window's `HTMLElement.prototype`, before render. It never ships
 * and must never be imported by component code.
 */

export type PopoverToggleState = 'open' | 'closed';

export interface PopoverStubOptions {
  /** Install `showPopover()` and `hidePopover()`. `false` reproduces a browser without the API. */
  api?: boolean;
  /** Make `popover="hint"` read back as `hint`. `false` keeps happy-dom's `manual`. */
  hint?: boolean;
  /** Report CSS anchor positioning as supported. */
  anchor?: boolean;
}

export interface PopoverStub {
  /** Records the calls: `[options?]`. It dispatches `beforetoggle` and `toggle` synchronously. */
  showPopover: Mock<(options?: { source?: Element }) => void>;
  hidePopover: Mock<() => void>;
  /**
   * Deferred-toggle mode: `showPopover()` and `hidePopover()` dispatch `beforetoggle` synchronously
   * and hold back `toggle`, as a browser does. The spec then dispatches `toggle` by hand.
   */
  deferToggle: boolean;
  restore(): void;
}

interface EventState {
  oldState: PopoverToggleState;
  newState: PopoverToggleState;
  source?: Element | null;
  cancelable?: boolean;
}

/** Build a `beforetoggle` or `toggle` event from the target's owning document (docs/TESTING.md). */
export function createToggleEvent(
  target: Element,
  type: 'beforetoggle' | 'toggle',
  { oldState, newState, source = null, cancelable = false }: EventState,
): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  const event = new EventConstructor(type, { cancelable, bubbles: false });
  Object.defineProperty(event, 'oldState', { value: oldState });
  Object.defineProperty(event, 'newState', { value: newState });
  Object.defineProperty(event, 'source', { value: source });
  return event;
}

/** Dispatch a synthetic `beforetoggle` on `target` and return it. */
export function dispatchBeforeToggle(target: Element, state: EventState): Event {
  const event = createToggleEvent(target, 'beforetoggle', state);
  target.dispatchEvent(event);
  return event;
}

/** Dispatch a synthetic `toggle` on `target`. */
export function dispatchToggle(target: Element, state: EventState): void {
  target.dispatchEvent(createToggleEvent(target, 'toggle', state));
}

/** The object that owns `popover` in the test DOM: the base class of the built-in elements. */
function popoverOwner(): object | null {
  let owner: object | null = document.createElement('div');
  while (owner && !Object.prototype.hasOwnProperty.call(owner, 'popover')) {
    owner = Object.getPrototypeOf(owner) as object | null;
  }
  return owner;
}

export function installPopoverStub(options: PopoverStubOptions = {}): PopoverStub {
  const { api = true, hint = true, anchor = true } = options;
  const prototype = window.HTMLElement.prototype as unknown as Record<string, unknown>;
  const restores: Array<() => void> = [];

  const define = (target: object, key: string, descriptor: PropertyDescriptor): void => {
    const original = Object.getOwnPropertyDescriptor(target, key);
    Object.defineProperty(target, key, { configurable: true, ...descriptor });
    restores.push(() => {
      if (original) Object.defineProperty(target, key, original);
      else Reflect.deleteProperty(target, key);
    });
  };

  const states = new WeakMap<Element, PopoverToggleState>();
  const stub: PopoverStub = {
    showPopover: vi.fn(),
    hidePopover: vi.fn(),
    deferToggle: false,
    restore: () => {
      for (const restore of restores.splice(0).reverse()) restore();
    },
  };

  const transition = (element: Element, newState: PopoverToggleState, source?: Element): void => {
    const oldState = states.get(element) ?? 'closed';
    dispatchBeforeToggle(element, {
      oldState,
      newState,
      source: source ?? null,
      cancelable: newState === 'open',
    });
    states.set(element, newState);
    if (!stub.deferToggle) {
      dispatchToggle(element, { oldState, newState, source: source ?? null });
    }
  };

  if (api) {
    stub.showPopover.mockImplementation(function (this: Element, showOptions) {
      transition(this, 'open', showOptions?.source);
    });
    stub.hidePopover.mockImplementation(function (this: Element) {
      transition(this, 'closed');
    });
    define(prototype, 'showPopover', { value: stub.showPopover, writable: true });
    define(prototype, 'hidePopover', { value: stub.hidePopover, writable: true });
    // A built-in element inside a shadow root (the combobox popup is a plain `div`) does not
    // inherit from `window.HTMLElement.prototype` in happy-dom, so the calls also go on the base
    // class that owns `popover`.
    const base = popoverOwner();
    if (base && base !== prototype) {
      define(base, 'showPopover', { value: stub.showPopover, writable: true });
      define(base, 'hidePopover', { value: stub.hidePopover, writable: true });
    }
  }

  if (hint) {
    // A plain accessor that stores whatever is written, so `popover = 'hint'` reads back `hint`.
    // happy-dom defines `popover` on a base class that `window.HTMLElement.prototype` does not
    // shadow for built-in elements, so the accessor goes on the object that owns the property.
    define(popoverOwner() ?? prototype, 'popover', {
      get(this: Element) {
        return this.getAttribute('popover');
      },
      set(this: Element, value: unknown) {
        if (value === null || value === undefined) this.removeAttribute('popover');
        else this.setAttribute('popover', String(value));
      },
    });
  }

  const css = (window as unknown as { CSS?: { supports?: (condition: string) => boolean } }).CSS;
  const supports = (condition: string): boolean =>
    /anchor-name|position-area/.test(condition) ? anchor : false;
  if (css) define(css, 'supports', { value: supports, writable: true });
  else define(window, 'CSS', { value: { supports }, writable: true });

  return stub;
}
