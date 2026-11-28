import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { announce } from '../../../../shared/live-announcer';
import {
  SKELETON_ANIMATION,
  SKELETON_MAX_LINES,
  SKELETON_SHAPE,
  type SkeletonAnimation,
  type SkeletonShape,
} from '../au-skeleton.constants';
import './au-skeleton.stories.scss';

interface SkeletonStoryArgs {
  shape: SkeletonShape;
  lines: number;
  animation: SkeletonAnimation;
  width: string;
  height: string;
  size: string;
}

/** The size controls are layout, so they become custom properties, never props (SK-D8). */
const sizeStyle = (args: SkeletonStoryArgs): string =>
  [
    args.width ? `--aurora-skeleton-inline-size: ${args.width}` : '',
    args.height ? `--aurora-skeleton-block-size: ${args.height}` : '',
    args.size ? `--aurora-skeleton-size: ${args.size}` : '',
  ]
    .filter(Boolean)
    .join('; ');

const meta = {
  title: 'Feedback/Skeleton',
  argTypes: {
    shape: { control: 'inline-radio', options: Object.values(SKELETON_SHAPE) },
    lines: { control: { type: 'number', min: 1, max: SKELETON_MAX_LINES, step: 1 } },
    animation: { control: 'inline-radio', options: Object.values(SKELETON_ANIMATION) },
    width: { control: 'text', description: '`--aurora-skeleton-inline-size` (text and rect)' },
    height: { control: 'text', description: '`--aurora-skeleton-block-size` (rect)' },
    size: { control: 'text', description: '`--aurora-skeleton-size` (circle)' },
  },
  args: {
    shape: SKELETON_SHAPE.text,
    lines: 3,
    animation: SKELETON_ANIMATION.shimmer,
    width: '20rem',
    height: '',
    size: '',
  },
  render: (args: SkeletonStoryArgs) => html`
    <div class="skeleton-story-stage">
      <au-skeleton
        .shape=${args.shape}
        .lines=${args.lines}
        .animation=${args.animation}
        style=${sizeStyle(args)}
      ></au-skeleton>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A decorative placeholder for content that is loading: text lines, a circle or a rectangle, with a shimmer that is static under reduced motion. It is hidden from assistive technology; put aria-busy on the region being replaced and announce loading once through announce().',
      },
    },
  },
} satisfies Meta<SkeletonStoryArgs>;

export default meta;
type Story = StoryObj<SkeletonStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="skeleton-story-grid">
      ${[SKELETON_ANIMATION.shimmer, SKELETON_ANIMATION.none].map(
        (animation) => html`
          <section class="skeleton-story-cell" data-variant="text-1-${animation}">
            <p class="skeleton-story__caption">Text, 1 line, ${animation}</p>
            <au-skeleton shape="text" animation=${animation}></au-skeleton>
          </section>
          <section class="skeleton-story-cell" data-variant="text-3-${animation}">
            <p class="skeleton-story__caption">Text, 3 lines, ${animation}</p>
            <au-skeleton shape="text" lines="3" animation=${animation}></au-skeleton>
          </section>
          <section class="skeleton-story-cell" data-variant="circle-${animation}">
            <p class="skeleton-story__caption">Circle, ${animation}</p>
            <au-skeleton shape="circle" animation=${animation}></au-skeleton>
          </section>
          <section class="skeleton-story-cell" data-variant="rect-${animation}">
            <p class="skeleton-story__caption">Rect, ${animation}</p>
            <au-skeleton shape="rect" animation=${animation}></au-skeleton>
          </section>
        `,
      )}
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="skeleton-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const LOADED_RUNS = ['Run 4812, passed', 'Run 4811, passed', 'Run 4810, failed'];

/** The "Load" button of the `loading-region` section: swap the skeletons, clear aria-busy, announce once. */
function loadRegion(event: Event): void {
  const section = (event.currentTarget as HTMLElement).closest<HTMLElement>(
    '[data-section="loading-region"]',
  );
  const region = section?.querySelector<HTMLElement>('[data-region]');
  const status = section?.querySelector<HTMLElement>('[data-status]');
  if (!region || !status) return;
  region.querySelectorAll('au-skeleton').forEach((skeleton) => skeleton.remove());
  const list = document.createElement('ul');
  for (const text of LOADED_RUNS) {
    const item = document.createElement('li');
    item.textContent = text;
    list.append(item);
  }
  region.append(list);
  region.setAttribute('aria-busy', 'false');
  status.textContent = 'Latest runs loaded';
  announce('Latest runs loaded', { key: 'skeleton-usage' });
}

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="skeleton-usage">
      <header class="skeleton-usage__intro">
        <p class="skeleton-usage__eyebrow">FEEDBACK / SKELETON</p>
        <h1>Using skeletons</h1>
        <p>
          <code>au-skeleton</code> is a decorative placeholder. It is hidden from assistive
          technology on purpose: you own the loading semantics, with <code>aria-busy</code> on the
          region being replaced and one message through <code>announce()</code>. Import it in the
          app shell, so it exists before the lazy chunk it stands in for.
        </p>
      </header>

      <section class="skeleton-usage__section" data-section="shapes">
        ${usageHeading(
          '01 / SHAPES',
          'Text, circle and rect',
          html`<code>shape</code> is <code>text</code> (default), <code>circle</code> (an avatar) or
            <code>rect</code> (media or a card block).`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample">
            <au-skeleton shape="text"></au-skeleton>
            <code>shape="text"</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton shape="circle"></au-skeleton>
            <code>shape="circle"</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton shape="rect"></au-skeleton>
            <code>shape="rect"</code>
          </div>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="lines">
        ${usageHeading(
          '02 / LINES',
          'A paragraph of bars',
          html`<code>lines</code> (1 to 20) draws a text block. The last of several lines is shorter
            (<code>--aurora-skeleton-last-line-inline-size</code>, 60%). It is ignored for
            <code>circle</code> and <code>rect</code>.`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample">
            <au-skeleton lines="1"></au-skeleton>
            <code>lines="1"</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton lines="3"></au-skeleton>
            <code>lines="3"</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton lines="5"></au-skeleton>
            <code>lines="5"</code>
          </div>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="animation">
        ${usageHeading(
          '03 / ANIMATION',
          'Shimmer or static',
          html`<code>animation</code> is <code>shimmer</code> (default) or <code>none</code>.
            Reduced motion is always static, whatever the value.`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample">
            <au-skeleton lines="2" animation="shimmer"></au-skeleton>
            <code>animation="shimmer"</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton lines="2" animation="none"></au-skeleton>
            <code>animation="none"</code>
          </div>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="sizing">
        ${usageHeading(
          '04 / SIZING',
          'Custom properties, not props',
          html`Sizes are layout, so they are custom properties:
            <code>--aurora-skeleton-inline-size</code>,
            <code>--aurora-skeleton-block-size</code> (rect),
            <code>--aurora-skeleton-size</code> (circle),
            <code>--aurora-skeleton-line-block-size</code> and
            <code>--aurora-skeleton-line-gap</code>.`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample">
            <au-skeleton shape="circle" style="--aurora-skeleton-size: 4rem"></au-skeleton>
            <code>--aurora-skeleton-size: 4rem</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton
              shape="rect"
              style="--aurora-skeleton-block-size: 3rem; --aurora-skeleton-inline-size: 50%"
            ></au-skeleton>
            <code>block 3rem, inline 50%</code>
          </div>
          <div class="skeleton-usage__sample">
            <au-skeleton
              lines="3"
              style="--aurora-skeleton-line-block-size: 1.25em; --aurora-skeleton-line-gap: 0.75em; --aurora-skeleton-last-line-inline-size: 30%"
            ></au-skeleton>
            <code>taller lines, short last line</code>
          </div>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="card-placeholder">
        ${usageHeading(
          '05 / CARD PLACEHOLDER',
          'In an au-card',
          html`A composition, not a feature: an <code>au-card</code> with a circle, two lines of
            text and a rect. The card is imported by the story, not by the skeleton.`,
        )}
        <div class="skeleton-usage__sample skeleton-usage__sample--wide">
          <au-card variant="outlined">
            <div class="skeleton-usage__card-body">
              <au-skeleton shape="circle"></au-skeleton>
              <div class="skeleton-usage__card-text">
                <au-skeleton lines="2"></au-skeleton>
                <au-skeleton shape="rect"></au-skeleton>
              </div>
            </div>
          </au-card>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="loading-region">
        ${usageHeading(
          '06 / LOADING REGION',
          'aria-busy and one message',
          html`Put <code>aria-busy="true"</code> on the region being replaced and announce loading
            once through <code>announce()</code>. The skeletons add nothing to the accessibility
            tree. Keep the visible status text and the button outside the busy region. The "Load"
            button swaps the content in, clears <code>aria-busy</code> and announces once.`,
        )}
        <div class="skeleton-usage__sample skeleton-usage__sample--wide">
          <button type="button" class="skeleton-usage__button" data-focus="before">
            Before the region
          </button>
          <section
            class="skeleton-usage__region"
            data-region
            aria-busy="true"
            aria-labelledby="skeleton-runs-title"
          >
            <h3 id="skeleton-runs-title">Latest runs</h3>
            <au-skeleton shape="text" lines="3"></au-skeleton>
          </section>
          <button type="button" class="skeleton-usage__button" data-focus="after">
            After the region
          </button>
          <p class="skeleton-usage__status" data-status>Loading latest runs…</p>
          <button type="button" class="skeleton-usage__button" data-load @click=${loadRegion}>
            Load
          </button>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="reduced-motion">
        ${usageHeading(
          '07 / REDUCED MOTION',
          'Always static',
          html`Under <code>prefers-reduced-motion: reduce</code> every bar is static, with no
            highlight. To preview it in Storybook, open the browser DevTools, then Rendering, then
            "Emulate CSS media feature prefers-reduced-motion", and choose "reduce". Under forced
            colors each bar becomes a <code>GrayText</code> outline.`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample">
            <au-skeleton lines="3"></au-skeleton>
            <code>static when the system asks for it</code>
          </div>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="rtl">
        ${usageHeading(
          '08 / RIGHT TO LEFT',
          'The short line follows the text direction',
          html`The last line is shortened at the inline end and the shimmer travels from inline
          start to inline end.`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample">
            <div dir="rtl"><au-skeleton lines="4"></au-skeleton></div>
            <code>dir="rtl"</code>
          </div>
        </div>
      </section>

      <section class="skeleton-usage__section" data-section="theming">
        ${usageHeading(
          '09 / THEMING',
          'Colors and timing',
          html`<code>--aurora-skeleton-background</code>, <code>--aurora-skeleton-highlight</code>,
            <code>--aurora-skeleton-animation-duration</code> and
            <code>--aurora-skeleton-radius</code> restyle every bar. The default colors are opaque
            in every theme.`,
        )}
        <div class="skeleton-usage__row">
          <div class="skeleton-usage__sample skeleton-usage__themed">
            <au-skeleton lines="3"></au-skeleton>
            <code>restyled with custom properties</code>
          </div>
        </div>
      </section>
    </main>
  `,
};
