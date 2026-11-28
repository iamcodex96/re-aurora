import { FLUX_RUNTIME_KEY, storeFluxModules } from './registry';
import type { FluxModules } from './registry';

export { FLUX_RUNTIME_KEY };
export type { FluxModules };

/**
 * Hands Aurora the application's own Flux copy (`@re-code/aurora/flux`). Pass the namespaces of the
 * Flux core and dom entries that the application imports. Aurora then uses them instead of
 * importing a second copy, so there is one frame coordinator and one animation clock. The first
 * provided runtime wins. This module imports no Flux package, so an application without Flux can
 * bundle it.
 */
export function provideFlux(modules: FluxModules): void {
  if (
    typeof modules?.core?.MotionPreferences !== 'function' ||
    typeof modules?.dom?.animate !== 'function'
  ) {
    throw new TypeError(
      'provideFlux() needs the Flux modules: { core, dom } with core.MotionPreferences and dom.animate.',
    );
  }
  storeFluxModules(modules);
}
