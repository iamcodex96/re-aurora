import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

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

const meta = {
  title: 'Navigation/TOC',
  parameters: {
    docs: {
      description: {
        component:
          'An in-page "On this page" list. It discovers the headings of a container (ids are never generated), lists them as native fragment links, and marks the heading being read with aria-current="location". It never scrolls the page itself.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/**
 * The `Article` content: an intro taller than the viewport, then sections `a` to `e`. The last
 * section is short, and section `d` is tall and holds a focusable link, so a click on `#d` can
 * bring it to the top of the viewport.
 */
const article = (rootMargin?: string): TemplateResult => html`
  <div id="stage" style=${`padding: 1rem; ${CANVAS}`}>
    <button id="before" type="button">Before</button>
    <div style="display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: 2rem;">
      <aside style="align-self: start; position: sticky; inset-block-start: 1rem;">
        <au-toc id="toc" for="article" root-margin=${rootMargin ?? '0px 0px -50% 0px'}>
          <h2 slot="heading">On this page</h2>
        </au-toc>
      </aside>
      <main>
        <article id="article">
          <div style="min-block-size: 120vh;">
            <h1>Core architecture</h1>
            <p>An introduction that is taller than the viewport.</p>
          </div>
          <section style="min-block-size: 80vh;">
            <h2 id="a">Alpha</h2>
            <p>The first section.</p>
            <h3 id="a1">Alpha one</h3>
            <p>A subsection.</p>
          </section>
          <section style="min-block-size: 80vh;">
            <h2 id="b">Beta</h2>
            <p>The second section.</p>
          </section>
          <section style="min-block-size: 80vh;">
            <h2 id="c">Gamma</h2>
            <p>The third section.</p>
          </section>
          <section style="min-block-size: 130vh;">
            <h2 id="d">Delta</h2>
            <p><a id="d-link" href="#d-link">A focusable link in section d</a></p>
          </section>
          <section>
            <h2 id="e">Epsilon</h2>
            <p>A short last section.</p>
          </section>
        </article>
      </main>
    </div>
  </div>
`;

export const Article: Story = {
  render: () => html`${SMOOTH_SCROLL}${article()}`,
};

/** Thirty headings: the TOC is taller than its sticky `aside`, which scrolls on its own. */
export const StickySidebar: Story = {
  name: 'Sticky Sidebar',
  render: () => html`
    ${SMOOTH_SCROLL}
    <div id="stage" style=${`padding: 1rem; ${CANVAS}`}>
      <div style="display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: 2rem;">
        <aside
          id="aside"
          style="align-self: start; inset-block-start: 1rem; max-block-size: 200px; overflow: auto; position: sticky;"
        >
          <au-toc id="toc" for="long-article" selector="h2">
            <h2 slot="heading">On this page</h2>
          </au-toc>
        </aside>
        <main>
          <article id="long-article">
            ${Array.from(
              { length: 30 },
              (_, index) => html`
                <section style="min-block-size: 60vh;">
                  <h2 id=${`s${index + 1}`}>Heading ${index + 1}</h2>
                  <p>Section ${index + 1}.</p>
                </section>
              `,
            )}
          </article>
        </main>
      </div>
    </div>
  `,
};

/** No heading matches: the host is empty and renders no landmark. */
export const Empty: Story = {
  render: () => html`
    <div id="stage" style=${`padding: 1rem; ${CANVAS}`}>
      <au-toc id="toc" for="plain"></au-toc>
      <main>
        <article id="plain">
          <h1>No sections</h1>
          <p>This article has no h2 or h3 heading, so there is nothing to list.</p>
        </article>
      </main>
    </div>
  `,
};

/** The activation line is at 20% of the viewport, and the top 64px are ignored (a sticky navbar). */
export const CustomRootMargin: Story = {
  name: 'Custom Root Margin',
  render: () => html`${SMOOTH_SCROLL}${article('-64px 0px -80% 0px')}`,
};

export const RTL: Story = {
  name: 'RTL',
  render: () => html`<div dir="rtl">${SMOOTH_SCROLL}${article()}</div>`,
};
