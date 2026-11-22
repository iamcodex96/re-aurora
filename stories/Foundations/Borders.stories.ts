import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import {
  BORDER_STYLES,
  BORDER_WIDTHS,
  RADII,
} from '../../src/foundations/tokens/tokens.generated.mjs';
import { COLORS } from '../../src/foundations/constants/constants.generated.mjs';
import './Borders.scss';

const widths = Object.entries(BORDER_WIDTHS);
const styles = Object.entries(BORDER_STYLES);
const radii = Object.entries(RADII);
const colors = Object.keys(COLORS);

const meta = {
  title: 'Foundations/Borders',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Border widths, styles, semantic colors and radius utilities share the same token source and Bootstrap-compatible naming.',
      },
    },
  },
  render: () => html`
    <main class="border-foundation">
      <header class="border-foundation__intro">
        <p class="border-foundation__eyebrow">FOUNDATIONS / BORDERS</p>
        <h1>Boundaries, shape and depth</h1>
        <p>
          Use a consistent border vocabulary across components and layouts. Values come from the
          canonical token maps; utilities use familiar Bootstrap-style classes.
        </p>
      </header>

      <section class="border-foundation__section" aria-labelledby="border-widths-title">
        <header class="border-foundation__heading">
          <span>01 / WIDTH</span>
          <h2 id="border-widths-title">Border width scale</h2>
          <p>
            Apply <code>border</code> first, then use <code>border-1</code> through
            <code>border-5</code> to change its width. <code>border-0</code> removes it.
          </p>
        </header>
        <div class="border-foundation__grid">
          ${widths.map(
            ([step, value]) => html`
              <article class="border-foundation__sample">
                <div class=${`border-foundation__preview border border-${step}`}>
                  <span>Content</span>
                </div>
                <code>${`border-${step}`}</code>
                <small>${value}</small>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="border-foundation__section" aria-labelledby="border-styles-title">
        <header class="border-foundation__heading">
          <span>02 / STYLE</span>
          <h2 id="border-styles-title">Border styles</h2>
          <p>Set the line treatment independently from width and color.</p>
        </header>
        <div class="border-foundation__grid">
          ${styles.map(
            ([name, value]) => html`
              <article class="border-foundation__sample">
                <div class=${`border-foundation__preview border border-2 border-${name}`}>
                  <span>Content</span>
                </div>
                <code>${`border-${name}`}</code>
                <small>${value}</small>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="border-foundation__section" aria-labelledby="border-colors-title">
        <header class="border-foundation__heading">
          <span>03 / COLOR</span>
          <h2 id="border-colors-title">Semantic border colors</h2>
          <p>
            Border color utilities reuse <code>COLORS</code>; they do not introduce a separate
            palette.
          </p>
        </header>
        <div class="border-foundation__grid">
          ${colors.map(
            (name) => html`
              <article class="border-foundation__sample">
                <div class=${`border-foundation__preview border border-2 ${`border-${name}`}`}>
                  <span>${name}</span>
                </div>
                <code>${`border-${name}`}</code>
                <small>${`COLORS.${name}`}</small>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="border-foundation__section" aria-labelledby="border-radius-title">
        <header class="border-foundation__heading">
          <span>04 / RADIUS</span>
          <h2 id="border-radius-title">Corner radius</h2>
          <p>
            Rounded utilities use the existing radius tokens, with Bootstrap-compatible numeric
            aliases.
          </p>
        </header>
        <div class="border-foundation__grid">
          ${radii.map(
            ([name, value]) => html`
              <article class="border-foundation__sample">
                <div class=${`border-foundation__radius-preview border border-1 rounded-${name}`}>
                  <span>Content</span>
                </div>
                <code>${`rounded-${name}`}</code>
                <small>${value}</small>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="border-foundation__section" aria-labelledby="border-responsive-title">
        <header class="border-foundation__heading">
          <span>05 / RESPONSIVE</span>
          <h2 id="border-responsive-title">Responsive border utilities</h2>
          <p>
            Breakpoint infixes follow the same mobile-first convention as spacing and layout
            utilities.
          </p>
        </header>
        <div class="border-foundation__responsive-example">
          <div
            class="border border-2 border-primary border-md-3 border-md-dashed rounded-2 rounded-lg"
          >
            <strong>Resize this viewport</strong>
            <code>border-2 border-md-3 border-md-dashed rounded-2 rounded-lg</code>
            <small>Dashed, thicker border and larger corners from the md breakpoint.</small>
          </div>
        </div>
      </section>
    </main>
  `,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;
export const BorderScale: Story = {};
