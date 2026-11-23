import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

const meta = {
  title: 'Navigation/Nav Group',
  parameters: {
    docs: {
      description: {
        component:
          'A group of navigation links inside au-sidebar-nav: a native disclosure by default, or a named, always visible section with non-collapsible.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const States: Story = {
  render: () =>
    html`<aside style="padding: 1rem; inline-size: 18rem;">
      <au-sidebar-nav id="sidebar" label="Groups">
        <au-nav-group id="closed-group">
          <span slot="label">Closed</span>
          <au-nav-link href="#closed-1">Closed link</au-nav-link>
        </au-nav-group>
        <au-nav-group id="open-group" open>
          <span slot="label">Open</span>
          <au-nav-link href="#open-1">Open link</au-nav-link>
        </au-nav-group>
        <au-nav-group id="static-group" non-collapsible>
          <span slot="label">Static</span>
          <au-nav-link href="#static-1">Static link</au-nav-link>
        </au-nav-group>
      </au-sidebar-nav>
    </aside>`,
};
