import type { Config } from '@stencil/core';
import { sass } from '@stencil/sass';

export const config: Config = {
  namespace: 'aurora',
  // Stencil discovers decorated components from src/components beneath this source root.
  // Global semantic tokens are compiled by scripts/build-styles.mjs into the public styles.css asset.
  srcDir: 'src',
  plugins: [sass()],
  // Component subpath exports come from scripts/generate-component-exports.mjs (domain form only).
  generateExportMaps: false,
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
    {
      // The Custom Elements Manifest (AC-8.CE1). It is generated from the decorators, never edited, and
      // checked against the package exports, the public types and the READMEs by
      // scripts/check-custom-elements.mjs.
      type: 'docs-custom-elements-manifest',
      file: 'dist/custom-elements.json',
    },
  ],
};
