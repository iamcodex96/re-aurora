import type { MotionPreferences, MotionPreferencesOptions } from '@re-code/flux/core';
import type { DOMAnimateOptions, DOMAnimation, DOMAnimationTarget } from '@re-code/flux/dom';

import { noteFrameCoordinator, providedFluxModules } from './registry';
import type { FluxModules } from './registry';

type FluxDomModule = typeof import('@re-code/flux/dom');

export interface FluxRuntime {
  readonly animate: FluxDomModule['animate'];
  readonly createMotionPreferences: (options?: MotionPreferencesOptions) => MotionPreferences;
}

let runtimePromise: Promise<FluxRuntime> | undefined;
const providedRuntimes = new WeakMap<FluxModules, FluxRuntime>();

function runtimeFromProvided(modules: FluxModules): FluxRuntime {
  let runtime = providedRuntimes.get(modules);
  if (!runtime) {
    runtime = {
      animate: modules.dom.animate as FluxRuntime['animate'],
      createMotionPreferences: (options?: MotionPreferencesOptions) =>
        new modules.core.MotionPreferences(options as never) as MotionPreferences,
    };
    providedRuntimes.set(modules, runtime);
  }
  return runtime;
}

/**
 * Loads the Flux DOM/core adapters only when a consumer requests animation.
 * A runtime handed over through `provideFlux()` is used without importing Flux at all.
 * Concurrent requests share the same import; a failed import can be retried.
 */
export function loadFlux(): Promise<FluxRuntime> {
  const provided = providedFluxModules();
  if (provided) return Promise.resolve(runtimeFromProvided(provided));

  if (!runtimePromise) {
    runtimePromise = Promise.all([import('@re-code/flux/dom'), import('@re-code/flux/core')])
      .then(([dom, core]) => {
        // A runtime without a coordinator (the unit mocks) is not counted; `in` avoids strict-mock getters.
        noteFrameCoordinator('frameCoordinator' in core ? core.frameCoordinator : undefined);
        return {
          animate: dom.animate,
          createMotionPreferences: (options?: MotionPreferencesOptions) =>
            new core.MotionPreferences(options),
        };
      })
      .catch((error: unknown) => {
        runtimePromise = undefined;
        throw new Error(
          'Aurora could not load @re-code/flux. Verify that the Flux dependency is installed and compatible.',
          { cause: error },
        );
      });
  }

  return runtimePromise;
}

function createAbortError(): DOMException {
  return new DOMException('The Flux animation request was aborted.', 'AbortError');
}

/**
 * Creates a Flux DOM animation and binds its disposal to an optional AbortSignal.
 * The caller controls playback by calling play() on the returned animation.
 */
export async function createFluxAnimation(
  targets: DOMAnimationTarget,
  options: DOMAnimateOptions,
  signal?: AbortSignal,
): Promise<DOMAnimation> {
  if (signal?.aborted) throw createAbortError();

  const runtime = await loadFlux();
  if (signal?.aborted) throw createAbortError();

  const animation = runtime.animate(targets, options);
  if (signal) {
    const dispose = (): void => animation.dispose();
    signal.addEventListener('abort', dispose, { once: true });
    animation.addDisposeCallback(() => signal.removeEventListener('abort', dispose));
  }

  return animation;
}

/** Creates an independently owned Flux observer for reduced-motion and page visibility preferences. */
export async function createMotionPreferences(
  options?: MotionPreferencesOptions,
): Promise<MotionPreferences> {
  const runtime = await loadFlux();
  return runtime.createMotionPreferences(options);
}
