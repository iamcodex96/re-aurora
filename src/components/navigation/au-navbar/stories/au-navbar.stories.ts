import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { NAVBAR_COLLAPSE } from '../au-navbar.constants';
import './au-navbar.stories.scss';

interface NavbarStoryArgs {
  collapse: (typeof NAVBAR_COLLAPSE)[keyof typeof NAVBAR_COLLAPSE];
  label: string;
  menuLabel: string;
  sticky: boolean;
}

const STAGE = 'padding-block-end: 2rem;';

/**
 * Brand of every sample. `prefix` keeps ids unique on the Usage page, where every section shares
 * one document. The Playground passes no prefix, so its ids stay `#brand`, `#docs-link`...
 */
const idOf = (prefix: string, name: string): string => (prefix ? `${prefix}-${name}` : name);

const brand = (prefix = '') =>
  html`<a slot="brand" id=${idOf(prefix, 'brand')} href="#home" style="font-weight: 600;"
    >re;Flux</a
  >`;

/** Three links of every sample. `Docs` is the current page. */
const links = (prefix = '', extra: TemplateResult | string = '') => html`
  <au-nav-link slot="links" id=${idOf(prefix, 'docs-link')} href="#docs" aria-current="page"
    >Docs</au-nav-link
  >
  <au-nav-link slot="links" id=${idOf(prefix, 'guides-link')} href="#guides">Guides</au-nav-link>
  <au-nav-link slot="links" id=${idOf(prefix, 'playground-link')} href="#playground"
    >Playground</au-nav-link
  >
  ${extra}
`;

const softLink = (prefix: string) =>
  html`<au-nav-link slot="links" id=${idOf(prefix, 'soon-link')} href="#soon" disabled
    >Soon</au-nav-link
  >`;

const meta = {
  title: 'Navigation/Navbar',
  argTypes: {
    collapse: { control: 'select', options: Object.values(NAVBAR_COLLAPSE) },
    label: { control: 'text' },
    menuLabel: { control: 'text' },
    sticky: { control: 'boolean' },
  },
  args: { collapse: NAVBAR_COLLAPSE.md, label: 'Main', menuLabel: 'Menu', sticky: false },
  render: (args: NavbarStoryArgs) => html`
    <div style=${STAGE}>
      <header>
        <au-navbar
          id="navbar"
          label=${args.label}
          menu-label=${args.menuLabel}
          collapse=${args.collapse}
          ?sticky=${args.sticky}
        >
          ${brand()} ${links()}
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

/** Expanded, with a disabled link, with actions and collapsed bars, one under the other. */
export const Variants: Story = {
  render: () => html`
    <div class="navbar-variants">
      <article class="navbar-variants__item" data-variant="default">
        <au-navbar id="variant-default-navbar" label="Default" collapse="never">
          ${brand('variant-default')} ${links('variant-default')}
        </au-navbar>
        <code>collapse="never"</code>
      </article>
      <article class="navbar-variants__item" data-variant="disabled-link">
        <au-navbar id="variant-disabled-link-navbar" label="Disabled link" collapse="never">
          ${brand('variant-disabled-link')}
          ${links('variant-disabled-link', softLink('variant-disabled-link'))}
        </au-navbar>
        <code>&lt;au-nav-link disabled&gt;</code>
      </article>
      <article class="navbar-variants__item" data-variant="with-actions">
        <au-navbar id="variant-with-actions-navbar" label="With actions" collapse="never">
          ${brand('variant-with-actions')} ${links('variant-with-actions')}
          <au-button
            slot="actions"
            id="variant-with-actions-theme"
            variant="ghost"
            aria-label="Toggle theme"
            >Theme</au-button
          >
          <au-button slot="actions" id="variant-with-actions-sign-in" size="small"
            >Sign in</au-button
          >
        </au-navbar>
        <code>slot="actions"</code>
      </article>
      <article class="navbar-variants__item" data-variant="collapsed">
        <au-navbar id="variant-collapsed-navbar" label="Collapsed" collapse="always">
          ${brand('variant-collapsed')} ${links('variant-collapsed')}
        </au-navbar>
        <code>collapse="always"</code>
      </article>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="navbar-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="navbar-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="navbar-usage">
      <header class="navbar-usage__intro">
        <p class="navbar-usage__eyebrow">NAVIGATION / NAVBAR</p>
        <h1>Using navbars</h1>
        <p>
          <code>au-navbar</code> is a site header with <code>brand</code>, <code>links</code> and
          <code>actions</code> slots. The links sit in one named <code>nav</code> landmark and
          collapse into a menu button below a breakpoint. Fill <code>links</code> with
          <code>au-nav-link</code> and write <code>aria-current</code> yourself.
        </p>
      </header>

      <section class="navbar-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Brand and links',
          html`Name the landmark with <code>label</code> (default <code>Main</code>). The bar stays
            expanded from the <code>md</code> breakpoint up and collapses below it.`,
        )}
        <div class="navbar-usage__grid">
          ${sample(
            'label="Basic"',
            html`
              <au-navbar id="basic-navbar" label="Basic">
                ${brand('basic')} ${links('basic')}
              </au-navbar>
            `,
          )}
        </div>
      </section>

      <section class="navbar-usage__section" data-section="collapsed">
        ${usageHeading(
          '02 / COLLAPSED',
          'Collapse to a menu button',
          html`<code>collapse</code> takes <code>sm</code>, <code>md</code> (default),
            <code>lg</code>, <code>xl</code>, <code>xxl</code>, <code>always</code> or
            <code>never</code>. Rename the button with <code>menu-label</code>. Escape, a click on a
            link or a click outside closes the menu.`,
        )}
        <div class="navbar-usage__grid">
          ${sample(
            'collapse="always"',
            html`
              <au-navbar id="collapsed-navbar" label="Collapsed" collapse="always">
                ${brand('collapsed')} ${links('collapsed', softLink('collapsed'))}
                <button slot="actions" id="collapsed-actions-button" type="button">Theme</button>
              </au-navbar>
              <p id="collapsed-below">Page content below the bar.</p>
            `,
          )}
        </div>
      </section>

      <section class="navbar-usage__section" data-section="sticky">
        ${usageHeading(
          '03 / STICKY',
          'Stay at the top while scrolling',
          html`<code>sticky</code> keeps the bar at the top of its scrolling parent. Move it down
            with <code>--aurora-navbar-sticky-offset</code>. The box below scrolls: scroll it to see
            the bar stay.`,
        )}
        <div class="navbar-usage__grid">
          ${sample(
            'sticky',
            html`
              <div id="sticky-scroller" class="navbar-usage__scroller" tabindex="0">
                <!-- A sticky bar sticks only inside its parent's box, so the parent spans the long page. -->
                <au-navbar id="sticky-navbar" label="Sticky" sticky>
                  ${brand('sticky')} ${links('sticky')}
                </au-navbar>
                <div style="block-size: 4000px; padding: 1rem;">
                  <p>A long page: scroll to see the bar stay at the top.</p>
                </div>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="navbar-usage__section" data-section="with-actions">
        ${usageHeading(
          '04 / WITH ACTIONS',
          'Buttons at the end of the bar',
          html`Put buttons in <code>slot="actions"</code>. They stay outside the navigation landmark
            and stay visible when the links collapse.`,
        )}
        <div class="navbar-usage__grid">
          ${sample(
            'slot="actions"',
            html`
              <au-navbar id="with-actions-navbar" label="With actions">
                ${brand('with-actions')} ${links('with-actions')}
                <au-button
                  slot="actions"
                  id="with-actions-theme-toggle"
                  variant="ghost"
                  aria-label="Toggle theme"
                  >Theme</au-button
                >
                <au-button slot="actions" id="with-actions-sign-in" size="small">Sign in</au-button>
              </au-navbar>
            `,
          )}
        </div>
      </section>

      <section class="navbar-usage__section" data-section="new-tab">
        ${usageHeading(
          '05 / NEW TAB LINK',
          'A link that opens a new tab',
          html`An <code>au-nav-link</code> with <code>target="_blank"</code> adds the new-tab
            indicator and a hidden announcement.`,
        )}
        <div class="navbar-usage__grid">
          ${sample(
            'target="_blank"',
            html`
              <au-navbar id="new-tab-navbar" label="New tab">
                ${brand('new-tab')}
                ${links(
                  'new-tab',
                  html`<au-nav-link
                    slot="links"
                    id="new-tab-github-link"
                    href="https://example.com"
                    target="_blank"
                    >GitHub</au-nav-link
                  >`,
                )}
              </au-navbar>
            `,
          )}
        </div>
      </section>

      <section class="navbar-usage__section" data-section="disabled-link">
        ${usageHeading(
          '06 / DISABLED LINK',
          'A link that is not available yet',
          html`<code>disabled</code> on the <code>au-nav-link</code> keeps it in the bar but out of
            the tab order.`,
        )}
        <div class="navbar-usage__grid">
          ${sample(
            'disabled',
            html`
              <au-navbar id="disabled-link-navbar" label="Disabled link">
                ${brand('disabled-link')} ${links('disabled-link', softLink('disabled-link'))}
              </au-navbar>
            `,
          )}
        </div>
      </section>

      <section class="navbar-usage__section" data-section="rtl">
        ${usageHeading(
          '07 / RIGHT TO LEFT',
          'Mirrored for right-to-left text',
          html`Set <code>dir="rtl"</code> on an ancestor. The brand moves to the right, the actions
            to the left, and the current indicator sits on the inline start of the open menu.`,
        )}
        <div class="navbar-usage__grid" dir="rtl">
          ${sample(
            'dir="rtl"',
            html`
              <au-navbar id="rtl-navbar" label="RTL">
                ${brand('rtl')} ${links('rtl')}
                <button slot="actions" id="rtl-actions-button" type="button">Theme</button>
              </au-navbar>
              <au-navbar id="rtl-navbar-collapsed" label="RTL collapsed" collapse="always">
                ${brand('rtl-collapsed')} ${links('rtl-collapsed')}
                <button slot="actions" type="button">Theme</button>
              </au-navbar>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
