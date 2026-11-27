import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-breadcrumb.stories.scss';

interface BreadcrumbStoryArgs {
  label: string;
}

// The breadcrumb has no surface of its own, so the Playground paints the themed canvas that a
// docs page would, and contrast is measured against it. The Variants and Usage samples do too.
const STAGE =
  'padding: 1rem; background: var(--aurora-color-canvas); color: var(--aurora-color-text);';

const meta = {
  title: 'Navigation/Breadcrumb',
  args: { label: 'Breadcrumb' },
  argTypes: { label: { control: 'text' } },
  /** A link, a text crumb and the current link, between two buttons for Tab tests. */
  render: (args: BreadcrumbStoryArgs) => html`
    <div style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-breadcrumb id="breadcrumb" label=${args.label}>
        <au-breadcrumb-item id="docs" href="#docs">Docs</au-breadcrumb-item>
        <au-breadcrumb-item id="core">Core architecture</au-breadcrumb-item>
        <au-breadcrumb-item id="intro" href="#intro">Introduction</au-breadcrumb-item>
      </au-breadcrumb>
      <button id="after" type="button">After</button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A breadcrumb trail. A <nav> named by the label prop holds an ordered list of au-breadcrumb-item crumbs. The last item is the current page and is marked by the component, never by the consumer. An item without an href is a text crumb. The separator is drawn by CSS and hidden from assistive technology.',
      },
    },
  },
} satisfies Meta<BreadcrumbStoryArgs>;

export default meta;
type Story = StoryObj<BreadcrumbStoryArgs>;

export const Playground: Story = {};

/** A trail ending in a link, a trail ending in a text crumb, and a link that opens a new tab. */
export const Variants: Story = {
  render: () => html`
    <div class="breadcrumb-variants">
      <article class="breadcrumb-variants__item" data-variant="current-link">
        <au-breadcrumb id="variant-current-link-breadcrumb" label="Current link">
          <au-breadcrumb-item href="#variant-current-link-docs">Docs</au-breadcrumb-item>
          <au-breadcrumb-item>Core architecture</au-breadcrumb-item>
          <au-breadcrumb-item href="#variant-current-link-intro">Introduction</au-breadcrumb-item>
        </au-breadcrumb>
        <code>href on the last item</code>
      </article>
      <article class="breadcrumb-variants__item" data-variant="current-text">
        <au-breadcrumb id="variant-current-text-breadcrumb" label="Current text">
          <au-breadcrumb-item href="#variant-current-text-docs">Docs</au-breadcrumb-item>
          <au-breadcrumb-item>Core architecture</au-breadcrumb-item>
        </au-breadcrumb>
        <code>no href on the last item</code>
      </article>
      <article class="breadcrumb-variants__item" data-variant="new-tab">
        <au-breadcrumb id="variant-new-tab-breadcrumb" label="New tab">
          <au-breadcrumb-item href="https://example.com" target="_blank"
            >Example site</au-breadcrumb-item
          >
          <au-breadcrumb-item href="#variant-new-tab-docs">Docs</au-breadcrumb-item>
          <au-breadcrumb-item href="#variant-new-tab-intro">Introduction</au-breadcrumb-item>
        </au-breadcrumb>
        <code>target="_blank"</code>
      </article>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="breadcrumb-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="breadcrumb-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

/** The trail of most sections: a link, a text crumb and the current link. Ids carry the section. */
const trail = (section: string, label: string, attributes = '') => html`
  <au-breadcrumb id=${`${section}-breadcrumb`} label=${label} style=${attributes}>
    <au-breadcrumb-item id=${`${section}-docs`} href=${`#${section}-docs-target`}
      >Docs</au-breadcrumb-item
    >
    <au-breadcrumb-item id=${`${section}-core`}>Core architecture</au-breadcrumb-item>
    <au-breadcrumb-item id=${`${section}-intro`} href=${`#${section}-intro-target`}
      >Introduction</au-breadcrumb-item
    >
  </au-breadcrumb>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="breadcrumb-usage">
      <header class="breadcrumb-usage__intro">
        <p class="breadcrumb-usage__eyebrow">NAVIGATION / BREADCRUMB</p>
        <h1>Using breadcrumbs</h1>
        <p>
          <code>au-breadcrumb</code> is a trail of <code>au-breadcrumb-item</code> crumbs inside one
          <code>nav</code> landmark named by <code>label</code>. The last crumb is the current page,
          and the component marks it. A crumb without <code>href</code> is plain text. The separator
          is drawn by CSS and hidden from assistive technology.
        </p>
      </header>

      <section class="breadcrumb-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'A link, a text crumb and the current page',
          html`Each <code>au-breadcrumb-item</code> with an <code>href</code> is a link; one without
            is a text crumb that is skipped by Tab. Name the landmark with
            <code>label</code> (default <code>Breadcrumb</code>).`,
        )}
        <div class="breadcrumb-usage__grid">
          ${sample('label="Breadcrumb"', trail('basic', 'Basic trail'))}
        </div>
      </section>

      <section class="breadcrumb-usage__section" data-section="custom-separator">
        ${usageHeading(
          '02 / CUSTOM SEPARATOR',
          'Change the separator',
          html`Set <code>--aurora-breadcrumb-separator</code> on the breadcrumb to draw another
            character.`,
        )}
        <div class="breadcrumb-usage__grid">
          ${sample(
            `--aurora-breadcrumb-separator: '›'`,
            trail(
              'custom-separator',
              'Custom separator trail',
              `--aurora-breadcrumb-separator: '›';`,
            ),
          )}
        </div>
      </section>

      <section class="breadcrumb-usage__section" data-section="long-trail">
        ${usageHeading(
          '03 / LONG TRAIL',
          'A long trail wraps',
          html`Six levels in a narrow container: the list wraps onto more lines and never scrolls
          sideways.`,
        )}
        <div class="breadcrumb-usage__grid">
          ${sample(
            'wraps at 320px',
            html`
              <div id="long-trail-wrapper" style="inline-size: 320px; max-inline-size: 100%;">
                <au-breadcrumb id="long-trail-breadcrumb" label="Long trail">
                  <au-breadcrumb-item id="long-trail-first" href="#long-trail-docs"
                    >Docs</au-breadcrumb-item
                  >
                  <au-breadcrumb-item href="#long-trail-core">Core architecture</au-breadcrumb-item>
                  <au-breadcrumb-item href="#long-trail-scheduler">Scheduler</au-breadcrumb-item>
                  <au-breadcrumb-item href="#long-trail-frames"
                    >Frames and timelines</au-breadcrumb-item
                  >
                  <au-breadcrumb-item href="#long-trail-internals">Internals</au-breadcrumb-item>
                  <au-breadcrumb-item id="long-trail-last" href="#long-trail-profiling"
                    >Profiling</au-breadcrumb-item
                  >
                </au-breadcrumb>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="breadcrumb-usage__section" data-section="truncated">
        ${usageHeading(
          '04 / TRUNCATED',
          'Cut long labels',
          html`Set <code>--aurora-breadcrumb-item-max-inline-size</code> to cut a long label with an
            ellipsis. The accessible name stays complete.`,
        )}
        <div class="breadcrumb-usage__grid">
          ${sample(
            '--aurora-breadcrumb-item-max-inline-size: 8rem',
            html`
              <au-breadcrumb
                id="truncated-breadcrumb"
                label="Truncated"
                style="--aurora-breadcrumb-item-max-inline-size: 8rem;"
              >
                <au-breadcrumb-item id="truncated-docs" href="#truncated-docs-target"
                  >Docs</au-breadcrumb-item
                >
                <au-breadcrumb-item id="truncated-long" href="#truncated-long-target"
                  >A very long section title that cannot fit</au-breadcrumb-item
                >
                <au-breadcrumb-item id="truncated-intro" href="#truncated-intro-target"
                  >Introduction</au-breadcrumb-item
                >
              </au-breadcrumb>
            `,
          )}
        </div>
      </section>

      <section class="breadcrumb-usage__section" data-section="new-tab">
        ${usageHeading(
          '05 / NEW TAB',
          'A crumb that opens a new tab',
          html`<code>target="_blank"</code> adds <code>noopener noreferrer</code>, the new-tab
            indicator and a hidden announcement. Localize that text with
            <code>new-tab-label</code>.`,
        )}
        <div class="breadcrumb-usage__grid">
          ${sample(
            'target="_blank"',
            html`
              <au-breadcrumb id="new-tab-breadcrumb" label="New tab trail">
                <au-breadcrumb-item id="new-tab-external" href="https://example.com" target="_blank"
                  >Example site</au-breadcrumb-item
                >
                <au-breadcrumb-item id="new-tab-docs" href="#new-tab-docs-target"
                  >Docs</au-breadcrumb-item
                >
                <au-breadcrumb-item id="new-tab-intro" href="#new-tab-intro-target"
                  >Introduction</au-breadcrumb-item
                >
              </au-breadcrumb>
            `,
          )}
        </div>
      </section>

      <section class="breadcrumb-usage__section" data-section="rtl">
        ${usageHeading(
          '06 / RIGHT TO LEFT',
          'Mirrored for right-to-left text',
          html`Set <code>dir="rtl"</code> on an ancestor. The first crumb is the rightmost and the
            separator is mirrored.`,
        )}
        <div class="breadcrumb-usage__grid">
          ${sample(
            'dir="rtl"',
            html`
              <div dir="rtl">
                <au-breadcrumb id="rtl-breadcrumb" label="مسار التنقل">
                  <au-breadcrumb-item id="rtl-docs" href="#rtl-docs-target"
                    >التوثيق</au-breadcrumb-item
                  >
                  <au-breadcrumb-item id="rtl-core">البنية الأساسية</au-breadcrumb-item>
                  <au-breadcrumb-item id="rtl-intro" href="#rtl-intro-target"
                    >مقدمة</au-breadcrumb-item
                  >
                </au-breadcrumb>
              </div>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
