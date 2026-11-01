import { beforeAll } from 'vitest';
import { installFormAssociatedCustomElementsShim } from './tests/helpers/form-associated-custom-elements';

beforeAll(async () => {
  // happy-dom has no attachInternals(); install the narrow test shim before
  // Stencil registers components that use @AttachInternals.
  installFormAssociatedCustomElementsShim();

  // Stencil v4's lazy-loader bundle registers the compiled custom elements for component specs.
  await import('./dist/aurora/aurora.esm.js');
});

export {};
