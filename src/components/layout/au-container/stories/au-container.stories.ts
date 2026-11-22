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

export const Widths: Story = {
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
