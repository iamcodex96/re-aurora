import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const configDir = resolve(root, '.storybook');
await mkdir(configDir, { recursive: true });

const main = `import type { StorybookConfig } from '@storybook/web-components-vite';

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
`;

const preview = `// Generated custom-element registrations are refreshed after every Stencil build.
import './register-components.mjs';
import '../dist/styles.css';
import '../dist/utilities.css';
import '../dist/themes/glass.css';
import '../dist/themes/minimal.css';
import './preview.scss';
import type { Preview } from '@storybook/web-components-vite';

const preview: Preview = {
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Preview the same foundation tokens with different visual themes.',
      toolbar: {
        title: 'Theme',
        items: [
          { value: 'system', title: 'System preference' },
          { value: 'default', title: 'Default' },
          { value: 'dark', title: 'Dark' },
          { value: 'glass', title: 'Glass' },
          { value: 'minimal', title: 'Minimal' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'default' },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme;
      if (theme === 'system') {
        document.documentElement.removeAttribute('data-aurora-theme');
      } else {
        document.documentElement.setAttribute('data-aurora-theme', String(theme));
      }
      return Story();
    },
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
  },
  tags: ['autodocs'],
};

export default preview;
`;

await writeFile(resolve(configDir, 'main.ts'), main, 'utf8');
await writeFile(resolve(configDir, 'preview.ts'), preview, 'utf8');
await import('./generate-storybook-registration.mjs');
console.log('Repaired .storybook/main.ts and .storybook/preview.ts for Storybook 10 + Web Components.');
console.log('Removed legacy docs.autodocs from main.ts; Autodocs is enabled through preview tags.');
console.log('Generated the per-component registration entrypoint from package.json exports.');
