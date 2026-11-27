import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-nav-link.stories.scss';

interface NavLinkStoryArgs {
  label: string;
  href: string;
  current: '' | 'page' | 'step' | 'location' | 'date' | 'time' | 'true';
  disabled: boolean;
  target: '' | '_blank';
}

// Decorative inline icon: au-nav-link has no au-icon dependency, so the slots take any element.
const dot = (slot: string) =>
  html`<svg
    slot=${slot}
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="currentColor"
  >
    <circle cx="12" cy="12" r="5" />
  </svg>`;

const meta = {
  title: 'Navigation/Nav Link',
  args: { label: 'Docs', href: '#docs', current: '', disabled: false, target: '' },
  argTypes: {
    label: { control: 'text' },
    href: { control: 'text' },
    current: {
      control: 'select',
      options: ['', 'page', 'step', 'location', 'date', 'time', 'true'],
    },
    disabled: { control: 'boolean' },
    target: { control: 'inline-radio', options: ['', '_blank'] },
  },
  /** The link sits inside a nav landmark, as it does in a navbar or a sidebar. */
  render: (args: NavLinkStoryArgs) => html`
    <nav class="nav-link-playground" aria-label="Nav link playground">
      <au-nav-link
        id="playground-link"
        href=${args.href}
        aria-current=${args.current || nothing}
        target=${args.target || nothing}
        ?disabled=${args.disabled}
        >${args.label}</au-nav-link
      >
    </nav>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A site navigation link. It renders one native <a> in its shadow root, so it keeps one tab stop and one focus ring. aria-current is written by the consumer or router on the host; the component never infers it from the URL.',
      },
    },
  },
} satisfies Meta<NavLinkStoryArgs>;

export default meta;
type Story = StoryObj<NavLinkStoryArgs>;

export const Playground: Story = {};

/** Default, current, disabled, new tab and icon slots side by side. */
export const Variants: Story = {
  render: () => html`
    <nav class="nav-link-variants" aria-label="Nav link variants">
      <article class="nav-link-variants__item" data-variant="default">
        <au-nav-link id="default" href="#default">Default</au-nav-link>
        <code>href="#default"</code>
      </article>
      <article class="nav-link-variants__item" data-variant="current">
        <au-nav-link id="current" href="#current" aria-current="page">Current</au-nav-link>
        <code>aria-current="page"</code>
      </article>
      <article class="nav-link-variants__item" data-variant="disabled">
        <au-nav-link id="disabled" href="#disabled" disabled>Disabled</au-nav-link>
        <code>disabled</code>
      </article>
      <article class="nav-link-variants__item" data-variant="new-tab">
        <au-nav-link id="new-tab" href="https://example.com" target="_blank">New tab</au-nav-link>
        <code>target="_blank"</code>
      </article>
      <article class="nav-link-variants__item" data-variant="slots">
        <au-nav-link id="slots" href="#slots"
          >${dot('start')}With icon<span slot="end"> (3)</span></au-nav-link
        >
        <code>slot="start" / slot="end"</code>
      </article>
    </nav>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="nav-link-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

/** One sample: a nav landmark named by the section holding the content, and its attribute. */
const sample = (section: string, label: string, content: unknown) => html`
  <article class="nav-link-usage__sample">
    <nav aria-label=${`Nav link ${section}`}>${content}</nav>
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="nav-link-usage">
      <header class="nav-link-usage__intro">
        <p class="nav-link-usage__eyebrow">NAVIGATION / NAV LINK</p>
        <h1>Using nav links</h1>
        <p>
          <code>au-nav-link</code> is a site navigation link for navbars and sidebars. It renders
          one native <code>a</code>, so it has one tab stop and one focus ring. You own
          <code>aria-current</code>: write it from your router, because the component never reads
          the URL.
        </p>
      </header>

      <section class="nav-link-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'A link to a destination',
          html`Set <code>href</code> and put the label in the default slot. Place the link inside a
            <code>nav</code> landmark, or inside <code>au-navbar</code> or
            <code>au-sidebar-nav</code>.`,
        )}
        <div class="nav-link-usage__grid">
          ${sample(
            'basic',
            'href="#basic-docs"',
            html`<au-nav-link id="basic-link" href="#basic-docs">Docs</au-nav-link>`,
          )}
        </div>
      </section>

      <section class="nav-link-usage__section" data-section="current">
        ${usageHeading(
          '02 / CURRENT',
          'Mark the current page',
          html`Write <code>aria-current</code> on the host: <code>page</code>, <code>step</code>,
            <code>location</code>, <code>date</code>, <code>time</code> or <code>true</code>. The
            link gets a block-end indicator and a heavier weight without shifting the layout.`,
        )}
        <div class="nav-link-usage__grid">
          ${sample(
            'current',
            'aria-current="page"',
            html`<au-nav-link id="current-link" href="#current-docs" aria-current="page"
              >Docs</au-nav-link
            >`,
          )}
        </div>
      </section>

      <section class="nav-link-usage__section" data-section="disabled">
        ${usageHeading(
          '03 / DISABLED',
          'A link that is not available',
          html`<code>disabled</code> removes the <code>href</code>, takes the link out of the tab
            order and cancels its click. Screen readers still announce it as a disabled link.`,
        )}
        <div class="nav-link-usage__grid">
          ${sample(
            'disabled',
            'disabled',
            html`<au-nav-link id="disabled-link" href="#disabled-soon" disabled>Soon</au-nav-link>`,
          )}
        </div>
      </section>

      <section class="nav-link-usage__section" data-section="new-tab">
        ${usageHeading(
          '04 / NEW TAB',
          'Open a link in a new tab',
          html`<code>target="_blank"</code> adds <code>noopener noreferrer</code> and a visually
            hidden announcement. Localize that text with <code>new-tab-label</code>.`,
        )}
        <div class="nav-link-usage__grid">
          ${sample(
            'new-tab',
            'target="_blank"',
            html`<au-nav-link id="new-tab-link" href="https://example.com" target="_blank"
              >GitHub</au-nav-link
            >`,
          )}
        </div>
      </section>

      <section class="nav-link-usage__section" data-section="slots">
        ${usageHeading(
          '05 / SLOTS',
          'An icon before and a count after',
          html`The <code>start</code> and <code>end</code> slots take any decorative element, such
            as an inline SVG icon or a count. Hide decorative icons from assistive technology.`,
        )}
        <div class="nav-link-usage__grid">
          ${sample(
            'slots',
            'slot="start" / slot="end"',
            html`<au-nav-link id="slots-link" href="#slots-inbox"
              >${dot('start')}Inbox<span slot="end"> (3)</span></au-nav-link
            >`,
          )}
        </div>
      </section>
    </main>
  `,
};
