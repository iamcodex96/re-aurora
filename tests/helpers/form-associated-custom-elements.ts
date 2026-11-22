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
 *
 * The shim records the arguments of every setFormValue()/setValidity() call so
 * specs can assert what a component pushed into its internals. Read them with
 * getTestInternals(host). The recorder never validates anything.
 */
interface TestElementInternals {
  setFormValue: (...args: unknown[]) => void;
  setValidity: (...args: unknown[]) => void;
}

/** Arguments of each recorded call, oldest first. */
export interface TestInternalsCalls {
  setFormValue: unknown[][];
  setValidity: unknown[][];
}

const attachedInternals = new WeakMap<HTMLElement, TestElementInternals>();
const recordedCalls = new WeakMap<HTMLElement, TestInternalsCalls>();

/** Returns the calls recorded on the internals attached to `host`, or empty lists if none. */
export function getTestInternals(host: HTMLElement): TestInternalsCalls {
  return recordedCalls.get(host) ?? { setFormValue: [], setValidity: [] };
}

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

      const calls: TestInternalsCalls = { setFormValue: [], setValidity: [] };
      const internals: TestElementInternals = {
        setFormValue: (...args: unknown[]) => {
          calls.setFormValue.push(args);
        },
        setValidity: (...args: unknown[]) => {
          calls.setValidity.push(args);
        },
      };

      attachedInternals.set(this, internals);
      recordedCalls.set(this, calls);
      return internals;
    },
  });
}
