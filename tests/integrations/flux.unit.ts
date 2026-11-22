// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createFluxAnimation,
  createMotionPreferences,
  loadFlux,
} from '../../src/integrations/flux';

const { animateMock, disposeMock, addDisposeCallbackMock, preferencesMock } = vi.hoisted(() => ({
  animateMock: vi.fn(),
  disposeMock: vi.fn(),
  addDisposeCallbackMock: vi.fn(),
  preferencesMock: vi.fn(),
}));

vi.mock('@re-code/flux/dom', () => ({ animate: animateMock }));
vi.mock('@re-code/flux/core', () => ({ MotionPreferences: preferencesMock }));

const animation = {
  dispose: disposeMock,
  addDisposeCallback: addDisposeCallbackMock,
};

const options = { properties: { opacity: [0, 1] }, duration: 180 } as never;

afterEach(() => {
  vi.clearAllMocks();
});

describe('Given Aurora Flux integration', () => {
  it('When multiple consumers request Flux, Then the loader resolves the shared runtime module', async () => {
    animateMock.mockReturnValue(animation);
    const [first, second] = await Promise.all([loadFlux(), loadFlux()]);

    expect(first).toBe(second);
    expect(typeof first.animate).toBe('function');
    expect(typeof first.createMotionPreferences).toBe('function');
  });

  it('When an animation request is aborted before loading, Then Flux is not asked to create an animation', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      createFluxAnimation(document.createElement('div'), options, controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(animateMock).not.toHaveBeenCalled();
  });

  it('When an animation request is aborted after creation, Then the Flux animation is disposed', async () => {
    animateMock.mockReturnValue(animation);
    const controller = new AbortController();
    await createFluxAnimation(document.createElement('div'), options, controller.signal);

    expect(animateMock).toHaveBeenCalledTimes(1);
    expect(addDisposeCallbackMock).toHaveBeenCalledTimes(1);
    controller.abort();
    expect(disposeMock).toHaveBeenCalledTimes(1);
  });

  it('When motion preferences are requested, Then the Flux core observer is constructed', async () => {
    const instance = { destroy: vi.fn() };
    // MotionPreferences is invoked with `new`, so the mock must be constructible (not an arrow function).
    preferencesMock.mockImplementation(function () {
      return instance;
    });
    await expect(createMotionPreferences()).resolves.toBe(instance);
    expect(preferencesMock).toHaveBeenCalledTimes(1);
  });
});
