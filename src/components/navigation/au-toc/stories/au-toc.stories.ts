import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TOC_DEFAULT_ROOT_MARGIN, TOC_DEFAULT_SELECTOR } from '../au-toc.constants';
import './au-toc.stories.scss';

interface TocStoryArgs {
  selector: string;
  rootMargin: string;
  label: string;
}

// The TOC has no surface of its own, so the stories paint the themed canvas that a docs page
// would, and contrast is measured against it.
const CANVAS = 'background: var(--aurora-color-canvas); color: var(--aurora-color-text);';

// The recipe of the README: smooth scrolling is the page's CSS, and only without a reduced-motion
// preference. Aurora's global stylesheet forces `scroll-behavior: auto` under `reduce`.
const SMOOTH_SCROLL = html`<style>
  @media (prefers-reduced-motion: no-preference) {
    html {
      scroll-behavior: smooth;
    }
  }
</style>`;

/**
 * `prefix` keeps ids unique on the Usage page, where every section shares one document. The
 * Playground passes no prefix, so its ids stay `#toc`, `#article`, `#a`...
 */
const idOf = (prefix: string, name: string): string => (prefix ? `${prefix}-${name}` : name);

interface ArticleOptions {
  prefix?: string;
  rootMargin?: string;
  selector?: string;
  label?: string;
  /** Shorter sections, for the Usage page, which holds several articles. */
  compact?: boolean;
}

/**
 * An article with a TOC beside it: sections `a` to `e`, `a` with a subsection. In the full version
 * the intro is taller than the viewport, the last section is short, and section `d` is tall and
 * holds a focusable link, so a click on `#d` can bring it to the top of the viewport.
 */
const articlePage = ({
  prefix = '',
  rootMargin = TOC_DEFAULT_ROOT_MARGIN,
  selector = TOC_DEFAULT_SELECTOR,
  label = 'On this page',
  compact = false,
}: ArticleOptions = {}): TemplateResult => {
  const id = (name: string): string => idOf(prefix, name);
  const tall = compact ? '70vh' : '80vh';
  return html`
    <div id=${id('stage')} style=${`padding: 1rem; ${CANVAS}`}>
      ${compact ? '' : html`<button id="before" type="button">Before</button>`}
      <div style="display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: 2rem;">
        <aside style="align-self: start; position: sticky; inset-block-start: 1rem;">
          <au-toc
            id=${id('toc')}
            for=${id('article')}
            selector=${selector}
            root-margin=${rootMargin}
            label=${label}
          >
            <h2 slot="heading">On this page</h2>
          </au-toc>
        </aside>
        <main>
          <article id=${id('article')}>
            ${
              compact
                ? ''
                : html`<div style="min-block-size: 120vh;">
                    <h1>Core architecture</h1>
                    <p>An introduction that is taller than the viewport.</p>
                  </div>`
            }
            <section style=${`min-block-size: ${tall};`}>
              <h2 id=${id('a')}>Alpha</h2>
              <p>The first section.</p>
              <h3 id=${id('a1')}>Alpha one</h3>
              <p>A subsection.</p>
            </section>
            <section style=${`min-block-size: ${tall};`}>
              <h2 id=${id('b')}>Beta</h2>
              <p>The second section.</p>
            </section>
            <section style=${`min-block-size: ${tall};`}>
              <h2 id=${id('c')}>Gamma</h2>
              <p>The third section.</p>
            </section>
            <section style=${`min-block-size: ${compact ? tall : '130vh'};`}>
              <h2 id=${id('d')}>Delta</h2>
              <p>
                <a id=${id('d-link')} href=${`#${id('d-link')}`}>A focusable link in section d</a>
              </p>
            </section>
            <section>
              <h2 id=${id('e')}>Epsilon</h2>
              <p>A short last section.</p>
            </section>
          </article>
        </main>
      </div>
    </div>
  `;
};

const meta = {
  title: 'Navigation/TOC',
  args: {
    selector: TOC_DEFAULT_SELECTOR,
    rootMargin: TOC_DEFAULT_ROOT_MARGIN,
    label: 'On this page',
  },
  argTypes: {
    selector: { control: 'text' },
    rootMargin: { control: 'text' },
    label: { control: 'text' },
  },
  render: (args: TocStoryArgs) =>
    html`${SMOOTH_SCROLL}${articlePage({
      selector: args.selector,
      rootMargin: args.rootMargin,
      label: args.label,
    })}`,
  parameters: {
    docs: {
      description: {
        component:
          'An in-page "On this page" list. It discovers the headings of a container (ids are never generated), lists them as native fragment links, and marks the heading being read with aria-current="location". It never scrolls the page itself.',
      },
    },
  },
} satisfies Meta<TocStoryArgs>;

export default meta;
type Story = StoryObj<TocStoryArgs>;

export const Playground: Story = {};

/** A short article per variant, so the first heading is being read and shows as current. */
const shortArticle = (prefix: string, selector = TOC_DEFAULT_SELECTOR) => html`
  <div class="toc-variants__page">
    <au-toc id=${`${prefix}-toc`} for=${`${prefix}-article`} selector=${selector}>
      <h2 slot="heading">On this page</h2>
    </au-toc>
    <article id=${`${prefix}-article`}>
      <h2 id=${`${prefix}-a`}>Alpha</h2>
      <h3 id=${`${prefix}-a1`}>Alpha one</h3>
      <h2 id=${`${prefix}-b`}>Beta</h2>
    </article>
  </div>
`;

/** The default list with a nested subsection, an h2-only list and an empty list. */
export const Variants: Story = {
  render: () => html`
    <div class="toc-variants">
      <article class="toc-variants__item" data-variant="default">
        ${shortArticle('variant-default')}
        <code>selector="h2, h3"</code>
      </article>
      <article class="toc-variants__item" data-variant="h2-only">
        ${shortArticle('variant-h2-only', 'h2')}
        <code>selector="h2"</code>
      </article>
      <article class="toc-variants__item" data-variant="empty">
        <au-toc id="variant-empty-toc" for="variant-empty-article"></au-toc>
        <div id="variant-empty-article"><p>No heading, so the list renders nothing.</p></div>
        <code>no matching heading</code>
      </article>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="toc-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="toc-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    ${SMOOTH_SCROLL}
    <main class="toc-usage">
      <header class="toc-usage__intro">
        <p class="toc-usage__eyebrow">NAVIGATION / TOC</p>
        <h1>Using a table of contents</h1>
        <p>
          <code>au-toc</code> lists the headings of the container named by <code>for</code> as
          native fragment links and marks the heading being read with
          <code>aria-current="location"</code>. Ids are never generated: write them on your
          headings. The component never scrolls the page itself. Scroll this page to see each list
          follow its article.
        </p>
      </header>

      <section class="toc-usage__section" data-section="article">
        ${usageHeading(
          '01 / ARTICLE',
          'Follow an article',
          html`Point <code>for</code> at the article's id. By default the list holds the
            <code>h2</code> and <code>h3</code> headings, nested by level, and the link of the
            heading at or above the middle of the viewport is current.`,
        )}
        <div class="toc-usage__grid">
          ${sample('for="article-article"', articlePage({ prefix: 'article', compact: true }))}
        </div>
      </section>

      <section class="toc-usage__section" data-section="sticky-sidebar">
        ${usageHeading(
          '02 / STICKY SIDEBAR',
          'A list taller than its sticky box',
          html`In a sticky <code>aside</code> with a maximum height, a long list scrolls inside the
            box: the current link is revealed there and the page is never scrolled by the component.
            <code>selector="h2"</code> lists only the second-level headings.`,
        )}
        <div class="toc-usage__grid">
          ${sample(
            'selector="h2"',
            html`
              <div id="sticky-sidebar-stage" style=${`padding: 1rem; ${CANVAS}`}>
                <div style="display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: 2rem;">
                  <aside
                    id="sticky-sidebar-aside"
                    style="align-self: start; inset-block-start: 1rem; max-block-size: 200px; overflow: auto; position: sticky;"
                  >
                    <au-toc id="sticky-sidebar-toc" for="sticky-sidebar-article" selector="h2">
                      <h2 slot="heading">On this page</h2>
                    </au-toc>
                  </aside>
                  <main>
                    <article id="sticky-sidebar-article">
                      ${Array.from(
                        { length: 12 },
                        (_, index) => html`
                          <section style="min-block-size: 40vh;">
                            <h2 id=${`sticky-sidebar-s${index + 1}`}>Heading ${index + 1}</h2>
                            <p>Section ${index + 1}.</p>
                          </section>
                        `,
                      )}
                    </article>
                  </main>
                </div>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="toc-usage__section" data-section="empty">
        ${usageHeading(
          '03 / EMPTY',
          'No heading matches',
          html`When no heading matches, the host is empty, is not displayed and renders no landmark.`,
        )}
        <div class="toc-usage__grid">
          ${sample(
            'for="empty-article"',
            html`
              <div id="empty-stage" style=${`padding: 1rem; ${CANVAS}`}>
                <au-toc id="empty-toc" for="empty-article"></au-toc>
                <article id="empty-article">
                  <p>This article has no h2 or h3 heading, so there is nothing to list.</p>
                </article>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="toc-usage__section" data-section="custom-root-margin">
        ${usageHeading(
          '04 / CUSTOM ROOT MARGIN',
          'Move the activation line',
          html`<code>root-margin</code> is the margin of the observer, and its bottom value places
            the activation line. <code>-64px 0px -80% 0px</code> puts the line at 20% of the
            viewport and ignores the top 64px, for a sticky navbar.`,
        )}
        <div class="toc-usage__grid">
          ${sample(
            'root-margin="-64px 0px -80% 0px"',
            articlePage({
              prefix: 'custom-root-margin',
              compact: true,
              rootMargin: '-64px 0px -80% 0px',
            }),
          )}
        </div>
      </section>

      <section class="toc-usage__section" data-section="rtl">
        ${usageHeading(
          '05 / RIGHT TO LEFT',
          'Mirrored for right-to-left text',
          html`Set <code>dir="rtl"</code> on an ancestor. The current indicator moves to the right
            edge of the link.`,
        )}
        <div class="toc-usage__grid">
          ${sample(
            'dir="rtl"',
            html`<div dir="rtl">${articlePage({ prefix: 'rtl', compact: true })}</div>`,
          )}
        </div>
      </section>
    </main>
  `,
};
