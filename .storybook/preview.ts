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
    colorScheme: {
      name: 'Color scheme',
      description: 'Applies to the Glass and Minimal themes.',
      toolbar: {
        title: 'Color scheme',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'default' },
  decorators: [
    (Story, context) => {
      const root = document.documentElement;
      const theme = context.globals.theme;
      if (theme === 'system') {
        root.removeAttribute('data-aurora-theme');
      } else {
        root.setAttribute('data-aurora-theme', String(theme));
      }
      // While the colorScheme global is unset the attribute is not touched, so specs and stories
      // that set it themselves keep working. Only Glass and Minimal have a dark color scheme.
      const scheme = context.globals.colorScheme;
      if (scheme === 'light' || scheme === 'dark') {
        if (scheme === 'dark' && (theme === 'glass' || theme === 'minimal')) {
          root.setAttribute('data-aurora-color-scheme', 'dark');
        } else {
          root.removeAttribute('data-aurora-color-scheme');
        }
      }
      return Story();
    },
  ],
  parameters: {
    layout: 'fullscreen',
    options: { storySort: { order: ['Introduction', 'Foundations'] } },
    controls: { expanded: true },
    a11y: { test: 'error' },
    backgrounds: { disable: true },
  },
  tags: ['autodocs'],
};

export default preview;
