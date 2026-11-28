// Generated custom-element registrations are refreshed after every Stencil build.
import './register-components.mjs';
import '../dist/styles.css';
import '../dist/utilities.css';
import '../dist/themes/glass.css';
import '../dist/themes/minimal.css';
import './preview.scss';
import type { Preview } from '@storybook/web-components-vite';
import { enableIconAutoload } from '../src/foundations/icons/autoload';

// Stories render icons by name (the icon catalogue, any story), so the preview opts in to autoload.
enableIconAutoload();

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
