import { beforeAll } from 'vitest';

beforeAll(async () => {
  // Stencil v4's lazy-loader bundle registers the compiled custom elements for component specs.
  await import('./dist/aurora/aurora.esm.js');
});

export {};
