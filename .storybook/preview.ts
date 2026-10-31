import '../src/styles/global.scss';
import './preview.scss';
import type { Preview } from '@storybook/web-components-vite';

const preview: Preview = {
  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Preview the Aurora design tokens in light and dark themes.',
      toolbar: {
        title: 'Theme',
        items: [
          { value: 'system', title: 'System preference' },
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  initialGlobals: {
    theme: 'system',
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme;
      if (theme === 'light' || theme === 'dark') {
        document.documentElement.setAttribute('data-aurora-theme', theme);
      } else {
        document.documentElement.removeAttribute('data-aurora-theme');
      }
      return Story();
    },
  ],
  parameters: {
    layout: 'fullscreen',
    controls: {
      expanded: true,
    },
    a11y: {
      test: 'error',
    },
  },
  tags: ['autodocs'],
};

export default preview;
