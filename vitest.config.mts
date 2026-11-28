import { defineVitestConfig } from '@stencil/vitest/config';
import { lazyEntryCachePlugin } from './scripts/lib/vitest-lazy-entry-cache.mjs';

export default defineVitestConfig({
  stencilConfig: './stencil.config.ts',
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/**/*.unit.{ts,tsx}'],
          environment: 'node',
        },
      },
      {
        // Vitest caches the Stencil lazy loader by content; the plugin keys it by its entry files too.
        plugins: [lazyEntryCachePlugin()],
        test: {
          name: 'component',
          include: ['src/components/**/tests/**/*.spec.{ts,tsx}'],
          environment: 'stencil',
          environmentOptions: {
            stencil: {
              domEnvironment: 'happy-dom',
            },
          },
          setupFiles: ['./vitest-setup.ts'],
        },
      },
    ],
  },
});
