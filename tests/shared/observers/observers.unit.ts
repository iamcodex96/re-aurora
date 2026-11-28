// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  observeMedia,
  observeMutations,
  observeSize,
  observeVisibility,
  type VisibilityPolicy,
} from '../../../src/shared/observers';
import { first, installObserverStubs, type ObserverStubs } from '../../helpers/observer-stubs';

let stubs: ObserverStubs;
let a: HTMLElement;
let b: HTMLElement;

beforeEach(() => {
  stubs = installObserverStubs();
  a = document.createElement('div');
  b = document.createElement('div');
});

afterEach(() => {
  stubs.restore();
});

const entry = (target: Element, id: number): IntersectionObserverEntry =>
  ({ target, id }) as unknown as IntersectionObserverEntry;

describe('Given observeVisibility', () => {
  it('AC-8.OB1 When called with two elements and options, Then one observer is built with those options, observes a then b, forwards the entries, and the cleanup disconnects once', () => {
    const cb = vi.fn();
    const options = { rootMargin: '-64px 0px -60% 0px', threshold: [0, 1] };
    const stop = observeVisibility([a, b], cb, options);

    expect(stubs.intersection).toHaveLength(1);
    const observer = first(stubs.intersection);
    expect(observer.options).toEqual(options);
    expect(observer.options).not.toHaveProperty('root');
    expect(observer.targets).toEqual([a, b]);

    const entries = [entry(a, 1)];
    observer.deliver(entries);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0]?.[0]).toBe(entries);

    stop();
    stop();
    expect(observer.disconnectCalls).toBe(1);
  });

  it('AC-8.OB1 When called with a single element and no options, Then the observer is built without root, rootMargin or threshold keys', () => {
    observeVisibility(a, vi.fn());
    const observer = first(stubs.intersection);
    expect(observer.targets).toEqual([a]);
    expect(Object.keys(observer.options ?? {})).toEqual([]);
  });

  it('AC-8.OB1 When root is given as null, Then it is passed through', () => {
    observeVisibility(a, vi.fn(), { root: null });
    expect(first(stubs.intersection).options).toEqual({ root: null });
  });

  it('AC-8.OB4 When rootMargin is invalid and there are no targets, Then the native error is thrown synchronously and nothing is observed', () => {
    const cb = vi.fn();
    let thrown: unknown;
    try {
      observeVisibility([], cb, { rootMargin: 'bogus' });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(SyntaxError);
    expect(stubs.intersection).toHaveLength(0);
    expect(cb).not.toHaveBeenCalled();
  });

  it('AC-8.OB4 When rootMargin is invalid and there is one target, Then it throws the same error and observe was never called', () => {
    expect(() => observeVisibility(a, vi.fn(), { rootMargin: 'bogus' })).toThrow(SyntaxError);
    expect(stubs.intersection).toHaveLength(0);
  });

  it('AC-8.OB4 When the constructor throws, Then no abort listener and no policy subscription are left behind', () => {
    const controller = new AbortController();
    const add = vi.spyOn(controller.signal, 'addEventListener');
    const subscribe = vi.fn(() => ({ unsubscribe: vi.fn() }));
    const policy: VisibilityPolicy = {
      snapshot: { visible: true },
      state$: { subscribe },
    };
    expect(() =>
      observeVisibility(a, vi.fn(), { rootMargin: 'bogus', signal: controller.signal, policy }),
    ).toThrow(SyntaxError);
    expect(add).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
  });
});

describe('Given a signal', () => {
  const calls: Array<[string, (signal: AbortSignal) => () => void, () => number]> = [
    [
      'observeVisibility',
      (signal) => observeVisibility(a, vi.fn(), { signal }),
      () => stubs.intersection.reduce((n, o) => n + o.disconnectCalls, 0),
    ],
    [
      'observeSize',
      (signal) => observeSize(a, vi.fn(), { signal }),
      () => stubs.resize.reduce((n, o) => n + o.disconnectCalls, 0),
    ],
    [
      'observeMutations',
      (signal) => observeMutations(a, vi.fn(), { childList: true }, { signal }),
      () => stubs.mutation.reduce((n, o) => n + o.disconnectCalls, 0),
    ],
    [
      'observeMedia',
      (signal) => observeMedia('(min-width: 40rem)', vi.fn(), { signal }),
      () => stubs.media.reduce((n, m) => n + m.removeCalls, 0),
    ],
  ];

  for (const [name, start, released] of calls) {
    it(`AC-8.OB2 When ${name} is aborted, Then the native observer is released once`, () => {
      const controller = new AbortController();
      const stop = start(controller.signal);
      expect(released()).toBe(0);
      controller.abort();
      expect(released()).toBe(1);
      stop();
      expect(released()).toBe(1);
    });

    it(`AC-8.OB2 When ${name} gets an already aborted signal, Then nothing is constructed or listened to and the callback never runs`, () => {
      const controller = new AbortController();
      controller.abort();
      const stop = start(controller.signal);
      expect(typeof stop).toBe('function');
      expect(stubs.intersection).toHaveLength(0);
      expect(stubs.resize).toHaveLength(0);
      expect(stubs.mutation).toHaveLength(0);
      expect(stubs.media).toHaveLength(0);
      expect(() => stop()).not.toThrow();
    });
  }

  it('AC-8.OB2 When observeMedia gets an already aborted signal, Then the callback is not called with the initial state', () => {
    const controller = new AbortController();
    controller.abort();
    const cb = vi.fn();
    stubs.matches = true;
    observeMedia('(min-width: 40rem)', cb, { signal: controller.signal });
    expect(cb).not.toHaveBeenCalled();
  });

  it('AC-8.OB2 When a manual cleanup ran first, Then a later abort does nothing more', () => {
    const controller = new AbortController();
    const stop = observeVisibility(a, vi.fn(), { signal: controller.signal });
    stop();
    controller.abort();
    expect(first(stubs.intersection).disconnectCalls).toBe(1);
  });
});

describe('Given a cleaned-up observation', () => {
  it('AC-8.OB3 When the stub delivers after cleanup, Then the consumer callback is not called (all four functions)', () => {
    const visibility = vi.fn();
    const size = vi.fn();
    const mutation = vi.fn();
    const media = vi.fn();
    const stops = [
      observeVisibility(a, visibility),
      observeSize(a, size),
      observeMutations(a, mutation, { childList: true }),
      observeMedia('(min-width: 40rem)', media),
    ];
    media.mockClear();
    for (const stop of stops) stop();

    first(stubs.intersection).deliver([entry(a, 1)]);
    first(stubs.resize).deliver([{} as ResizeObserverEntry]);
    first(stubs.mutation).deliver([{} as MutationRecord]);
    first(stubs.media).dispatch(true);

    expect(visibility).not.toHaveBeenCalled();
    expect(size).not.toHaveBeenCalled();
    expect(mutation).not.toHaveBeenCalled();
    expect(media).not.toHaveBeenCalled();
  });
});

describe('Given a visibility policy', () => {
  const setup = (visible: boolean) => {
    const subscribers: Array<(snapshot: { visible: boolean }) => void> = [];
    const unsubscribe = vi.fn();
    const policy = {
      snapshot: { visible },
      state$: {
        subscribe(next: (snapshot: { visible: boolean }) => void) {
          subscribers.push(next);
          return { unsubscribe };
        },
      },
    };
    return {
      policy: policy as VisibilityPolicy & { snapshot: { visible: boolean } },
      unsubscribe,
      emit(visibleNow: boolean) {
        (policy.snapshot as { visible: boolean }).visible = visibleNow;
        for (const next of subscribers) next({ visible: visibleNow });
      },
    };
  };

  it('AC-8.OB6 When the policy is hidden, Then entries are held (latest per target) and delivered once, in target order, when it turns visible; cleanup unsubscribes once', () => {
    const fake = setup(false);
    const cb = vi.fn();
    const stop = observeVisibility([a, b], cb, { policy: fake.policy });
    const observer = first(stubs.intersection);

    const a1 = entry(a, 1);
    const b1 = entry(b, 2);
    const a2 = entry(a, 3);
    observer.deliver([a1]);
    observer.deliver([b1]);
    observer.deliver([a2]);
    expect(cb).not.toHaveBeenCalled();

    fake.emit(true);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0]?.[0]).toEqual([a2, b1]);

    fake.emit(true);
    expect(cb).toHaveBeenCalledTimes(1);

    stop();
    stop();
    expect(fake.unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('AC-8.OB6 When the policy is visible, Then entries pass through at once', () => {
    const fake = setup(true);
    const cb = vi.fn();
    observeVisibility(a, cb, { policy: fake.policy });
    const entries = [entry(a, 1)];
    first(stubs.intersection).deliver(entries);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb.mock.calls[0]?.[0]).toBe(entries);
  });

  it('AC-8.OB6 When the policy turns hidden then visible with nothing held, Then no callback runs', () => {
    const fake = setup(true);
    const cb = vi.fn();
    observeVisibility(a, cb, { policy: fake.policy });
    fake.emit(false);
    fake.emit(true);
    expect(cb).not.toHaveBeenCalled();
  });

  it('AC-8.OB6 When the observation is cleaned up while entries are held, Then they are never delivered', () => {
    const fake = setup(false);
    const cb = vi.fn();
    const stop = observeVisibility(a, cb, { policy: fake.policy });
    first(stubs.intersection).deliver([entry(a, 1)]);
    stop();
    fake.emit(true);
    expect(cb).not.toHaveBeenCalled();
  });
});

describe('Given observeSize', () => {
  it('AC-8.OB9 When called with a box, Then one observer observes the element with that box and forwards the entries', () => {
    const cb = vi.fn();
    observeSize(a, cb, { box: 'border-box' });
    expect(stubs.resize).toHaveLength(1);
    expect(first(stubs.resize).observeCalls).toEqual([
      { target: a, options: { box: 'border-box' } },
    ]);
    const entries = [{} as ResizeObserverEntry];
    first(stubs.resize).deliver(entries);
    expect(cb.mock.calls[0]?.[0]).toBe(entries);
  });

  it('AC-8.OB9 When called without a box, Then observe received only the element', () => {
    observeSize(a, vi.fn());
    expect(first(stubs.resize).observeCalls).toEqual([{ target: a }]);
  });

  it('AC-8.OB9 When called with two targets, Then both are observed by one observer', () => {
    observeSize([a, b], vi.fn());
    expect(stubs.resize).toHaveLength(1);
    expect(first(stubs.resize).targets).toEqual([a, b]);
  });
});

describe('Given observeMedia', () => {
  it('AC-8.OB10 When called, Then the callback ran with the current matches before the call returned, then on every change, and cleanup removes the same listener', () => {
    stubs.matches = true;
    const cb = vi.fn();
    const stop = observeMedia('(min-width: 40rem)', cb);
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenLastCalledWith(true);

    const list = first(stubs.media);
    expect(list.media).toBe('(min-width: 40rem)');
    const added = [...list.listeners];
    expect(added).toHaveLength(1);

    list.dispatch(false);
    expect(cb).toHaveBeenCalledTimes(2);
    expect(cb).toHaveBeenLastCalledWith(false);

    stop();
    expect(list.removeCalls).toBe(1);
    expect(list.listeners).toHaveLength(0);
  });
});

describe('Given observeMutations', () => {
  it('AC-8.OB11 When called, Then the observer observes the node with exactly that init, forwards the records and cleanup disconnects', () => {
    const cb = vi.fn();
    const init = { childList: true, subtree: true };
    const stop = observeMutations(a, cb, init);
    expect(stubs.mutation).toHaveLength(1);
    expect(first(stubs.mutation).observeCalls).toEqual([{ target: a, options: init }]);
    expect(first(stubs.mutation).observeCalls[0]?.options).toBe(init);
    const records = [{} as MutationRecord];
    first(stubs.mutation).deliver(records);
    expect(cb.mock.calls[0]?.[0]).toBe(records);
    stop();
    expect(first(stubs.mutation).disconnectCalls).toBe(1);
  });
});
