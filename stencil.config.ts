import type { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'aurora',
  globalStyle: 'src/styles/global.scss',
  generateExportMaps: true,
  outputTargets: [
    {
      type: 'dist',
      esmLoaderPath: '../loader',
      isPrimaryPackageOutputTarget: true,
    },
    {
      type: 'dist-custom-elements',
      dir: 'dist/custom-elements',
    },
  ],
};
