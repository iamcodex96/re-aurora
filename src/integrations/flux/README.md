# @re-code/flux integration

Aurora uses `@re-code/flux` as its programmatic animation engine, but Flux is an **optional peer dependency**, not a dependency. An application that uses Flux installs it once, and Aurora resolves the same copy. An application without Flux installs nothing, and npm never installs optional peers on its own. No Flux-backed Aurora feature ships in v1, so most applications need neither.

```json
{
  "peerDependencies": { "@re-code/flux": "^0.5.0-beta.0", "rxjs": "^7.8.0" },
  "peerDependenciesMeta": { "@re-code/flux": { "optional": true }, "rxjs": { "optional": true } }
}
```

When an application uses a Flux-backed Aurora feature, install the peers next to Aurora:

```sh
npm i @re-code/flux rxjs
```

`rxjs` is Flux's own peer, so it is optional here for the same reason as Flux. Aurora source never imports it.

Aurora's own `devDependencies` pin `@re-code/flux` to `0.5.0-beta.0` (exact) on purpose: npm's `latest` tag (`0.2.0`) is an older line, and Aurora's loader tests mock Flux, so a downgrade cannot be verified here. Revisit when Flux publishes a stable release newer than the beta.

## Using it

The integration is lazy-loaded, so components that only need CSS transitions never initialize Flux.

- `loadFlux()` resolves the shared DOM animation adapter and core motion-preference API once. It uses a runtime handed over with `provideFlux()` without importing Flux at all.
- `createFluxAnimation()` creates a DOM animation; callers own playback and should dispose it when their component disconnects. An optional `AbortSignal` disposes the animation automatically.
- `createMotionPreferences()` creates an independently owned observer for `prefers-reduced-motion` and document visibility. The caller must call `destroy()` when finished.

Keep direct Flux imports inside this integration. Component implementations should use this bridge so lifecycle, cancellation and reduced-motion policies remain consistent. CSS remains appropriate for simple hover/color transitions; Flux is intended for coordinated, interruptible or timeline-driven motion.

## One copy of Flux

Flux keeps a module-level singleton (`frameCoordinator`, one animation clock). If Aurora and the application each resolve their own copy of `@re-code/flux`, there are two clocks, and Aurora's animations are invisible to the application's Flux metrics. Make sure a single copy is installed, with any of these:

- **`provideFlux()`** (works with every bundler): pass the application's own namespaces once, at startup.

  ```ts
  import { provideFlux } from '@re-code/aurora/flux';
  import * as core from '@re-code/flux/core';
  import * as dom from '@re-code/flux/dom';

  provideFlux({ core, dom });
  ```

  The runtime is stored under `globalThis[Symbol.for('@re-code/aurora/flux-runtime@1')]`, so every Aurora module copy sees it. The first provided runtime wins. An invalid argument (no `core.MotionPreferences` or no `dom.animate`) throws `TypeError`. `@re-code/aurora/flux` imports no Flux package, so an application without Flux can bundle it. Like the other shared modules (`./clipboard`, `./observers`, `./announcer`) it is claimed to work in bundlers only.

- **Vite:** `resolve: { dedupe: ['@re-code/flux', 'rxjs'] }`.
- **webpack:** `resolve.alias` to the application's resolved paths, for example `'@re-code/flux': path.dirname(require.resolve('@re-code/flux/package.json'))`, and the same for `rxjs`.
- **npm or pnpm:** `overrides` (npm) or `pnpm.overrides` pinning one `@re-code/flux` and one `rxjs` version for the whole tree.

### The duplicate warning

Aurora records every `frameCoordinator` object it sees, from `provideFlux()` and from `loadFlux()`'s own import, across module copies. When it sees a second, different one, it logs a single `console.warn` per page whose text starts with `aurora-flux:duplicate`, names `@re-code/flux` and points at the fixes above. A runtime without an object `frameCoordinator` is not counted.
