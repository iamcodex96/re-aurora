import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ButtonStoryArgs {
  label: string;
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size: 'small' | 'medium' | 'large';
  disabled: boolean;
  loading: boolean;
}

const meta = {
  title: 'Actions/Button',
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'danger'],
    },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    label: 'Save changes',
    variant: 'primary',
    size: 'medium',
    disabled: false,
    loading: false,
  },
  render: (args: ButtonStoryArgs) => html`
    <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; padding: 2rem;">
      <au-button
        variant=${args.variant}
        size=${args.size}
        ?disabled=${args.disabled}
        ?loading=${args.loading}
      >
        ${args.label}
      </au-button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A native button with explicit variants, safe defaults, component-owned loading state, and themeable CSS custom properties. Use the theme toolbar to compare appearances.',
      },
    },
  },
} satisfies Meta<ButtonStoryArgs>;

export default meta;
type Story = StoryObj<ButtonStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 2rem;">
      <au-button variant="primary">Primary</au-button>
      <au-button variant="secondary">Secondary</au-button>
      <au-button variant="outline">Outline</au-button>
      <au-button variant="ghost">Ghost</au-button>
      <au-button variant="danger">Danger</au-button>
    </div>
  `,
};

export const States: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 2rem;">
      <au-button>Available</au-button>
      <au-button disabled>Disabled</au-button>
      <au-button loading>Saving changes</au-button>
    </div>
  `,
};
