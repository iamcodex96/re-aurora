/**
 * The document-wide Flux registry behind `provideFlux()` and `loadFlux()` (spec
 * phase5-step8-foundations, FX-D3 and FX-D4). It is structural on purpose: it names no Flux module,
 * so that the public `./flux` entry can be bundled by an application that does not install Flux.
 *
 * The registry lives on `globalThis` so every Aurora module copy (`dist/components` and
 * `dist/collection`) sees the same one. It is created on first use, never at import time.
 */

/** Structural: the namespaces of the application's Flux core and dom modules. */
export interface FluxModules {
  readonly core: {
    readonly MotionPreferences: new (options?: never) => unknown;
    readonly frameCoordinator?: object;
  };
  readonly dom: { readonly animate: (...args: never[]) => unknown };
}

export const FLUX_RUNTIME_KEY: symbol = Symbol.for('@re-code/aurora/flux-runtime@1');

interface FluxRegistry {
  /** The first provided runtime wins. */
  modules?: FluxModules;
  /** Every `frameCoordinator` object seen, from `provideFlux` and from the loader's own import. */
  readonly coordinators: Set<object>;
  warned: boolean;
}

const DUPLICATE_WARNING =
  'aurora-flux:duplicate Aurora saw two copies of @re-code/flux (two frame coordinators mean two animation clocks). ' +
  'Install one copy: dedupe it and rxjs in your bundler (Vite resolve.dedupe, webpack resolve.alias, npm or pnpm overrides), ' +
  'or hand your copy to Aurora with provideFlux() from @re-code/aurora/flux.';

function registryOf(create: true): FluxRegistry;
function registryOf(create: false): FluxRegistry | undefined;
function registryOf(create: boolean): FluxRegistry | undefined {
  const holder = globalThis as unknown as Record<symbol, FluxRegistry | undefined>;
  let registry = holder[FLUX_RUNTIME_KEY];
  if (!registry && create) {
    registry = { coordinators: new Set(), warned: false };
    holder[FLUX_RUNTIME_KEY] = registry;
  }
  return registry;
}

/** The runtime handed over through `provideFlux()`, if any. Creates nothing. */
export function providedFluxModules(): FluxModules | undefined {
  return registryOf(false)?.modules;
}

/** Counts a `frameCoordinator` and warns once per global when a second distinct one appears. */
export function noteFrameCoordinator(coordinator: unknown): void {
  if (typeof coordinator !== 'object' || coordinator === null) return;
  const registry = registryOf(true);
  registry.coordinators.add(coordinator);
  if (registry.coordinators.size > 1 && !registry.warned) {
    registry.warned = true;
    console.warn(DUPLICATE_WARNING);
  }
}

/** Stores the application's runtime. The first one wins; a later one is only counted. */
export function storeFluxModules(modules: FluxModules): void {
  const registry = registryOf(true);
  registry.modules ??= modules;
  noteFrameCoordinator(modules.core.frameCoordinator);
}
