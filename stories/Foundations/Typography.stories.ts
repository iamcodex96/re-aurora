import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import {
  FONT_FAMILIES,
  FONT_SIZES,
  FONT_WEIGHTS,
  LETTER_SPACINGS,
  LINE_HEIGHTS,
} from '../../src/foundations/tokens';

const fontSizeRows = Object.entries(FONT_SIZES);
const fontFamilyRows = Object.entries(FONT_FAMILIES);
const fontWeightRows = Object.entries(FONT_WEIGHTS);
const lineHeightRows = Object.entries(LINE_HEIGHTS);
const letterSpacingRows = Object.entries(LETTER_SPACINGS);

const meta = {
  title: 'Foundations/Typography',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'The canonical typography system. Every sample is rendered with Aurora typography utilities backed by the same generated design tokens used by components.',
      },
    },
  },
  render: () => html`
    <main class="storybook-typography">
      <header class="storybook-typography__intro">
        <h1>Typography</h1>
        <p>
          A shared typographic scale for component defaults and application layouts. Values originate
          from <code>tokens.json</code> and are available as Sass maps, CSS custom properties and TypeScript constants.
        </p>
      </header>

      <section class="storybook-typography__section" aria-labelledby="typography-font-sizes">
        <h2 id="typography-font-sizes">Font sizes</h2>
        <div class="storybook-typography__samples">
          ${fontSizeRows.map(
            ([name, value]) => html`
              <article class="storybook-typography__sample">
                <code>text-${name}<br />${value}</code>
                <p class=${`text-${name}`}>The quick brown fox jumps over the lazy dog.</p>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="storybook-typography__section" aria-labelledby="typography-font-families">
        <h2 id="typography-font-families">Font families</h2>
        <div class="storybook-typography__samples">
          ${fontFamilyRows.map(
            ([name, value]) => html`
              <article class="storybook-typography__sample">
                <code>font-${name}<br />${value}</code>
                <p class=${`font-${name}`}>Aurora keeps typography consistent across components and applications.</p>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="storybook-typography__section" aria-labelledby="typography-font-weights">
        <h2 id="typography-font-weights">Font weights</h2>
        <div class="storybook-typography__samples">
          ${fontWeightRows.map(
            ([name, value]) => html`
              <article class="storybook-typography__sample">
                <code>font-${name}<br />${value}</code>
                <p class=${`font-${name}`}>Consistent weight creates a clear visual hierarchy.</p>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="storybook-typography__section" aria-labelledby="typography-line-heights">
        <h2 id="typography-line-heights">Line heights</h2>
        <div class="storybook-typography__samples">
          ${lineHeightRows.map(
            ([name, value]) => html`
              <article class="storybook-typography__sample">
                <code>leading-${name}<br />${value}</code>
                <p class=${`leading-${name}`}>
                  Typography needs enough vertical space to remain readable across different sizes and content lengths.
                  This sample makes the line-height difference visible.
                </p>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="storybook-typography__section" aria-labelledby="typography-letter-spacing">
        <h2 id="typography-letter-spacing">Letter spacing</h2>
        <div class="storybook-typography__samples">
          ${letterSpacingRows.map(
            ([name, value]) => html`
              <article class="storybook-typography__sample">
                <code>tracking-${name}<br />${value}</code>
                <p class=${`tracking-${name}`}>DESIGN SYSTEM TYPOGRAPHY</p>
              </article>
            `,
          )}
        </div>
      </section>
    </main>
  `,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TypographyScale: Story = {};
