import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { BADGE_COLOR, BADGE_SIZE, BADGE_VARIANT } from '../au-badge.constants';
import './au-badge.stories.scss';

interface BadgeStoryArgs {
  variant: (typeof BADGE_VARIANT)[keyof typeof BADGE_VARIANT];
  color: (typeof BADGE_COLOR)[keyof typeof BADGE_COLOR];
  size: (typeof BADGE_SIZE)[keyof typeof BADGE_SIZE];
  pill: boolean;
}

const meta = {
  title: 'Data Display/Badge',
  args: {
    variant: BADGE_VARIANT.soft,
    color: BADGE_COLOR.success,
    size: BADGE_SIZE.small,
    pill: false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: Object.values(BADGE_VARIANT) },
    color: { control: 'select', options: Object.values(BADGE_COLOR) },
    size: { control: 'inline-radio', options: Object.values(BADGE_SIZE) },
    pill: { control: 'boolean' },
  },
  render: (args: BadgeStoryArgs) => html`
    <div class="badge-story-stage">
      <au-badge variant=${args.variant} color=${args.color} size=${args.size} .pill=${args.pill}>
        Published
      </au-badge>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A compact, non-interactive label for status, category and metadata. It does not announce itself or impose interactive semantics.',
      },
    },
  },
} satisfies Meta<BadgeStoryArgs>;

export default meta;
type Story = StoryObj<BadgeStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="badge-story-grid">
      ${Object.values(BADGE_COLOR).map(
        (color) => html`
          <div class="badge-story-item">
            <strong>${color}</strong>
            <div>
              ${Object.values(BADGE_VARIANT).map(
                (variant) => html`
                  <au-badge variant=${variant} color=${color}>${variant}</au-badge>
                `,
              )}
            </div>
          </div>
        `,
      )}
    </div>
  `,
};

export const Scale: Story = {
  render: () => html`
    <div class="badge-story-grid">
      ${Object.values(BADGE_SIZE).map(
        (size) => html`
          <div class="badge-story-item">
            <strong>${size}</strong>
            <div>
              ${Object.values(BADGE_COLOR).map(
                (color) => html`<au-badge size=${size} color=${color}>${color}</au-badge>`,
              )}
            </div>
          </div>
        `,
      )}
    </div>
  `,
};
