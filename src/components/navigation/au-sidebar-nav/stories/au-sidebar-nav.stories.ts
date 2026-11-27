import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-sidebar-nav.stories.scss';

interface SidebarNavStoryArgs {
  label: string;
  noAutoReveal: boolean;
}

type DialogElement = HTMLElement & {
  show(): Promise<void>;
  hide(returnValue?: string): Promise<void>;
};

const STAGE = 'padding: 1rem;';

/**
 * `prefix` keeps ids unique on the Usage page, where every section shares one document. The
 * Playground passes no prefix, so its ids stay `#sidebar`, `#timeline-link`...
 */
const idOf = (prefix: string, name: string): string => (prefix ? `${prefix}-${name}` : name);

const links = (from: number, to: number, prefix: string): TemplateResult[] =>
  Array.from(
    { length: to - from + 1 },
    (_, index) =>
      html`<au-nav-link href=${`#${prefix}-${from + index}`}>Topic ${from + index}</au-nav-link>`,
  );

/** The docs-like tree of the Playground and the RTL section. The current link is three groups deep. */
const docsTree = (prefix: string, label: string, noAutoReveal = false) => html`
  <au-sidebar-nav id=${idOf(prefix, 'sidebar')} label=${label} ?no-auto-reveal=${noAutoReveal}>
    <au-nav-group non-collapsible>
      <span slot="label">Getting started</span>
      <au-nav-link href=${`#${idOf(prefix, 'install')}`}>Install</au-nav-link>
      <au-nav-link href=${`#${idOf(prefix, 'quick-start')}`}>Quick start</au-nav-link>
    </au-nav-group>
    <au-nav-group id=${idOf(prefix, 'core-group')}>
      <span slot="label">Core architecture</span>
      <au-nav-link id=${idOf(prefix, 'intro-link')} href=${`#${idOf(prefix, 'core-intro')}`}
        >Introduction</au-nav-link
      >
      <au-nav-group id=${idOf(prefix, 'scheduler-group')}>
        <span slot="label">Scheduler</span>
        <au-nav-link id=${idOf(prefix, 'frames-link')} href=${`#${idOf(prefix, 'frames')}`}
          >Frames</au-nav-link
        >
        <au-nav-group id=${idOf(prefix, 'internals-group')}>
          <span slot="label">Internals</span>
          <au-nav-link
            id=${idOf(prefix, 'timeline-link')}
            href=${`#${idOf(prefix, 'timeline')}`}
            aria-current="page"
            >Timeline</au-nav-link
          >
          <au-nav-link id=${idOf(prefix, 'profiling-link')} href=${`#${idOf(prefix, 'profiling')}`}
            >Profiling</au-nav-link
          >
        </au-nav-group>
      </au-nav-group>
    </au-nav-group>
    <au-nav-group id=${idOf(prefix, 'api-group')}>
      <span slot="label">API</span>
      <au-nav-link href=${`#${idOf(prefix, 'api-overview')}`}>Overview</au-nav-link>
    </au-nav-group>
  </au-sidebar-nav>
`;

/**
 * The long list: seven plain links, an `Introduction` group at the start and a `Chapters` group
 * holding `Part 2`, which holds fifty links. Every group starts closed and the current link is
 * near the end of the list.
 */
const longList = (prefix: string) => html`
  <au-sidebar-nav id=${idOf(prefix, 'sidebar')} label="Documentation">
    <au-nav-group id=${idOf(prefix, 'intro-group')}>
      <span slot="label">Introduction</span>
      <au-nav-link id=${idOf(prefix, 'intro-start-link')} href=${`#${prefix}-intro-1`}
        >Welcome</au-nav-link
      >
      <au-nav-link href=${`#${prefix}-intro-2`}>Goals</au-nav-link>
      <au-nav-link href=${`#${prefix}-intro-3`}>Concepts</au-nav-link>
    </au-nav-group>
    ${links(1, 7, `${prefix}-plain`)}
    <au-nav-group id=${idOf(prefix, 'chapters-group')}>
      <span slot="label">Chapters</span>
      <au-nav-group id=${idOf(prefix, 'part-group')}>
        <span slot="label">Part 2</span>
        ${links(1, 44, `${prefix}-topic`)}
        <au-nav-link
          id=${idOf(prefix, 'current-link')}
          href=${`#${prefix}-topic-45`}
          aria-current="page"
          >Topic 45</au-nav-link
        >
        ${links(46, 50, `${prefix}-topic`)}
      </au-nav-group>
    </au-nav-group>
  </au-sidebar-nav>
`;

const meta = {
  title: 'Navigation/Sidebar Nav',
  args: { label: 'Documentation', noAutoReveal: false },
  argTypes: {
    label: { control: 'text' },
    noAutoReveal: { control: 'boolean' },
  },
  render: (args: SidebarNavStoryArgs) =>
    html`<aside id="aside" style=${`${STAGE} inline-size: 18rem;`}>
      ${docsTree('', args.label, args.noAutoReveal)}
    </aside>`,
  parameters: {
    docs: {
      description: {
        component:
          'A docs sidebar: a <nav> landmark named by label, collapsible or static au-nav-group sections, and au-nav-link items whose aria-current you own. The current link is revealed once per identity. Import au-sidebar-nav, au-nav-group and au-nav-link.',
      },
    },
  },
} satisfies Meta<SidebarNavStoryArgs>;

export default meta;
type Story = StoryObj<SidebarNavStoryArgs>;

export const Playground: Story = {};

/** Closed groups, a revealed current link, a held-closed one and static sections side by side. */
export const Variants: Story = {
  render: () => html`
    <div class="sidebar-nav-variants">
      <article class="sidebar-nav-variants__item" data-variant="closed">
        <au-sidebar-nav id="variant-closed-sidebar" label="Closed groups">
          <au-nav-group id="variant-closed-group">
            <span slot="label">Guides</span>
            <au-nav-link href="#variant-closed-install">Install</au-nav-link>
          </au-nav-group>
          <au-nav-link href="#variant-closed-api">API</au-nav-link>
        </au-sidebar-nav>
        <code>&lt;au-nav-group&gt;</code>
      </article>
      <article class="sidebar-nav-variants__item" data-variant="current">
        <au-sidebar-nav id="variant-current-sidebar" label="Current link revealed">
          <au-nav-group id="variant-current-group">
            <span slot="label">Guides</span>
            <au-nav-link href="#variant-current-install">Install</au-nav-link>
            <au-nav-link href="#variant-current-quick-start" aria-current="page"
              >Quick start</au-nav-link
            >
          </au-nav-group>
        </au-sidebar-nav>
        <code>aria-current="page"</code>
      </article>
      <article class="sidebar-nav-variants__item" data-variant="no-auto-reveal">
        <au-sidebar-nav id="variant-no-auto-reveal-sidebar" label="Held closed" no-auto-reveal>
          <au-nav-group id="variant-no-auto-reveal-group">
            <span slot="label">Guides</span>
            <au-nav-link href="#variant-no-auto-reveal-install">Install</au-nav-link>
            <au-nav-link href="#variant-no-auto-reveal-quick-start" aria-current="page"
              >Quick start</au-nav-link
            >
          </au-nav-group>
        </au-sidebar-nav>
        <code>no-auto-reveal</code>
      </article>
      <article class="sidebar-nav-variants__item" data-variant="static">
        <au-sidebar-nav id="variant-static-sidebar" label="Static sections">
          <au-nav-group non-collapsible>
            <span slot="label">Getting started</span>
            <au-nav-link href="#variant-static-install">Install</au-nav-link>
          </au-nav-group>
          <au-nav-group non-collapsible>
            <span slot="label">Reference</span>
            <au-nav-link href="#variant-static-components">Components</au-nav-link>
          </au-nav-group>
        </au-sidebar-nav>
        <code>non-collapsible</code>
      </article>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="sidebar-nav-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="sidebar-nav-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

/** The README recipe: close the dialog when a link inside it is activated. */
const closeOnLink = (event: Event): void => {
  const activated = event
    .composedPath()
    .some((node) => node instanceof HTMLAnchorElement && node.hasAttribute('href'));
  if (activated) void (document.getElementById('in-dialog-dialog') as DialogElement | null)?.hide();
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="sidebar-nav-usage">
      <header class="sidebar-nav-usage__intro">
        <p class="sidebar-nav-usage__eyebrow">NAVIGATION / SIDEBAR NAV</p>
        <h1>Using sidebar navigation</h1>
        <p>
          <code>au-sidebar-nav</code> is a docs sidebar: one <code>nav</code> landmark named by
          <code>label</code>, holding <code>au-nav-group</code> sections and
          <code>au-nav-link</code> items. You own <code>aria-current</code>; the sidebar opens the
          groups around the current link once and scrolls it into view inside its own scroller.
        </p>
      </header>

      <section class="sidebar-nav-usage__section" data-section="docs-tree">
        ${usageHeading(
          '01 / DOCS TREE',
          'Groups, nested groups and a current link',
          html`A static section, collapsible groups nested three deep, and plain links. The current
            link, <code>aria-current="page"</code>, is three groups deep, so those groups open and
            the deeper links are indented.`,
        )}
        <div class="sidebar-nav-usage__grid">
          ${sample(
            'label="Documentation"',
            html`<aside id="docs-tree-aside">${docsTree('docs-tree', 'Documentation')}</aside>`,
          )}
        </div>
      </section>

      <section class="sidebar-nav-usage__section" data-section="static-sections">
        ${usageHeading(
          '02 / STATIC SECTIONS',
          'Always visible sections',
          html`<code>non-collapsible</code> groups are named <code>role="group"</code> sections
            without a disclosure. Their links are plain tab stops.`,
        )}
        <div class="sidebar-nav-usage__grid">
          ${sample(
            'non-collapsible',
            html`
              <aside>
                <au-sidebar-nav id="static-sections-sidebar" label="Reference">
                  <au-nav-group non-collapsible>
                    <span slot="label">Getting started</span>
                    <au-nav-link id="static-sections-install-link" href="#static-sections-install"
                      >Install</au-nav-link
                    >
                    <au-nav-link href="#static-sections-quick-start" aria-current="page"
                      >Quick start</au-nav-link
                    >
                  </au-nav-group>
                  <au-nav-group non-collapsible>
                    <span slot="label">Reference</span>
                    <au-nav-link href="#static-sections-components">Components</au-nav-link>
                    <au-nav-link href="#static-sections-tokens">Tokens</au-nav-link>
                  </au-nav-group>
                </au-sidebar-nav>
              </aside>
            `,
          )}
        </div>
      </section>

      <section class="sidebar-nav-usage__section" data-section="long-list">
        ${usageHeading(
          '03 / LONG LIST',
          'A long list inside its own scroller',
          html`The sidebar reveals the current link by scrolling its nearest scroller, never the
            page. Here a fifty-link group sits in a short box and the current link, near its end, is
            brought into view. When <code>aria-current</code> moves, the new link is revealed.`,
        )}
        <div class="sidebar-nav-usage__grid">
          ${sample(
            'overflow: auto',
            html`
              <aside id="long-list-scroller" class="sidebar-nav-usage__scroller" tabindex="0">
                ${longList('long-list')}
              </aside>
            `,
          )}
        </div>
      </section>

      <section class="sidebar-nav-usage__section" data-section="in-dialog">
        ${usageHeading(
          '04 / IN A DIALOG',
          'A sidebar inside a modal dialog',
          html`On small screens the sidebar can live in <code>au-dialog</code>. The current link is
            revealed inside the dialog body when it opens, and a listener closes the dialog when a
            link is activated.`,
        )}
        <div class="sidebar-nav-usage__grid">
          ${sample(
            'au-sidebar-nav inside au-dialog',
            html`
              <div>
                <au-button
                  id="in-dialog-open"
                  @click=${() =>
                    void (
                      document.getElementById('in-dialog-dialog') as DialogElement | null
                    )?.show()}
                  >Open navigation</au-button
                >
                <au-dialog id="in-dialog-dialog" label="Navigation" @click=${closeOnLink}>
                  ${longList('in-dialog')}
                </au-dialog>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="sidebar-nav-usage__section" data-section="rtl">
        ${usageHeading(
          '05 / RIGHT TO LEFT',
          'Mirrored for right-to-left text',
          html`Set <code>dir="rtl"</code> on an ancestor. The current indicator, the guide lines and
            the indentation move to the right edge.`,
        )}
        <div class="sidebar-nav-usage__grid">
          ${sample('dir="rtl"', html`<aside dir="rtl">${docsTree('rtl', 'التوثيق')}</aside>`)}
        </div>
      </section>
    </main>
  `,
};
