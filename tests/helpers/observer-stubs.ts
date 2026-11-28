/**
 * Test-only stubs of the four observation APIs for the `shared/observers` unit tests (spec
 * phase5-step8-foundations, section 1.4).
 *
 * Each stub class records its constructor options and every `observe`, `unobserve` and
 * `disconnect` call, and lets the test invoke the stored callback with `deliver()`, so a test can
 * also check that a callback delivered after cleanup is dropped. `bogus` as `rootMargin` throws a
 * `SyntaxError`, as an engine does for an invalid margin. `installObserverStubs()` puts the stubs
 * on the global object and returns a handle that removes or restores them.
 *
 * It never ships and must never be imported by component code.
 */

export interface StubObserveCall {
  target: unknown;
  options?: unknown;
}

abstract class StubObserver<Entry, Options> {
  readonly options: Options | undefined;
  /** Every `observe()` call, in order, with the options it received. */
  observeCalls: StubObserveCall[] = [];
  /** Every `unobserve()` call. */
  unobserveCalls: unknown[] = [];
  /** How many times `disconnect()` was called. */
  disconnectCalls = 0;
  protected readonly callback: (entries: Entry[], observer: unknown) => void;

  constructor(callback: (entries: Entry[], observer: unknown) => void, options?: Options) {
    this.callback = callback;
    this.options = options;
  }

  observe(target: unknown, options?: unknown): void {
    this.observeCalls.push(options === undefined ? { target } : { target, options });
  }

  unobserve(target: unknown): void {
    this.unobserveCalls.push(target);
  }

  disconnect(): void {
    this.disconnectCalls += 1;
  }

  takeRecords(): Entry[] {
    return [];
  }

  /** The elements passed to `observe()`, in order. */
  get targets(): unknown[] {
    return this.observeCalls.map((call) => call.target);
  }

  /** Invokes the stored callback, as the browser does. */
  deliver(entries: Entry[]): void {
    this.callback(entries, this);
  }
}

export interface StubIntersectionOptions {
  root?: Element | Document | null;
  rootMargin?: string;
  threshold?: number | number[];
}

export class StubIntersectionObserver extends StubObserver<
  IntersectionObserverEntry,
  StubIntersectionOptions
> {
  static instances: StubIntersectionObserver[] = [];

  constructor(
    callback: (entries: IntersectionObserverEntry[], observer: unknown) => void,
    options?: StubIntersectionOptions,
  ) {
    super(callback, options);
    if (options?.rootMargin === 'bogus') {
      throw new SyntaxError(`Failed to construct 'IntersectionObserver': invalid rootMargin.`);
    }
    StubIntersectionObserver.instances.push(this);
  }
}

export class StubResizeObserver extends StubObserver<ResizeObserverEntry, never> {
  static instances: StubResizeObserver[] = [];

  constructor(callback: (entries: ResizeObserverEntry[], observer: unknown) => void) {
    super(callback);
    StubResizeObserver.instances.push(this);
  }
}

export class StubMutationObserver extends StubObserver<MutationRecord, never> {
  static instances: StubMutationObserver[] = [];

  constructor(callback: (entries: MutationRecord[], observer: unknown) => void) {
    super(callback);
    StubMutationObserver.instances.push(this);
  }
}

type ChangeListener = (event: { matches: boolean }) => void;

export class StubMediaQueryList {
  readonly listeners: ChangeListener[] = [];
  addCalls = 0;
  removeCalls = 0;

  constructor(
    readonly media: string,
    public matches: boolean,
  ) {}

  addEventListener(type: string, listener: ChangeListener): void {
    if (type !== 'change') return;
    this.addCalls += 1;
    this.listeners.push(listener);
  }

  removeEventListener(type: string, listener: ChangeListener): void {
    if (type !== 'change') return;
    this.removeCalls += 1;
    const index = this.listeners.indexOf(listener);
    if (index >= 0) this.listeners.splice(index, 1);
  }

  /** Changes `matches` and dispatches `change` to every listener still registered. */
  dispatch(matches: boolean): void {
    this.matches = matches;
    for (const listener of [...this.listeners]) listener({ matches });
  }
}

export interface ObserverStubs {
  readonly intersection: StubIntersectionObserver[];
  readonly resize: StubResizeObserver[];
  readonly mutation: StubMutationObserver[];
  readonly media: StubMediaQueryList[];
  /** The `matches` value the next `matchMedia()` call reports. */
  matches: boolean;
  /** Removes the four APIs, as in an old engine or under server rendering. */
  remove(): void;
  restore(): void;
}

const NAMES = ['IntersectionObserver', 'ResizeObserver', 'MutationObserver', 'matchMedia'] as const;

export function installObserverStubs(): ObserverStubs {
  StubIntersectionObserver.instances = [];
  StubResizeObserver.instances = [];
  StubMutationObserver.instances = [];
  const media: StubMediaQueryList[] = [];
  const slot = globalThis as unknown as Record<string, unknown>;
  const originals = NAMES.map((name) => ({
    name,
    had: name in slot,
    value: slot[name],
  }));
  const define = (name: string, value: unknown): void => {
    Object.defineProperty(slot, name, { configurable: true, writable: true, value });
  };
  const stubs: ObserverStubs = {
    get intersection() {
      return StubIntersectionObserver.instances;
    },
    get resize() {
      return StubResizeObserver.instances;
    },
    get mutation() {
      return StubMutationObserver.instances;
    },
    media,
    matches: false,
    remove() {
      for (const name of NAMES) Reflect.deleteProperty(slot, name);
    },
    restore() {
      for (const { name, had, value } of originals) {
        if (had) define(name, value);
        else Reflect.deleteProperty(slot, name);
      }
    },
  };
  define('IntersectionObserver', StubIntersectionObserver);
  define('ResizeObserver', StubResizeObserver);
  define('MutationObserver', StubMutationObserver);
  define('matchMedia', (query: string) => {
    const list = new StubMediaQueryList(query, stubs.matches);
    media.push(list);
    return list;
  });
  return stubs;
}

/** The first recorded stub, failing the test with a clear message when there is none. */
export function first<T>(list: readonly T[]): T {
  const value = list[0];
  if (value === undefined) throw new Error('Expected at least one recorded stub.');
  return value;
}
