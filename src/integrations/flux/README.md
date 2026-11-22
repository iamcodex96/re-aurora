# @re-code/flux integration

Aurora uses `@re-code/flux` as its primary programmatic animation engine, with `rxjs` declared directly to satisfy Flux’s peer dependency. The integration is lazy-loaded so components that only need CSS transitions do not initialize Flux.

- `loadFlux()` resolves the shared DOM animation adapter and core motion-preference API once.
- `createFluxAnimation()` creates a DOM animation; callers own playback and should dispose it when their component disconnects. An optional `AbortSignal` disposes the animation automatically.
- `createMotionPreferences()` creates an independently owned observer for `prefers-reduced-motion` and document visibility. The caller must call `destroy()` when finished.

Keep direct Flux imports inside this integration. Component implementations should use this bridge so lifecycle, cancellation and reduced-motion policies remain consistent. CSS remains appropriate for simple hover/color transitions; Flux is intended for coordinated, interruptible or timeline-driven motion.
