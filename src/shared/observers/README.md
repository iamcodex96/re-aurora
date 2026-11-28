# Observers

Four subscribe-style functions over the native observation APIs. Each call builds **one** native observer (no pooling, no shared instance), forwards the native entries or records unchanged, and returns an idempotent `Unobserve`. The contract and its decisions are in `docs/specs/phase5-step8-foundations.md`, section 1. Public at `@re-code/aurora/observers` (a `dist/collection` module, like `./clipboard`; bundlers only).

```ts
import {
  observeMedia,
  observeMutations,
  observeSize,
  observeVisibility,
} from '@re-code/aurora/observers';

const controller = new AbortController(); // one per connection; abort it in disconnectedCallback

observeVisibility(headings, (entries) => update(entries), {
  rootMargin: '-64px 0px -60% 0px',
  threshold: [0, 1],
  signal: controller.signal,
});
observeSize(element, (entries) => measure(entries), {
  box: 'border-box',
  signal: controller.signal,
});
observeMutations(
  node,
  (records) => refresh(),
  { childList: true, subtree: true },
  { signal: controller.signal },
);
observeMedia('(min-width: 40rem)', (matches) => (wide = matches), { signal: controller.signal });
```

- **Cleanup** is the returned function or the `signal`, whichever fires first. A signal that is already aborted constructs nothing and never calls back. After cleanup, a callback that the platform still delivers is dropped.
- **Missing APIs** (no `IntersectionObserver`, `ResizeObserver`, `MutationObserver` or `matchMedia`, as in SSR or an old engine) give a no-op and never call back. Nothing is read at module scope.
- **Invalid options throw as the platform does.** `observeVisibility` builds the native observer even with zero targets, so an invalid `rootMargin` throws the native error synchronously and nothing stays observed.
- **`observeMedia`** calls back once, synchronously, with the current `matches`, then on every `change` event.
- **`policy`** (`observeVisibility` only) is a structural `VisibilityPolicy`, which `MotionPreferences` from `@re-code/flux/core` satisfies. While `policy.snapshot.visible` is `false`, entries are held (the latest per target); when `state$` reports `visible: true` they are delivered in one callback, in target order. This module imports neither `rxjs` nor `@re-code/flux`.
- **Not provided:** throttling, debouncing, a shared observer, a controller class.

Tests use the stubs in `tests/helpers/observer-stubs.ts` (see `docs/TESTING.md`).
