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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="badge-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="badge-usage">
      <header class="badge-usage__intro">
        <p class="badge-usage__eyebrow">DATA DISPLAY / BADGE</p>
        <h1>Using badges</h1>
        <p>
          A badge labels status, category or metadata. It is non-interactive and takes its meaning
          from the text it carries, so never rely on color alone.
        </p>
      </header>

      <section class="badge-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code> (default) or <code>medium</code>.`,
        )}
        <div class="badge-usage__grid">
          ${Object.values(BADGE_SIZE).map(
            (size) => html`
              <article class="badge-usage__sample">
                <au-badge size=${size} color=${BADGE_COLOR.primary}>${size}</au-badge>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="badge-usage__section" data-section="shape">
        ${usageHeading(
          '02 / SHAPE',
          'Default and pill',
          html`Add <code>pill</code> for a fully rounded shape on compact labels.`,
        )}
        <div class="badge-usage__grid">
          ${Object.values(BADGE_SIZE).flatMap((size) => [
            html`
              <article class="badge-usage__sample">
                <au-badge size=${size} color=${BADGE_COLOR.info}>Default</au-badge>
                <code>${`size="${size}"`}</code>
              </article>
            `,
            html`
              <article class="badge-usage__sample">
                <au-badge size=${size} color=${BADGE_COLOR.info} pill>Pill</au-badge>
                <code>${`size="${size}" pill`}</code>
              </article>
            `,
          ])}
        </div>
      </section>

      <section class="badge-usage__section" data-section="context">
        ${usageHeading(
          '03 / CONTEXT',
          'In context',
          'Badges sit inline with consumer-owned text, so the surrounding element sets the semantics.',
        )}
        <div class="badge-usage__context">
          <p>
            Release 2.1
            <au-badge color=${BADGE_COLOR.success} variant=${BADGE_VARIANT.soft}
              >Published</au-badge
            >
          </p>
          <p>
            Payment
            <au-badge color=${BADGE_COLOR.warning} variant=${BADGE_VARIANT.outline}
              >Pending</au-badge
            >
          </p>
          <p>
            Build
            <au-badge
              color=${BADGE_COLOR.danger}
              variant=${BADGE_VARIANT.solid}
              size=${BADGE_SIZE.medium}
              >Failed</au-badge
            >
          </p>
        </div>
      </section>
    </main>
  `,
};
