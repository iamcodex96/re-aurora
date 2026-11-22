import type { MotionPreferences, MotionPreferencesOptions } from '@re-code/flux/core';
import type { DOMAnimateOptions, DOMAnimation, DOMAnimationTarget } from '@re-code/flux/dom';

type FluxDomModule = typeof import('@re-code/flux/dom');

export interface FluxRuntime {
  readonly animate: FluxDomModule['animate'];
  readonly createMotionPreferences: (options?: MotionPreferencesOptions) => MotionPreferences;
}

let runtimePromise: Promise<FluxRuntime> | undefined;

/**
 * Loads the Flux DOM/core adapters only when a consumer requests animation.
 * Concurrent requests share the same import; a failed import can be retried.
 */
export function loadFlux(): Promise<FluxRuntime> {
  if (!runtimePromise) {
    runtimePromise = Promise.all([import('@re-code/flux/dom'), import('@re-code/flux/core')])
      .then(([dom, core]) => ({
        animate: dom.animate,
        createMotionPreferences: (options?: MotionPreferencesOptions) =>
          new core.MotionPreferences(options),
      }))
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
