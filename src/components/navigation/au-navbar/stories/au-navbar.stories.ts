import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { NAVBAR_COLLAPSE } from '../au-navbar.constants';

interface NavbarStoryArgs {
  collapse: (typeof NAVBAR_COLLAPSE)[keyof typeof NAVBAR_COLLAPSE];
}

const STAGE = 'padding-block-end: 2rem;';

/** Brand and links of every story. `Docs` is the current page. */
const brand = html`<a slot="brand" id="brand" href="#home" style="font-weight: 600;">re;Flux</a>`;
const links = (extra: TemplateResult | string = '') => html`
  <au-nav-link slot="links" id="docs-link" href="#docs" aria-current="page">Docs</au-nav-link>
  <au-nav-link slot="links" id="guides-link" href="#guides">Guides</au-nav-link>
  <au-nav-link slot="links" id="playground-link" href="#playground">Playground</au-nav-link>
  ${extra}
`;

const meta = {
  title: 'Navigation/Navbar',
  argTypes: {
    collapse: { control: 'select', options: Object.values(NAVBAR_COLLAPSE) },
  },
  args: { collapse: NAVBAR_COLLAPSE.md },
  render: (args: NavbarStoryArgs) => html`
    <div style=${STAGE}>
      <header>
        <au-navbar id="navbar" label="Main" collapse=${args.collapse}>
          ${brand} ${links()}
        </au-navbar>
      </header>
      <p style="padding: 1rem;">
        Resize the window to see the menu button appear below the breakpoint.
      </p>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A site header: brand, links and actions slots, a <nav> landmark named by label, a collapse to a menu button below a breakpoint, and an optional sticky position. Import au-navbar and au-nav-link.',
      },
    },
  },
} satisfies Meta<NavbarStoryArgs>;

export default meta;
type Story = StoryObj<NavbarStoryArgs>;

export const Playground: Story = {};

export const Collapsed: Story = {
  render: () => html`
    <div style=${STAGE}>
      <header>
        <au-navbar id="navbar" label="Main" collapse="always">
          ${brand}
          ${links(
            html`<au-nav-link slot="links" id="soon-link" href="#soon" disabled>Soon</au-nav-link>`,
          )}
          <button slot="actions" id="actions-button" type="button">Theme</button>
        </au-navbar>
      </header>
      <p id="below" style="padding: 1rem;">Page content below the bar.</p>
    </div>
  `,
};

export const Sticky: Story = {
  render: () => html`
    <!-- A sticky bar sticks only inside its parent's box, so the parent spans the long page. -->
    <div>
      <au-navbar id="navbar" label="Main" sticky>${brand} ${links()}</au-navbar>
      <div style="block-size: 4000px; padding: 1rem;">
        <p>A long page: scroll to see the bar stay at the top.</p>
      </div>
    </div>
  `,
};

export const WithActions: Story = {
  name: 'With Actions',
  render: () => html`
    <div style=${STAGE}>
      <header>
        <au-navbar id="navbar" label="Main">
          ${brand} ${links()}
          <au-button slot="actions" id="theme-toggle" variant="ghost" aria-label="Toggle theme"
            >Theme</au-button
          >
          <au-button slot="actions" id="sign-in" size="small">Sign in</au-button>
        </au-navbar>
      </header>
    </div>
  `,
};

export const NewTabLink: Story = {
  name: 'New Tab Link',
  render: () => html`
    <div style=${STAGE}>
      <header>
        <au-navbar id="navbar" label="Main">
          ${brand}
          ${links(
            html`<au-nav-link
              slot="links"
              id="github-link"
              href="https://example.com"
              target="_blank"
              >GitHub</au-nav-link
            >`,
          )}
        </au-navbar>
      </header>
    </div>
  `,
};

export const DisabledLink: Story = {
  name: 'Disabled Link',
  render: () => html`
    <div style=${STAGE}>
      <header>
        <au-navbar id="navbar" label="Main">
          ${brand}
          ${links(
            html`<au-nav-link slot="links" id="soon-link" href="#soon" disabled>Soon</au-nav-link>`,
          )}
        </au-navbar>
      </header>
    </div>
  `,
};

export const Rtl: Story = {
  name: 'RTL',
  render: () => html`
    <div dir="rtl" style=${STAGE}>
      <header>
        <au-navbar id="navbar" label="Main">
          ${brand} ${links()}
          <button slot="actions" id="actions-button" type="button">Theme</button>
        </au-navbar>
      </header>
      <header style="margin-block-start: 1rem;">
        <au-navbar id="navbar-collapsed" label="Collapsed" collapse="always">
          ${brand} ${links()}
          <button slot="actions" type="button">Theme</button>
        </au-navbar>
      </header>
    </div>
  `,
};
