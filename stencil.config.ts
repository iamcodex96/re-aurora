import type { Config } from '@stencil/core';
import { sass } from '@stencil/sass';

export const config: Config = {
  namespace: 'aurora',
  // Stencil discovers decorated components from src/components beneath this source root.
  // Global semantic tokens are compiled by scripts/build-styles.mjs into the public styles.css asset.
  srcDir: 'src',
  plugins: [sass()],
  generateExportMaps: true,
  outputTargets: [
    {
      type: 'dist',
      esmLoaderPath: '../loader',
    },
    {
      type: 'dist-custom-elements',
      customElementsExportBehavior: 'auto-define-custom-elements',
      externalRuntime: false,
      // Use Stencil's default dist/components directory for predictable exports.
    },
  ],
};
