/**
 * Minimal ElementInternals shim for happy-dom component tests.
 *
 * happy-dom does not currently expose HTMLElement.attachInternals(). Stencil
 * calls it for components decorated with @AttachInternals, so those
 * components cannot even initialize in this test DOM without a stub.
 *
 * This deliberately implements only the methods Aurora components call
 * during rendering. It does not emulate form submission, constraint
 * validation, form reset, disabled fieldsets, or browser state restoration.
 * Those platform behaviours must be covered by real-browser Playwright tests.
 */
interface TestElementInternals {
  setFormValue: (...args: unknown[]) => void;
  setValidity: (...args: unknown[]) => void;
}

const attachedInternals = new WeakMap<HTMLElement, TestElementInternals>();

export function installFormAssociatedCustomElementsShim(): void {
  const elementPrototype = HTMLElement.prototype as typeof HTMLElement.prototype & {
    attachInternals?: unknown;
  };

  // Preserve the native implementation in environments that provide it.
  if (typeof elementPrototype.attachInternals === 'function') return;

  Object.defineProperty(HTMLElement.prototype, 'attachInternals', {
    configurable: true,
    writable: true,
    value(this: HTMLElement): TestElementInternals {
      if (attachedInternals.has(this)) {
        throw new DOMException('ElementInternals has already been attached.', 'NotSupportedError');
      }

      const internals: TestElementInternals = {
        setFormValue: (..._args: unknown[]) => undefined,
        setValidity: (..._args: unknown[]) => undefined,
      };

      attachedInternals.set(this, internals);
      return internals;
    },
  });
}
