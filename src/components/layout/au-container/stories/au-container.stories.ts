import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { MARGIN, PADDING } from '../../../../foundations/tokens';
import { CONTAINER_SIZE } from '../au-container.constants';
import './au-container.stories.scss';

interface ContainerStoryArgs {
  size: (typeof CONTAINER_SIZE)[keyof typeof CONTAINER_SIZE];
  gutter: (typeof PADDING)[keyof typeof PADDING];
  margin: (typeof MARGIN)[keyof typeof MARGIN];
  centered: boolean;
}

const meta = {
  title: 'Layout/Container',
  args: {
    size: CONTAINER_SIZE.wide,
    gutter: PADDING.large,
    margin: MARGIN.none,
    centered: true,
  },
  argTypes: {
    size: { control: 'select', options: Object.values(CONTAINER_SIZE) },
    gutter: { control: 'select', options: Object.values(PADDING) },
    margin: { control: 'select', options: Object.values(MARGIN) },
    centered: { control: 'boolean' },
  },
  render: (args: ContainerStoryArgs) => html`
    <div class="container-story-stage">
      <au-container
        size=${args.size}
        gutter=${args.gutter}
        margin=${args.margin}
        .centered=${args.centered}
      >
        <div class="container-story-content">
          <span>AU-CONTAINER / ${args.size.toUpperCase()}</span>
          <h2>Content stays comfortably readable.</h2>
          <p>Adjust width, inline gutter, block margin and centering from the controls.</p>
        </div>
      </au-container>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A responsive maximum-width wrapper with token-backed inline gutters, optional centering and block-axis margin. Page semantics remain with the consumer.',
      },
    },
  },
} satisfies Meta<ContainerStoryArgs>;

export default meta;
type Story = StoryObj<ContainerStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="container-story-widths">
      ${Object.values(CONTAINER_SIZE).map(
        (size) => html`
          <au-container size=${size} gutter=${PADDING.medium}>
            <div class="container-story-width-item">
              <strong>${size}</strong><span>Maximum width preview</span>
            </div>
          </au-container>
        `,
      )}
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="container-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="container-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

const block = (text: string) => html`<div class="container-usage__block">${text}</div>`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="container-usage">
      <header class="container-usage__intro">
        <p class="container-usage__eyebrow">LAYOUT / CONTAINER</p>
        <h1>Using containers</h1>
        <p>
          A container limits the width of its content and adds inline padding. It carries no page
          semantics: choose the landmark or heading elements inside it yourself.
        </p>
      </header>

      <section class="container-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Maximum width',
          html`Set <code>size</code> to cap the content width. The default is <code>wide</code>;
            <code>fluid</code> removes the cap.`,
        )}
        <div class="container-usage__stack">
          ${Object.values(CONTAINER_SIZE).map((size) =>
            sample(
              `size="${size}"`,
              html`<div class="container-usage__frame">
                <au-container size=${size} gutter=${PADDING.none}>${block(size)}</au-container>
              </div>`,
            ),
          )}
        </div>
      </section>

      <section class="container-usage__section" data-section="gutter">
        ${usageHeading(
          '02 / GUTTER',
          'Inline padding',
          html`Set <code>gutter</code> to <code>none</code> or any shared spacing preset. The
            default is <code>medium</code>.`,
        )}
        <div class="container-usage__stack">
          ${Object.values(PADDING).map((gutter) =>
            sample(
              `gutter="${gutter}"`,
              html`<div class="container-usage__frame">
                <au-container size=${CONTAINER_SIZE.fluid} gutter=${gutter}
                  >${block(gutter)}</au-container
                >
              </div>`,
            ),
          )}
        </div>
      </section>

      <section class="container-usage__section" data-section="margin">
        ${usageHeading(
          '03 / MARGIN',
          'Block-axis margin',
          html`Set <code>margin</code> to add space above and below. <code>none</code> is the
            default; <code>auto</code> follows the layout of the parent.`,
        )}
        <div class="container-usage__stack">
          ${Object.values(MARGIN).map((margin) =>
            sample(
              `margin="${margin}"`,
              html`<div class="container-usage__frame">
                <au-container size=${CONTAINER_SIZE.fluid} gutter=${PADDING.none} margin=${margin}
                  >${block(margin)}</au-container
                >
              </div>`,
            ),
          )}
        </div>
      </section>

      <section class="container-usage__section" data-section="centered">
        ${usageHeading(
          '04 / CENTERED',
          'Centered or start-aligned',
          html`A capped container is centered by default. Set <code>centered</code> to
            <code>false</code> to align it to the start edge.`,
        )}
        <div class="container-usage__stack">
          ${sample(
            'centered',
            html`<div class="container-usage__frame">
              <au-container size=${CONTAINER_SIZE.small} gutter=${PADDING.none}
                >${block('centered')}</au-container
              >
            </div>`,
          )}
          ${sample(
            'centered="false"',
            html`<div class="container-usage__frame">
              <au-container size=${CONTAINER_SIZE.small} gutter=${PADDING.none} .centered=${false}
                >${block('start')}</au-container
              >
            </div>`,
          )}
        </div>
      </section>
    </main>
  `,
};
