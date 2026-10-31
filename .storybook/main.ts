import type { StorybookConfig } from '@storybook/web-components-vite';

const config: StorybookConfig = {
  stories: [
    '../stories/**/*.stories.@(mdx|ts|tsx|js|jsx|mjs)',
    '../src/**/*.stories.@(mdx|ts|tsx|js|jsx|mjs)',
  ],
  addons: ['@storybook/addon-a11y'],
  framework: {
    name: '@storybook/web-components-vite',
    options: {},
  },
};

export default config;
