// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * AC-8.FX3 to FX5 (spec phase5-step8-foundations, section 3). Each test imports fresh module
 * instances, because the registry lives on `globalThis` and the mock factories must be seen
 * evaluating (or not) from a clean state.
 */
const REGISTRY_KEY = Symbol.for('@re-code/aurora/flux-runtime@1');

const evaluated = vi.hoisted(() => ({ core: 0, dom: 0 }));
const coordinatorA = vi.hoisted(() => ({ name: 'A' }));
const mockAnimate = vi.hoisted(() => vi.fn());

vi.mock('@re-code/flux/core', () => {
  evaluated.core += 1;
  return { MotionPreferences: class MockedMotionPreferences {}, frameCoordinator: coordinatorA };
});
vi.mock('@re-code/flux/dom', () => {
  evaluated.dom += 1;
  return { animate: mockAnimate };
});

class FakeMotionPreferences {}
const fakeAnimate = (): undefined => undefined;
const fakeDom = { animate: fakeAnimate };
const fakeCore = { MotionPreferences: FakeMotionPreferences };

async function freshModules() {
  vi.resetModules();
  const provide = await import('../../src/integrations/flux/provide');
  const flux = await import('../../src/integrations/flux');
  return { ...provide, ...flux };
}

beforeEach(() => {
  evaluated.core = 0;
  evaluated.dom = 0;
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, REGISTRY_KEY);
  vi.restoreAllMocks();
});

describe('Given a provided Flux runtime', () => {
  it('AC-8.FX3 When provideFlux and then loadFlux are called, Then loadFlux resolves with the provided animate and no Flux module factory is evaluated', async () => {
    const { provideFlux, loadFlux } = await freshModules();
    provideFlux({ core: fakeCore, dom: fakeDom } as never);

    const runtime = await loadFlux();

    expect(runtime.animate).toBe(fakeDom.animate);
    expect(runtime.createMotionPreferences()).toBeInstanceOf(FakeMotionPreferences);
    expect(evaluated).toEqual({ core: 0, dom: 0 });
  });

  it('AC-8.FX5 When a second module instance is imported, Then its loadFlux resolves with the runtime provided through the first, under the Symbol.for registry key', async () => {
    const first = await freshModules();
    expect(first.FLUX_RUNTIME_KEY).toBe(REGISTRY_KEY);
    first.provideFlux({ core: fakeCore, dom: fakeDom } as never);
    expect(REGISTRY_KEY in globalThis).toBe(true);

    const second = await freshModules();
    expect(second.provideFlux).not.toBe(first.provideFlux);
    const runtime = await second.loadFlux();

    expect(runtime.animate).toBe(fakeDom.animate);
    expect(evaluated).toEqual({ core: 0, dom: 0 });
  });
});

describe('Given a second copy of the Flux frame coordinator', () => {
  it('AC-8.FX4 When loadFlux saw coordinator A and provideFlux gets coordinator B, Then exactly one aurora-flux:duplicate warning names @re-code/flux, and later calls add none', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { provideFlux, loadFlux } = await freshModules();
    await loadFlux();
    expect(warn).not.toHaveBeenCalled();

    const coordinatorB = { name: 'B' };
    const modules = {
      core: { MotionPreferences: FakeMotionPreferences, frameCoordinator: coordinatorB },
      dom: fakeDom,
    };
    provideFlux(modules);

    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]?.[0]);
    expect(message).toContain('aurora-flux:duplicate');
    expect(message).toContain('@re-code/flux');

    provideFlux(modules);
    await loadFlux();
    provideFlux({ core: { ...modules.core, frameCoordinator: { name: 'C' } }, dom: fakeDom });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('AC-8.FX4 When provideFlux gets the same coordinator that loadFlux saw, Then nothing is warned', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { provideFlux, loadFlux } = await freshModules();
    await loadFlux();

    provideFlux({
      core: { MotionPreferences: FakeMotionPreferences, frameCoordinator: coordinatorA },
      dom: fakeDom,
    } as never);

    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-8.FX4 When a runtime has no object frameCoordinator, Then it is not counted', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { provideFlux, loadFlux } = await freshModules();
    await loadFlux();

    provideFlux({
      core: { MotionPreferences: FakeMotionPreferences, frameCoordinator: undefined },
      dom: fakeDom,
    } as never);

    expect(warn).not.toHaveBeenCalled();
  });
});
