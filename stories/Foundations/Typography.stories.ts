import { html } from 'lit';
import { CARD_VARIANT } from '../../src/components/data-display/au-card/au-card.constants';
import {
  BADGE_COLOR,
  BADGE_SIZE,
  BADGE_VARIANT,
} from '../../src/components/data-display/au-badge/au-badge.constants';
import { MARGIN, PADDING } from '../../src/foundations/tokens';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import {
  FONT_FAMILIES,
  FONT_SIZES,
  FONT_WEIGHTS,
  LETTER_SPACINGS,
  LINE_HEIGHTS,
} from '../../src/foundations/tokens';
import './Typography.scss';

const fontSizeRows = Object.entries(FONT_SIZES);
const fontWeightRows = Object.entries(FONT_WEIGHTS);
const lineHeightRows = Object.entries(LINE_HEIGHTS);
const letterSpacingRows = Object.entries(LETTER_SPACINGS);

const semanticFamilies = [
  {
    role: 'Titles & headings',
    token: 'font-heading',
    family: FONT_FAMILIES.heading.split(',')[0]?.trim() ?? 'Heading',
    sample: 'Ag',
    className: 'font-heading',
  },
  {
    role: 'Descriptions & body',
    token: 'font-description',
    family: FONT_FAMILIES.description.split(',')[0]?.trim() ?? 'Description',
    sample: 'Readable by design.',
    className: 'font-description',
  },
  {
    role: 'Labels & small text',
    token: 'font-small',
    family: FONT_FAMILIES.small.split(',')[0]?.trim() ?? 'Small text',
    sample: 'COMPACT INTERFACE COPY',
    className: 'font-small',
  },
  {
    role: 'Code & identifiers',
    token: 'font-mono',
    family: FONT_FAMILIES.mono.split(',')[0]?.trim() ?? 'Monospace',
    sample: 'const aurora = true;',
    className: 'font-mono',
  },
] as const;

const meta = {
  title: 'Foundations/Typography',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Aurora typography pairs Montserrat for titles with Lato for descriptions, labels and small text. Specimens use generated design tokens, public typography utilities and the production au-card component.',
      },
    },
  },
  render: () => html`
    <au-container
      class="storybook-typography"
      size="wide"
      gutter=${PADDING.large}
      margin=${MARGIN.large}
    >
      <main class="storybook-typography__content">
        <au-card class="type-hero" variant=${CARD_VARIANT.elevated} padding=${PADDING.large}>
          <div class="type-hero__layout">
            <div class="type-hero__copy">
              <au-badge
                variant=${BADGE_VARIANT.soft}
                color=${BADGE_COLOR.primary}
                size=${BADGE_SIZE.small}
              >
                FOUNDATIONS / TYPOGRAPHY
              </au-badge>
              <h1 class="font-heading">Typography that gives <span>every word a role.</span></h1>
              <p class="font-description">
                A considered typographic system for clear, consistent interfaces. Montserrat brings
                character to titles; Lato keeps descriptions and everyday UI copy approachable.
              </p>
              <div class="type-hero__tokens" aria-label="Typography roles">
                <au-card
                  class="type-hero__token"
                  variant=${CARD_VARIANT.surface}
                  padding=${PADDING.small}
                >
                  <div><strong>Montserrat</strong><small>Titles</small></div>
                </au-card>
                <au-card
                  class="type-hero__token"
                  variant=${CARD_VARIANT.surface}
                  padding=${PADDING.small}
                >
                  <div><strong>Lato</strong><small>Descriptions & small text</small></div>
                </au-card>
                <au-card
                  class="type-hero__token"
                  variant=${CARD_VARIANT.surface}
                  padding=${PADDING.small}
                >
                  <div><strong>Monospace</strong><small>Code</small></div>
                </au-card>
              </div>
            </div>
            <au-card
              class="type-hero__specimen"
              variant=${CARD_VARIANT.outlined}
              padding=${PADDING.medium}
            >
              <div class="type-hero__specimen-content">
                <div class="type-hero__specimen-top">
                  <span>FONT PAIRING</span><span>01 — 02</span>
                </div>
                <div class="type-hero__big-a font-heading">Aa</div>
                <div class="type-hero__specimen-rule" aria-hidden="true"></div>
                <div class="type-hero__specimen-bottom">
                  <span class="font-heading">Montserrat</span>
                  <span class="font-description">Lato for everything that supports it.</span>
                </div>
              </div>
            </au-card>
          </div>
        </au-card>

        <section class="type-section" aria-labelledby="typography-semantic-roles">
          <div class="type-section__heading">
            <div>
              <au-badge
                variant=${BADGE_VARIANT.outline}
                color=${BADGE_COLOR.neutral}
                size=${BADGE_SIZE.small}
                >01 / SEMANTIC ROLES</au-badge
              >
              <h2 id="typography-semantic-roles" class="font-heading">
                Two families. Four clear roles.
              </h2>
            </div>
            <p class="font-description">
              Choose typography by purpose, not by individual component. The role classes keep the
              system consistent.
            </p>
          </div>
          <div class="type-role-grid">
            ${semanticFamilies.map(
              (item, index) => html`
                <au-card
                  class="type-role-card"
                  variant=${CARD_VARIANT.outlined}
                  padding=${PADDING.medium}
                >
                  <div class="type-role-card__content">
                    <div class="type-role-card__top">
                      <au-badge
                        variant=${BADGE_VARIANT.soft}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        >0${index + 1}</au-badge
                      >
                      <au-badge
                        variant=${BADGE_VARIANT.outline}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        ><code>${item.token}</code></au-badge
                      >
                    </div>
                    <div class=${`type-role-card__sample ${item.className}`}>${item.sample}</div>
                    <div class="type-role-card__description">
                      <h3 class="font-heading">${item.role}</h3>
                      <p class="font-description">${item.family} · ${item.token}</p>
                    </div>
                  </div>
                </au-card>
              `,
            )}
          </div>
        </section>

        <section class="type-section" aria-labelledby="typography-font-sizes">
          <div class="type-section__heading">
            <div>
              <au-badge
                variant=${BADGE_VARIANT.outline}
                color=${BADGE_COLOR.neutral}
                size=${BADGE_SIZE.small}
                >02 / SCALE</au-badge
              >
              <h2 id="typography-font-sizes" class="font-heading">A scale with room to breathe.</h2>
            </div>
            <p class="font-description">
              Eight shared sizes, from compact metadata to display-level headings. Each sample uses
              its real utility class.
            </p>
          </div>
          <au-card class="type-size-list" variant=${CARD_VARIANT.surface} padding=${PADDING.none}>
            <div class="type-size-list__content">
              ${fontSizeRows.map(
                ([name, value], index) => html`
                  <div class="type-size-row">
                    <div class="type-size-row__meta">
                      <au-badge
                        variant=${BADGE_VARIANT.soft}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        >${String(index + 1).padStart(2, '0')}</au-badge
                      >
                      <au-badge
                        variant=${BADGE_VARIANT.outline}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        ><code>text-${name}</code></au-badge
                      >
                      <small>${value}</small>
                    </div>
                    <p class=${`type-size-row__sample font-description text-${name}`}>
                      Aa — The quick brown fox jumps over the lazy dog.
                    </p>
                  </div>
                `,
              )}
            </div>
          </au-card>
        </section>

        <section class="type-section" aria-labelledby="typography-font-weights">
          <div class="type-section__heading">
            <div>
              <au-badge
                variant=${BADGE_VARIANT.outline}
                color=${BADGE_COLOR.neutral}
                size=${BADGE_SIZE.small}
                >03 / EMPHASIS</au-badge
              >
              <h2 id="typography-font-weights" class="font-heading">Weight creates hierarchy.</h2>
            </div>
            <p class="font-description">
              Use the smallest weight change that communicates the right level of emphasis.
            </p>
          </div>
          <div class="type-compact-grid">
            ${fontWeightRows.map(
              ([name, value], index) => html`
                <au-card
                  class="type-property-card"
                  variant=${CARD_VARIANT.outlined}
                  padding=${PADDING.medium}
                >
                  <div class="type-property-card__content">
                    <div class="type-property-card__meta">
                      <au-badge
                        variant=${BADGE_VARIANT.outline}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        ><code>font-${name}</code></au-badge
                      ><small>${value}</small>
                    </div>
                    <p class=${`type-weight-sample font-heading font-${name}`}>
                      Design with clarity
                    </p>
                    <au-badge
                      variant=${BADGE_VARIANT.soft}
                      color=${BADGE_COLOR.neutral}
                      size=${BADGE_SIZE.small}
                      >WEIGHT 0${index + 1}</au-badge
                    >
                  </div>
                </au-card>
              `,
            )}
          </div>
        </section>

        <section class="type-section" aria-labelledby="typography-line-heights">
          <div class="type-section__heading">
            <div>
              <au-badge
                variant=${BADGE_VARIANT.outline}
                color=${BADGE_COLOR.neutral}
                size=${BADGE_SIZE.small}
                >04 / READABILITY</au-badge
              >
              <h2 id="typography-line-heights" class="font-heading">Vertical rhythm matters.</h2>
            </div>
            <p class="font-description">
              Compare the same paragraph at each line-height token. Longer text benefits from more
              generous leading.
            </p>
          </div>
          <div class="type-compact-grid type-compact-grid--line-height">
            ${lineHeightRows.map(
              ([name, value], index) => html`
                <au-card
                  class="type-property-card"
                  variant=${CARD_VARIANT.outlined}
                  padding=${PADDING.medium}
                >
                  <div class="type-property-card__content">
                    <div class="type-property-card__meta">
                      <au-badge
                        variant=${BADGE_VARIANT.outline}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        ><code>leading-${name}</code></au-badge
                      ><small>${value}</small>
                    </div>
                    <p class=${`type-line-sample font-description leading-${name}`}>
                      Thoughtful typography makes information easier to scan, understand and use. A
                      consistent rhythm helps every interface feel calmer.
                    </p>
                    <au-badge
                      variant=${BADGE_VARIANT.soft}
                      color=${BADGE_COLOR.neutral}
                      size=${BADGE_SIZE.small}
                      >LINE HEIGHT 0${index + 1}</au-badge
                    >
                  </div>
                </au-card>
              `,
            )}
          </div>
        </section>

        <section class="type-section" aria-labelledby="typography-letter-spacing">
          <div class="type-section__heading">
            <div>
              <au-badge
                variant=${BADGE_VARIANT.outline}
                color=${BADGE_COLOR.neutral}
                size=${BADGE_SIZE.small}
                >05 / DETAIL</au-badge
              >
              <h2 id="typography-letter-spacing" class="font-heading">
                A little tracking goes a long way.
              </h2>
            </div>
            <p class="font-description">
              Letter spacing is most useful for short labels and display details. Keep longer
              reading text natural.
            </p>
          </div>
          <div class="type-compact-grid">
            ${letterSpacingRows.map(
              ([name, value], index) => html`
                <au-card
                  class="type-property-card type-property-card--tracking"
                  variant=${CARD_VARIANT.outlined}
                  padding=${PADDING.medium}
                >
                  <div class="type-property-card__content">
                    <div class="type-property-card__meta">
                      <au-badge
                        variant=${BADGE_VARIANT.outline}
                        color=${BADGE_COLOR.neutral}
                        size=${BADGE_SIZE.small}
                        ><code>tracking-${name}</code></au-badge
                      ><small>${value}</small>
                    </div>
                    <p class=${`type-tracking-sample font-heading tracking-${name}`}>
                      DESIGN IN EVERY DETAIL
                    </p>
                    <au-badge
                      variant=${BADGE_VARIANT.soft}
                      color=${BADGE_COLOR.neutral}
                      size=${BADGE_SIZE.small}
                      >TRACKING 0${index + 1}</au-badge
                    >
                  </div>
                </au-card>
              `,
            )}
          </div>
        </section>

        <au-card class="type-footer" variant=${CARD_VARIANT.surface} padding=${PADDING.medium}>
          <div class="type-footer__content">
            <au-badge
              variant=${BADGE_VARIANT.outline}
              color=${BADGE_COLOR.neutral}
              size=${BADGE_SIZE.small}
              >ONE SOURCE OF TRUTH</au-badge
            >
            <p class="font-description">
              All values are generated from <code>tokens.json</code> and exposed as Sass maps, CSS
              custom properties and TypeScript constants.
            </p>
          </div>
        </au-card>
      </main>
    </au-container>
  `,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const TypographyScale: Story = {};
