import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface LabelStoryArgs {
  label: string;
  size: 'small' | 'medium' | 'large';
  required: boolean;
}

const meta = {
  title: 'Forms/Label',
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    required: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    label: 'Email address',
    size: 'medium',
    required: false,
  },
  render: (args: LabelStoryArgs) => html`
    <div style="display: grid; gap: 0.5rem; max-width: 24rem; padding: 2rem;">
      <au-label for="storybook-email" size=${args.size} ?required=${args.required}>
        ${args.label}
      </au-label>
      <input
        id="storybook-email"
        type="email"
        placeholder="you@example.com"
        style="font: inherit; padding: 0.625rem 0.75rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md);"
      />
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A label primitive. With `for`, it renders a native label for a control in the same DOM tree scope; without `for`, it renders inline content suitable for composition inside a parent control.',
      },
    },
  },
} satisfies Meta<LabelStoryArgs>;

export default meta;
type Story = StoryObj<LabelStoryArgs>;

export const AssociatedControl: Story = {};

export const Required: Story = {
  args: { required: true },
};

export const InlineComposition: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 1rem; padding: 2rem;">
      <au-label size="small">Label content for a composite control</au-label>
      <span style="color: var(--aurora-color-text-muted);">No standalone for association</span>
    </div>
  `,
};
