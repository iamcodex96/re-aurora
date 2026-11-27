import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-nav-group.stories.scss';

interface NavGroupStoryArgs {
  label: string;
  open: boolean;
  nonCollapsible: boolean;
}

const meta = {
  title: 'Navigation/Nav Group',
  args: { label: 'Guides', open: false, nonCollapsible: false },
  argTypes: {
    label: { control: 'text' },
    open: { control: 'boolean' },
    nonCollapsible: { control: 'boolean' },
  },
  /** A group renders inside a sidebar nav, which owns the landmark and the current link. */
  render: (args: NavGroupStoryArgs) => html`
    <aside class="nav-group-playground">
      <au-sidebar-nav id="playground-sidebar" label="Nav group playground">
        <au-nav-group
          id="playground-group"
          ?open=${args.open}
          ?non-collapsible=${args.nonCollapsible}
        >
          <span slot="label">${args.label}</span>
          <au-nav-link href="#playground-install">Install</au-nav-link>
          <au-nav-link href="#playground-quick-start">Quick start</au-nav-link>
        </au-nav-group>
      </au-sidebar-nav>
    </aside>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A group of navigation links inside au-sidebar-nav: a native disclosure by default, or a named, always visible section with non-collapsible.',
      },
    },
  },
} satisfies Meta<NavGroupStoryArgs>;

export default meta;
type Story = StoryObj<NavGroupStoryArgs>;

export const Playground: Story = {};

/** Closed, open and non-collapsible groups side by side. */
export const Variants: Story = {
  render: () => html`
    <aside class="nav-group-variants">
      <au-sidebar-nav id="variants-sidebar" label="Nav group variants">
        <au-nav-group id="closed-group">
          <span slot="label">Closed</span>
          <au-nav-link href="#closed-1">Closed link</au-nav-link>
        </au-nav-group>
        <au-nav-group id="open-group" open>
          <span slot="label">Open</span>
          <au-nav-link href="#open-1">Open link</au-nav-link>
        </au-nav-group>
        <au-nav-group id="static-group" non-collapsible>
          <span slot="label">Static</span>
          <au-nav-link href="#static-1">Static link</au-nav-link>
        </au-nav-group>
      </au-sidebar-nav>
    </aside>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="nav-group-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="nav-group-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="nav-group-usage">
      <header class="nav-group-usage__intro">
        <p class="nav-group-usage__eyebrow">NAVIGATION / NAV GROUP</p>
        <h1>Using nav groups</h1>
        <p>
          <code>au-nav-group</code> groups navigation links inside <code>au-sidebar-nav</code>. Name
          it with an element in the <code>label</code> slot. It is a native disclosure by default,
          or an always visible, named section with <code>non-collapsible</code>.
        </p>
      </header>

      <section class="nav-group-usage__section" data-section="collapsible">
        ${usageHeading(
          '01 / COLLAPSIBLE',
          'A disclosure that starts closed',
          html`By default a group is a native <code>details</code> disclosure: the label toggles it
            and the keyboard works without extra code.`,
        )}
        <div class="nav-group-usage__grid">
          ${sample(
            'au-nav-group',
            html`
              <au-sidebar-nav id="collapsible-sidebar" label="Collapsible group">
                <au-nav-group id="collapsible-group">
                  <span slot="label">Guides</span>
                  <au-nav-link href="#collapsible-install">Install</au-nav-link>
                  <au-nav-link href="#collapsible-quick-start">Quick start</au-nav-link>
                </au-nav-group>
              </au-sidebar-nav>
            `,
          )}
        </div>
      </section>

      <section class="nav-group-usage__section" data-section="open">
        ${usageHeading(
          '02 / OPEN',
          'A disclosure that starts open',
          html`Add <code>open</code> to expand the group at first render. The property follows the
            user's toggling afterwards.`,
        )}
        <div class="nav-group-usage__grid">
          ${sample(
            'open',
            html`
              <au-sidebar-nav id="open-sidebar" label="Open group">
                <au-nav-group id="open-group" open>
                  <span slot="label">Guides</span>
                  <au-nav-link href="#open-install">Install</au-nav-link>
                  <au-nav-link href="#open-quick-start">Quick start</au-nav-link>
                </au-nav-group>
              </au-sidebar-nav>
            `,
          )}
        </div>
      </section>

      <section class="nav-group-usage__section" data-section="non-collapsible">
        ${usageHeading(
          '03 / NON-COLLAPSIBLE',
          'A section that is always visible',
          html`<code>non-collapsible</code> renders a named <code>role="group"</code> instead of a
            disclosure, for the top-level sections of a docs sidebar.`,
        )}
        <div class="nav-group-usage__grid">
          ${sample(
            'non-collapsible',
            html`
              <au-sidebar-nav id="non-collapsible-sidebar" label="Static group">
                <au-nav-group id="non-collapsible-group" non-collapsible>
                  <span slot="label">Reference</span>
                  <au-nav-link href="#non-collapsible-components">Components</au-nav-link>
                  <au-nav-link href="#non-collapsible-tokens">Tokens</au-nav-link>
                </au-nav-group>
              </au-sidebar-nav>
            `,
          )}
        </div>
      </section>

      <section class="nav-group-usage__section" data-section="nested">
        ${usageHeading(
          '04 / NESTED',
          'Groups inside groups',
          html`A group can hold another group. When a link inside is current, the sidebar opens
          every group around it.`,
        )}
        <div class="nav-group-usage__grid">
          ${sample(
            'au-nav-group > au-nav-group',
            html`
              <au-sidebar-nav id="nested-sidebar" label="Nested groups">
                <au-nav-group id="nested-outer">
                  <span slot="label">Core</span>
                  <au-nav-group id="nested-inner">
                    <span slot="label">Scheduler</span>
                    <au-nav-link href="#nested-frames">Frames</au-nav-link>
                    <au-nav-link href="#nested-timeline" aria-current="page">Timeline</au-nav-link>
                  </au-nav-group>
                </au-nav-group>
              </au-sidebar-nav>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
