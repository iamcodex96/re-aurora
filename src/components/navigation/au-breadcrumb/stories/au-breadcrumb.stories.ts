import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

// The breadcrumb has no surface of its own, so the story paints the themed canvas that a docs page
// would, and contrast is measured against it.
const STAGE =
  'padding: 1rem; background: var(--aurora-color-canvas); color: var(--aurora-color-text);';

const meta = {
  title: 'Navigation/Breadcrumb',
  parameters: {
    docs: {
      description: {
        component:
          'A breadcrumb trail. A <nav> named by the label prop holds an ordered list of au-breadcrumb-item crumbs. The last item is the current page and is marked by the component, never by the consumer. An item without an href is a text crumb. The separator is drawn by CSS and hidden from assistive technology.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** FB from the spec: a link, a text crumb and the current link, between two buttons for Tab tests. */
export const Playground: Story = {
  render: () => html`
    <div style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-breadcrumb id="breadcrumb">
        <au-breadcrumb-item id="docs" href="#docs">Docs</au-breadcrumb-item>
        <au-breadcrumb-item id="core">Core architecture</au-breadcrumb-item>
        <au-breadcrumb-item id="intro" href="#intro">Introduction</au-breadcrumb-item>
      </au-breadcrumb>
      <button id="after" type="button">After</button>
    </div>
  `,
};

export const CustomSeparator: Story = {
  name: 'Custom Separator',
  render: () => html`
    <div style=${STAGE}>
      <au-breadcrumb id="breadcrumb" style="--aurora-breadcrumb-separator: '›';">
        <au-breadcrumb-item id="docs" href="#docs">Docs</au-breadcrumb-item>
        <au-breadcrumb-item id="core">Core architecture</au-breadcrumb-item>
        <au-breadcrumb-item id="intro" href="#intro">Introduction</au-breadcrumb-item>
      </au-breadcrumb>
    </div>
  `,
};

/** Six levels in a 320px wrapper: the list wraps and never scrolls sideways. */
export const LongTrail: Story = {
  name: 'Long Trail',
  render: () => html`
    <div style=${STAGE}>
      <div id="wrapper" style="inline-size: 320px;">
        <au-breadcrumb id="breadcrumb">
          <au-breadcrumb-item id="first" href="#docs">Docs</au-breadcrumb-item>
          <au-breadcrumb-item href="#core">Core architecture</au-breadcrumb-item>
          <au-breadcrumb-item href="#scheduler">Scheduler</au-breadcrumb-item>
          <au-breadcrumb-item href="#frames">Frames and timelines</au-breadcrumb-item>
          <au-breadcrumb-item href="#internals">Internals</au-breadcrumb-item>
          <au-breadcrumb-item id="last" href="#profiling">Profiling</au-breadcrumb-item>
        </au-breadcrumb>
      </div>
    </div>
  `,
};

/** Long labels are cut visually at 8rem; the accessible name stays complete. */
export const Truncated: Story = {
  render: () => html`
    <div style=${STAGE}>
      <au-breadcrumb id="breadcrumb" style="--aurora-breadcrumb-item-max-inline-size: 8rem;">
        <au-breadcrumb-item id="docs" href="#docs">Docs</au-breadcrumb-item>
        <au-breadcrumb-item id="long" href="#long"
          >A very long section title that cannot fit</au-breadcrumb-item
        >
        <au-breadcrumb-item id="intro" href="#intro">Introduction</au-breadcrumb-item>
      </au-breadcrumb>
    </div>
  `,
};

export const NewTab: Story = {
  name: 'New Tab',
  render: () => html`
    <div style=${STAGE}>
      <au-breadcrumb id="breadcrumb">
        <au-breadcrumb-item id="external" href="https://example.com" target="_blank"
          >Example site</au-breadcrumb-item
        >
        <au-breadcrumb-item id="docs" href="#docs">Docs</au-breadcrumb-item>
        <au-breadcrumb-item id="intro" href="#intro">Introduction</au-breadcrumb-item>
      </au-breadcrumb>
    </div>
  `,
};

export const RTL: Story = {
  name: 'RTL',
  render: () => html`
    <div dir="rtl" style=${STAGE}>
      <au-breadcrumb id="breadcrumb" label="مسار التنقل">
        <au-breadcrumb-item id="docs" href="#docs">التوثيق</au-breadcrumb-item>
        <au-breadcrumb-item id="core">البنية الأساسية</au-breadcrumb-item>
        <au-breadcrumb-item id="intro" href="#intro">مقدمة</au-breadcrumb-item>
      </au-breadcrumb>
    </div>
  `,
};
