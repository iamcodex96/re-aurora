/**
 * Subscribe-style wrappers over the four native observation APIs (spec
 * phase5-step8-foundations, section 1). Each call builds one native observer, forwards the native
 * entries (or records) unchanged and returns an idempotent `Unobserve`. A function is also cleaned
 * up by an `AbortSignal`, whichever fires first. After cleanup a callback that the platform still
 * delivers is dropped.
 *
 * Nothing here reads a global at module scope, and nothing is pooled: a missing API gives a no-op.
 * `VisibilityPolicy` is structural, so `MotionPreferences` from `@re-code/flux/core` satisfies it
 * without this module importing Flux or rxjs.
 */

export type Unobserve = () => void;

export interface ObserveOptions {
  signal?: AbortSignal;
}

/** Structural; `MotionPreferences` from `@re-code/flux/core` satisfies it. */
export interface VisibilityPolicy {
  readonly snapshot: { readonly visible: boolean };
  readonly state$: {
    subscribe(next: (snapshot: { readonly visible: boolean }) => void): { unsubscribe(): void };
  };
}

export interface ObserveVisibilityOptions extends ObserveOptions {
  root?: Element | Document | null;
  rootMargin?: string;
  threshold?: number | number[];
  policy?: VisibilityPolicy;
}

export interface ObserveSizeOptions extends ObserveOptions {
  box?: ResizeObserverBoxOptions;
}

interface NativeObserver {
  disconnect(): void;
}

const noop: Unobserve = () => {};

/** The API is read at call time, so a test or an old engine can change what exists. */
function native<T>(name: string): T | undefined {
  const value = (globalThis as unknown as Record<string, unknown>)[name];
  return typeof value === 'function' ? (value as T) : undefined;
}

function toList(targets: Element | Iterable<Element>): Element[] {
  // A `form` or a `select` is iterable too, so a node is recognized by its `nodeType`.
  return typeof (targets as Node).nodeType === 'number'
    ? [targets as Element]
    : [...(targets as Iterable<Element>)];
}

/**
 * Makes `release` run once, from the returned function or from the signal. Call it only after the
 * native observer was built, so a constructor that throws leaves no listener behind.
 */
function bind(signal: AbortSignal | undefined, release: () => void): Unobserve {
  let stopped = false;
  const stop: Unobserve = () => {
    if (stopped) return;
    stopped = true;
    signal?.removeEventListener('abort', stop);
    release();
  };
  signal?.addEventListener('abort', stop, { once: true });
  return stop;
}

/** Observes every target with `observe`, and disconnects when one throws. */
function observeAll(observer: NativeObserver, observe: () => void): void {
  try {
    observe();
  } catch (error) {
    observer.disconnect();
    throw error;
  }
}

export function observeVisibility(
  targets: Element | Iterable<Element>,
  callback: (entries: IntersectionObserverEntry[]) => void,
  options: ObserveVisibilityOptions = {},
): Unobserve {
  const { signal, policy } = options;
  if (signal?.aborted) return noop;
  const Observer = native<typeof IntersectionObserver>('IntersectionObserver');
  if (!Observer) return noop;

  const list = toList(targets);
  const init: IntersectionObserverInit = {};
  if (options.root !== undefined) init.root = options.root;
  if (options.rootMargin !== undefined) init.rootMargin = options.rootMargin;
  if (options.threshold !== undefined) init.threshold = options.threshold;

  let stopped = false;
  const held = new Map<Element, IntersectionObserverEntry>();
  const observer = new Observer((entries) => {
    if (stopped) return;
    if (policy && !policy.snapshot.visible) {
      for (const entry of entries) held.set(entry.target, entry);
      return;
    }
    callback(entries);
  }, init);
  observeAll(observer, () => {
    for (const target of list) observer.observe(target);
  });

  let subscription: { unsubscribe(): void } | undefined;
  const stop = bind(signal, () => {
    stopped = true;
    held.clear();
    subscription?.unsubscribe();
    subscription = undefined;
    observer.disconnect();
  });
  if (policy) {
    subscription = policy.state$.subscribe((snapshot) => {
      if (stopped || !snapshot.visible || held.size === 0) return;
      const entries: IntersectionObserverEntry[] = [];
      for (const target of list) {
        const entry = held.get(target);
        if (entry) entries.push(entry);
      }
      held.clear();
      if (entries.length > 0) callback(entries);
    });
    // A state that completed while subscribing, or a cleanup during it, must not leak.
    if (stopped) {
      subscription.unsubscribe();
      subscription = undefined;
    }
  }
  return stop;
}

export function observeSize(
  targets: Element | Iterable<Element>,
  callback: (entries: ResizeObserverEntry[]) => void,
  options: ObserveSizeOptions = {},
): Unobserve {
  const { signal, box } = options;
  if (signal?.aborted) return noop;
  const Observer = native<typeof ResizeObserver>('ResizeObserver');
  if (!Observer) return noop;

  let stopped = false;
  const observer = new Observer((entries) => {
    if (!stopped) callback(entries);
  });
  observeAll(observer, () => {
    for (const target of toList(targets)) {
      if (box === undefined) observer.observe(target);
      else observer.observe(target, { box });
    }
  });
  return bind(signal, () => {
    stopped = true;
    observer.disconnect();
  });
}

/** Calls back once, synchronously, with the current `matches`, then on every `change` event. */
export function observeMedia(
  query: string,
  callback: (matches: boolean) => void,
  options: ObserveOptions = {},
): Unobserve {
  const { signal } = options;
  if (signal?.aborted) return noop;
  const match = native<(query: string) => MediaQueryList>('matchMedia');
  if (!match) return noop;

  const list = match.call(globalThis, query) as MediaQueryList | undefined;
  if (!list) return noop;
  let stopped = false;
  const listener = (event: { matches: boolean }): void => {
    if (!stopped) callback(event.matches);
  };
  const canListen = typeof list.addEventListener === 'function';
  if (canListen) list.addEventListener('change', listener);
  const stop = bind(signal, () => {
    stopped = true;
    if (canListen) list.removeEventListener('change', listener);
  });
  callback(list.matches);
  return stop;
}

export function observeMutations(
  target: Node,
  callback: (records: MutationRecord[]) => void,
  init: MutationObserverInit,
  options: ObserveOptions = {},
): Unobserve {
  const { signal } = options;
  if (signal?.aborted) return noop;
  const Observer = native<typeof MutationObserver>('MutationObserver');
  if (!Observer) return noop;

  let stopped = false;
  const observer = new Observer((records) => {
    if (!stopped) callback(records);
  });
  observeAll(observer, () => observer.observe(target, init));
  return bind(signal, () => {
    stopped = true;
    observer.disconnect();
  });
}
