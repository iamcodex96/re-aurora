import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { CARD_VARIANT } from '../au-card.constants';
import { PADDING } from '../../../../foundations/tokens';
import type { CardPadding, CardVariant } from '../au-card.types';
import './au-card.stories.scss';

interface CardStoryArgs {
  variant: CardVariant;
  padding: CardPadding;
}

const meta = {
  title: 'Data Display/Card',
  argTypes: {
    variant: { control: 'select', options: Object.values(CARD_VARIANT) },
    padding: { control: 'inline-radio', options: Object.values(PADDING) },
  },
  args: { variant: CARD_VARIANT.surface, padding: PADDING.medium },
  render: (args: CardStoryArgs) => html`
    <div class="card-story-stage">
      <au-card variant=${args.variant} padding=${args.padding}>
        <div slot="header" class="card-story__header">
          <div>
            <h2>Card heading</h2>
            <p>A reusable surface with optional composition regions.</p>
          </div>
          <span class="card-story__index">01 / 03</span>
        </div>
        <p class="card-story__body">
          The default slot contains consumer-owned content. Use native semantic elements for
          headings, paragraphs, lists and actions.
        </p>
        <div slot="footer" class="card-story__footer">
          <span>Last updated just now</span>
          <au-button variant="outline" size="small">View details</au-button>
        </div>
      </au-card>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable content surface with surface, outlined, elevated and glass variants. Optional header and footer slots are removed from layout when empty; content semantics remain owned by the consumer.',
      },
    },
  },
} satisfies Meta<CardStoryArgs>;

export default meta;
type Story = StoryObj<CardStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="card-story-grid">
      ${(['surface', 'outlined', 'elevated', 'glass'] as const).map(
        (variant, index) => html`
          <au-card variant=${variant} padding=${PADDING.medium}>
            <div class="card-story__variant-label">${variant}</div>
            <h2>${variant[0]?.toUpperCase()}${variant.slice(1)} card</h2>
            <p>Each treatment responds to Aurora's semantic theme tokens.</p>
            <small>VARIANT 0${index + 1}</small>
          </au-card>
        `,
      )}
    </div>
  `,
};

export const Composition: Story = {
  render: () => html`
    <div class="card-story-stage">
      <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
        <div slot="header">
          <h2>Account overview</h2>
          <p>Header slot</p>
        </div>
        <p>Main content slot. The card does not dictate heading levels or content semantics.</p>
        <div slot="footer"><span>Footer slot</span></div>
      </au-card>
    </div>
  `,
};
