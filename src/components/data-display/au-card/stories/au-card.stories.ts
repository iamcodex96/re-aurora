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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="card-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="card-usage">
      <header class="card-usage__intro">
        <p class="card-usage__eyebrow">DATA DISPLAY / CARD</p>
        <h1>Using cards</h1>
        <p>
          A card is a themeable surface. It sets spacing and treatment; the headings, lists and
          actions inside stay consumer-owned semantic HTML.
        </p>
      </header>

      <section class="card-usage__section" data-section="padding">
        ${usageHeading(
          '01 / PADDING',
          'Padding scale',
          html`Set <code>padding</code> to <code>none</code> or any shared spacing preset. The
            default is <code>medium</code>.`,
        )}
        <div class="card-usage__grid">
          ${Object.values(PADDING).map(
            (padding) => html`
              <div class="card-usage__sample">
                <au-card variant=${CARD_VARIANT.outlined} padding=${padding}>
                  <p>Content</p>
                </au-card>
                <code>${`padding="${padding}"`}</code>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="card-usage__section" data-section="composition">
        ${usageHeading(
          '02 / COMPOSITION',
          'Header, body and footer',
          html`The <code>header</code> and <code>footer</code> slots are optional and leave the
            layout when empty.`,
        )}
        <div class="card-usage__composition">
          <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
            <div slot="header">
              <h3>Account overview</h3>
              <p>Header slot</p>
            </div>
            <p>Main content slot. The card does not dictate heading levels or content semantics.</p>
            <div slot="footer"><span>Footer slot</span></div>
          </au-card>
          <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
            <p>Body only. Empty header and footer regions take no space.</p>
          </au-card>
        </div>
      </section>

      <section class="card-usage__section" data-section="link-card">
        ${usageHeading(
          '03 / LINK CARD',
          'A card that is one link',
          html`Put one native <code>&lt;a class="aurora-card-link"&gt;</code> in the heading. The
            whole card becomes the link: one tab stop, one accessible name. A secondary control
            needs <code>position: relative; z-index: 1</code>.`,
        )}
        <div class="card-usage__link-card">
          <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
            <h3 slot="header">
              <a class="aurora-card-link" href="#link-card-target">Quarterly report</a>
            </h3>
            <p id="link-card-target">
              The heading link covers this card. Text inside the card cannot be selected by
              dragging.
            </p>
            <div slot="footer">
              <au-button class="card-usage__action" variant="outline" size="small">Share</au-button>
            </div>
          </au-card>
        </div>
      </section>
    </main>
  `,
};
