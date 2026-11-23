import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

type DialogElement = HTMLElement & {
  show(): Promise<void>;
  hide(returnValue?: string): Promise<void>;
};

const STAGE = 'padding: 1rem;';

const links = (from: number, to: number, prefix: string): TemplateResult[] =>
  Array.from(
    { length: to - from + 1 },
    (_, index) =>
      html`<au-nav-link href=${`#${prefix}-${from + index}`}>Topic ${from + index}</au-nav-link>`,
  );

/** The docs-like tree of `Playground` and `RTL`. The current link is three groups deep. */
const docsTree = (id: string, label: string) => html`
  <au-sidebar-nav id=${id} label=${label}>
    <au-nav-group non-collapsible>
      <span slot="label">Getting started</span>
      <au-nav-link href="#install">Install</au-nav-link>
      <au-nav-link href="#quick-start">Quick start</au-nav-link>
    </au-nav-group>
    <au-nav-group id="core-group">
      <span slot="label">Core architecture</span>
      <au-nav-link id="intro-link" href="#core-intro">Introduction</au-nav-link>
      <au-nav-group id="scheduler-group">
        <span slot="label">Scheduler</span>
        <au-nav-link id="frames-link" href="#frames">Frames</au-nav-link>
        <au-nav-group id="internals-group">
          <span slot="label">Internals</span>
          <au-nav-link id="timeline-link" href="#timeline" aria-current="page"
            >Timeline</au-nav-link
          >
          <au-nav-link id="profiling-link" href="#profiling">Profiling</au-nav-link>
        </au-nav-group>
      </au-nav-group>
    </au-nav-group>
    <au-nav-group id="api-group">
      <span slot="label">API</span>
      <au-nav-link href="#api-overview">Overview</au-nav-link>
    </au-nav-group>
  </au-sidebar-nav>
`;

/**
 * The `Long List` content: seven plain links, an `Introduction` group at the start and a
 * `Chapters` group holding `Part 2`, which holds fifty links. Every group starts closed and the
 * current link is near the end of the list.
 */
const longList = () => html`
  <au-sidebar-nav id="sidebar" label="Documentation">
    <au-nav-group id="intro-group">
      <span slot="label">Introduction</span>
      <au-nav-link id="intro-start-link" href="#intro-1">Welcome</au-nav-link>
      <au-nav-link href="#intro-2">Goals</au-nav-link>
      <au-nav-link href="#intro-3">Concepts</au-nav-link>
    </au-nav-group>
    ${links(1, 7, 'plain')}
    <au-nav-group id="chapters-group">
      <span slot="label">Chapters</span>
      <au-nav-group id="part-group">
        <span slot="label">Part 2</span>
        ${links(1, 44, 'topic')}
        <au-nav-link id="current-link" href="#topic-45" aria-current="page">Topic 45</au-nav-link>
        ${links(46, 50, 'topic')}
      </au-nav-group>
    </au-nav-group>
  </au-sidebar-nav>
`;

const meta = {
  title: 'Navigation/Sidebar Nav',
  parameters: {
    docs: {
      description: {
        component:
          'A docs sidebar: a <nav> landmark named by label, collapsible or static au-nav-group sections, and au-nav-link items whose aria-current you own. The current link is revealed once per identity. Import au-sidebar-nav, au-nav-group and au-nav-link.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const Playground: Story = {
  render: () =>
    html`<aside id="aside" style=${`${STAGE} inline-size: 18rem;`}>
      ${docsTree('sidebar', 'Documentation')}
    </aside>`,
};

export const StaticSections: Story = {
  name: 'Static Sections',
  render: () =>
    html`<aside style=${`${STAGE} inline-size: 18rem;`}>
      <au-sidebar-nav id="sidebar" label="Reference">
        <au-nav-group non-collapsible>
          <span slot="label">Getting started</span>
          <au-nav-link id="install-link" href="#install">Install</au-nav-link>
          <au-nav-link href="#quick-start" aria-current="page">Quick start</au-nav-link>
        </au-nav-group>
        <au-nav-group non-collapsible>
          <span slot="label">Reference</span>
          <au-nav-link href="#components">Components</au-nav-link>
          <au-nav-link href="#tokens">Tokens</au-nav-link>
        </au-nav-group>
      </au-sidebar-nav>
    </aside>`,
};

export const LongList: Story = {
  name: 'Long List',
  render: () =>
    html`<div style="block-size: 3000px;">
      <aside id="scroller" style="block-size: 300px; overflow: auto; inline-size: 18rem;">
        ${longList()}
      </aside>
    </div>`,
};

/** The README recipe: close the dialog when a link inside it is activated. */
const closeOnLink = (event: Event): void => {
  const activated = event
    .composedPath()
    .some((node) => node instanceof HTMLAnchorElement && node.hasAttribute('href'));
  if (activated) void (document.getElementById('dialog') as DialogElement | null)?.hide();
};

export const InDialog: Story = {
  name: 'In Dialog',
  render: () =>
    html`<div id="stage" style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-button
        id="open-dialog"
        @click=${() => void (document.getElementById('dialog') as DialogElement | null)?.show()}
        >Open navigation</au-button
      >
      <au-dialog id="dialog" label="Navigation" @click=${closeOnLink}> ${longList()} </au-dialog>
    </div>`,
};

export const Rtl: Story = {
  name: 'RTL',
  render: () =>
    html`<aside dir="rtl" style=${`${STAGE} inline-size: 18rem;`}>
      ${docsTree('sidebar', 'التوثيق')}
    </aside>`,
};
