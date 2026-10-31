import { defineVitestConfig } from '@stencil/vitest/config';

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
