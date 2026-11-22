import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

// au-radio is only supported inside an au-radio-group, so its stories show items in a group.
// The group's own stories live under "Forms/Radio Group".
const meta = {
  title: 'Forms/Radio',
  parameters: {
    docs: {
      description: {
        component:
          'One option of an au-radio-group. It renders role="radio" on its host; the group owns the selection, tabindex and aria-disabled. The default slot takes rich label content and wins over the label property.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const LabelAndSlot: Story = {
  name: 'Label and slot',
  render: () => html`
    <div style="max-width: 28rem; padding: 2rem;">
      <au-radio-group label="Delivery" value="post">
        <au-radio value="post" label="Standard post"></au-radio>
        <au-radio value="express"><strong>Express</strong> courier, next day</au-radio>
        <au-radio value="pickup" label="Store pickup" disabled></au-radio>
      </au-radio-group>
    </div>
  `,
};
