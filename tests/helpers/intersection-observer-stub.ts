/**
 * Test-only stub of `IntersectionObserver` for happy-dom component specs.
 *
 * happy-dom has no layout, so a real observer never reports anything, and a spec has to decide
 * when the callback runs and what the geometry is. The stub records what the component asks for
 * (`options`, `observe`, `disconnect`), lets the spec invoke the callback with `trigger()`, and
 * throws `SyntaxError` for a `rootMargin` of `'bogus'`, as an engine does for an invalid margin.
 * Heading geometry is stubbed by the spec with `getBoundingClientRect` overrides.
 *
 * It is installed on the test window's global object before render. It never ships and must never
 * be imported by component code.
 */

export interface StubObserverOptions {
  root?: Element | null;
  rootMargin?: string;
  threshold?: number | number[];
}

export class StubIntersectionObserver {
  /** Observers that were constructed successfully, oldest first. */
  static instances: StubIntersectionObserver[] = [];
  /** Every `rootMargin` a constructor was called with, including the one that threw. */
  static attempts: Array<StubObserverOptions | undefined> = [];

  readonly options: StubObserverOptions;
  /** The elements currently observed, in `observe()` order. */
  observed: Element[] = [];
  /** How many times `disconnect()` was called. */
  disconnectCalls = 0;
  private readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback, options: StubObserverOptions = {}) {
    StubIntersectionObserver.attempts.push(options);
    if (options.rootMargin === 'bogus') {
      throw new SyntaxError(`Failed to construct 'IntersectionObserver': invalid rootMargin.`);
    }
    this.callback = callback;
    this.options = options;
    StubIntersectionObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.push(target);
  }

  unobserve(target: Element): void {
    this.observed = this.observed.filter((element) => element !== target);
  }

  disconnect(): void {
    this.disconnectCalls += 1;
    this.observed = [];
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  /** Invokes the callback, as the browser does when a heading crosses the activation line. */
  trigger(): void {
    this.callback([], this as unknown as IntersectionObserver);
  }
}

export interface IntersectionObserverStub {
  readonly instances: StubIntersectionObserver[];
  readonly attempts: Array<StubObserverOptions | undefined>;
  /** Removes `IntersectionObserver` altogether, as in an old engine or under server rendering. */
  remove(): void;
  restore(): void;
}

type Slot = { IntersectionObserver?: unknown };

export function installIntersectionObserverStub(): IntersectionObserverStub {
  StubIntersectionObserver.instances = [];
  StubIntersectionObserver.attempts = [];
  const targets = [globalThis, window].filter(
    (target, index, all) => all.indexOf(target) === index,
  ) as unknown as Slot[];
  const originals = targets.map((target) => ({
    target,
    had: 'IntersectionObserver' in target,
    value: target.IntersectionObserver,
  }));
  const set = (value: unknown): void => {
    for (const target of targets) {
      Object.defineProperty(target, 'IntersectionObserver', {
        configurable: true,
        writable: true,
        value,
      });
    }
  };
  set(StubIntersectionObserver);
  return {
    get instances() {
      return StubIntersectionObserver.instances;
    },
    get attempts() {
      return StubIntersectionObserver.attempts;
    },
    remove() {
      for (const target of targets) Reflect.deleteProperty(target, 'IntersectionObserver');
    },
    restore() {
      for (const { target, had, value } of originals) {
        if (had) {
          Object.defineProperty(target, 'IntersectionObserver', {
            configurable: true,
            writable: true,
            value,
          });
        } else {
          Reflect.deleteProperty(target, 'IntersectionObserver');
        }
      }
    },
  };
}
