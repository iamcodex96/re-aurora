import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { BUTTON_SIZES } from '../../src/components/actions/au-button/au-button.constants';
import { CARD_VARIANT } from '../../src/components/data-display/au-card/au-card.constants';
import {
  BADGE_COLOR,
  BADGE_SIZE,
  BADGE_VARIANT,
} from '../../src/components/data-display/au-badge/au-badge.constants';
import {
  ALIGNMENT,
  COLOR,
  ELEVATION,
  GAP,
  JUSTIFICATION,
  MARGIN,
  ORIENTATION,
  PADDING,
  PLACEMENT,
  POSITION,
  RADIUS,
  SIZE,
} from '../../src/foundations/constants';
import { COLORS, RADII, SHADOWS, SPACING, SPACING_SCALE } from '../../src/foundations/tokens';
import './Constants.scss';

const meta = {
  title: 'Foundations/Constants',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'The shared semantic vocabulary used by Aurora components. Constants standardize names and intent; each component decides which values it supports and how those values map to its own implementation.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function pageIntro(eyebrow: string, title: string, description: string) {
  return html`
    <header class="constant-page__intro">
      <au-badge variant=${BADGE_VARIANT.soft} color=${BADGE_COLOR.primary}>${eyebrow}</au-badge>
      <h1 class="font-heading">${title}</h1>
      <p class="font-description">${description}</p>
    </header>
  `;
}

function sectionHeading(index: string, title: string, description: string) {
  return html`
    <header class="constant-section__heading">
      <div>
        <au-badge
          variant=${BADGE_VARIANT.outline}
          color=${BADGE_COLOR.neutral}
          size=${BADGE_SIZE.small}
          >${index}</au-badge
        >
        <h2 class="font-heading">${title}</h2>
      </div>
      <p class="font-description">${description}</p>
    </header>
  `;
}

function valueBadges(
  values: Record<string, string>,
  formatValue: (value: string) => string = (value) => value,
) {
  return html`
    <div class="constant-value-list">
      ${Object.entries(values).map(
        ([name, value]) => html`
          <div class="constant-value-item">
            <au-badge variant=${BADGE_VARIANT.soft} color=${BADGE_COLOR.neutral}>${name}</au-badge>
            <code>${formatValue(value)}</code>
          </div>
        `,
      )}
    </div>
  `;
}

function spacingPresetValue(value: string): string {
  if (value === 'none') return '0';
  if (value === 'auto') return 'auto';
  return SPACING[value as keyof typeof SPACING] ?? value;
}

function spacingScaleReference() {
  return html`
    <div class="constant-spacing-reference-grid" aria-label="Semantic spacing token values">
      ${Object.entries(SPACING).map(
        ([name, value]) => html`
          <div class="constant-spacing-reference-item">
            <code>SPACING.${name}</code>
            <strong>${value}</strong>
          </div>
        `,
      )}
    </div>
    <p class="constant-spacing-scale-note">
      Bootstrap-style numeric utility steps are available separately as
      <code>SPACING_SCALE</code> (${Object.keys(SPACING_SCALE).length} steps, 0–10).
    </p>
  `;
}

function spacingPreview(property: 'padding' | 'margin' | 'gap', value: string) {
  const style = `--constant-spacing-demo-value:${spacingPresetValue(value)};`;

  if (property === 'padding') {
    return html`
      <div class="constant-spacing-preview constant-spacing-preview--padding" style=${style}>
        <div class="constant-spacing-preview__surface">
          <span class="constant-spacing-preview__content">Content</span>
        </div>
      </div>
    `;
  }

  if (property === 'margin') {
    return html`
      <div class="constant-spacing-preview constant-spacing-preview--margin" style=${style}>
        <div class="constant-spacing-preview__element">Element</div>
      </div>
    `;
  }

  return html`
    <div class="constant-spacing-preview constant-spacing-preview--gap" style=${style}>
      <span>Item 1</span><span>Item 2</span><span>Item 3</span>
    </div>
  `;
}

const badgeColorIntents = {
  accent: { value: COLOR.primary, name: 'primary' },
  primary: { value: COLOR.primary, name: 'primary' },
  secondary: { value: COLOR.secondary, name: 'secondary' },
  focus: { value: COLOR.primary, name: 'primary' },
  success: { value: COLOR.success, name: 'success' },
  warning: { value: COLOR.warning, name: 'warning' },
  danger: { value: COLOR.danger, name: 'danger' },
  info: { value: COLOR.info, name: 'info' },
} as const;

function colorSamples() {
  return html`
    <div class="constant-color-grid">
      ${Object.entries(COLORS).map(([name, value]) => {
        const badgeIntent = badgeColorIntents[name as keyof typeof badgeColorIntents];

        return html`
          <div class="constant-color-item">
            <code class="constant-color-item__token">COLORS.${name}</code>
            ${
              badgeIntent
                ? html`
                    <div class="constant-color-item__example">
                      <au-badge
                        variant=${BADGE_VARIANT.soft}
                        color=${badgeIntent.value}
                        size=${BADGE_SIZE.medium}
                      >
                        Badge ${name}
                      </au-badge>
                      <small>Component intent: COLOR.${badgeIntent.name}</small>
                    </div>
                  `
                : html`
                    <div class="constant-color-item__example">
                      <span
                        class="constant-color-swatch"
                        style=${`background-color:${value};`}
                        aria-hidden="true"
                      ></span>
                      <small>CSS token preview</small>
                    </div>
                  `
            }
            <small class="constant-color-item__value">${value}</small>
          </div>
        `;
      })}
    </div>
  `;
}

function renderCoreScales() {
  return html`
    <au-container class="constant-page" size="wide" gutter=${PADDING.large} margin=${MARGIN.large}>
      ${pageIntro(
        'FOUNDATIONS / CONSTANTS',
        'One vocabulary. Consistent interfaces.',
        'Shared constants make component APIs predictable. They describe semantic intent, not fixed pixel dimensions; each component implements the subset and fallback that makes sense for its role.',
      )}

      <section class="constant-section">
        ${sectionHeading('01 / SIZE', 'A shared size vocabulary', 'Components can support different subsets. A badge may accept small and medium while a button also supports large. Unsupported values resolve to the component’s documented fallback.')}
        <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
          ${valueBadges(SIZE)}
          <div class="constant-note">
            SIZE.medium is a semantic level, not a promise that every component has the same height,
            font size or padding.
          </div>
          <div class="constant-size-comparison">
            <div>
              <strong>au-button · small / medium / large</strong>
              <div class="constant-size-samples">
                ${Object.values(BUTTON_SIZES).map((size) => html`<au-button size=${size}>${size}</au-button>`)}
              </div>
            </div>
            <div>
              <strong>au-badge · small / medium</strong>
              <div class="constant-size-samples">
                ${Object.values(BADGE_SIZE).map((size) => html`<au-badge size=${size}>${size}</au-badge>`)}
              </div>
            </div>
          </div>
        </au-card>
      </section>

      <section class="constant-section">
        ${sectionHeading('02 / SPACING', 'Padding, margin and gap', 'All three use the same spacing scale from tokens.json. Margin additionally supports auto; padding and gap support none.')}
        <au-card variant=${CARD_VARIANT.surface} padding=${PADDING.medium}>
          <div class="constant-spacing-reference">
            <div>
              <h3>Semantic spacing scale</h3>
              <p>
                Component-facing presets keep descriptive names and map to these canonical values.
              </p>
            </div>
            ${spacingScaleReference()}
          </div>
        </au-card>
        <div class="constant-three-grid constant-spacing-demos">
          <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
            <au-badge color=${BADGE_COLOR.primary}>PADDING</au-badge>
            ${spacingPreview('padding', PADDING.medium)}
            <code>PADDING.medium</code>
            <small>Space inside the element. The tinted area is the padding.</small>
            <div class="constant-preset-list">${valueBadges(PADDING, spacingPresetValue)}</div>
          </au-card>
          <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
            <au-badge color=${BADGE_COLOR.primary}>MARGIN</au-badge>
            ${spacingPreview('margin', MARGIN.medium)}
            <code>MARGIN.medium</code>
            <small>Space outside the element. The empty area around it is the margin.</small>
            <div class="constant-preset-list">${valueBadges(MARGIN, spacingPresetValue)}</div>
          </au-card>
          <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
            <au-badge color=${BADGE_COLOR.primary}>GAP</au-badge>
            ${spacingPreview('gap', GAP.medium)}
            <code>GAP.medium</code>
            <small>Space between sibling layout items.</small>
            <div class="constant-preset-list">${valueBadges(GAP, spacingPresetValue)}</div>
          </au-card>
        </div>
      </section>
    </au-container>
  `;
}

function renderLayoutConstants() {
  return html`
    <au-container class="constant-page" size="wide" gutter=${PADDING.large} margin=${MARGIN.large}>
      ${pageIntro(
        'FOUNDATIONS / LAYOUT',
        'Compose with shared intent.',
        'Layout constants describe how content is aligned, distributed, oriented and positioned. They provide a common vocabulary without forcing every component to implement every option.',
      )}

      <section class="constant-section">
        ${sectionHeading('01 / ALIGNMENT', 'Cross-axis alignment', 'Values map to CSS align-items semantics and are useful for rows, columns and composite layouts.')}
        <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
          <div class="constant-layout-list">
            ${Object.entries(ALIGNMENT).map(
              ([name, value]) => html`
                <div class="constant-layout-row">
                  <code>${name}</code>
                  <div class="constant-align-demo" style=${`align-items:${value};`}>
                    <span></span><span></span><span></span>
                  </div>
                  <small>${value}</small>
                </div>
              `,
            )}
          </div>
        </au-card>
      </section>

      <section class="constant-section">
        ${sectionHeading('02 / JUSTIFICATION', 'Distribute available space', 'Justification values map to flex distribution values, including space-between, space-around and space-evenly.')}
        <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
          <div class="constant-layout-list">
            ${Object.entries(JUSTIFICATION).map(
              ([name, value]) => html`
                <div class="constant-layout-row">
                  <code>${name}</code>
                  <div class="constant-justify-demo" style=${`justify-content:${value};`}>
                    <span></span><span></span><span></span>
                  </div>
                  <small>${value}</small>
                </div>
              `,
            )}
          </div>
        </au-card>
      </section>

      <section class="constant-section constant-two-grid">
        <au-card variant=${CARD_VARIANT.surface} padding=${PADDING.medium}>
          ${sectionHeading('03 / ORIENTATION', 'Direction of flow', 'Orientation is semantic; a layout translates horizontal and vertical into its own row or column behavior.')}
          <div class="constant-orientation-grid">
            ${Object.entries(ORIENTATION).map(
              ([name, value]) => html`
                <div class="constant-orientation-sample">
                  <au-badge color=${BADGE_COLOR.neutral}>${name}</au-badge>
                  <div class=${`constant-orientation-demo constant-orientation-demo--${value}`}>
                    <span></span><span></span><span></span>
                  </div>
                </div>
              `,
            )}
          </div>
        </au-card>
        <au-card variant=${CARD_VARIANT.surface} padding=${PADDING.medium}>
          ${sectionHeading('04 / POSITION', 'Positioning context', 'Position values expose the standard CSS positioning vocabulary. Use fixed and sticky deliberately because they affect scrolling and viewport behavior.')}
          ${valueBadges(POSITION)}
        </au-card>
      </section>

      <section class="constant-section">
        ${sectionHeading('05 / PLACEMENT', 'Four cardinal placements', 'Placement describes a requested side. Overlay components can later extend this vocabulary with start/end alignment when their API requires it.')}
        <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
          <div class="constant-placement-grid">
            ${Object.entries(PLACEMENT).map(
              ([name, value]) => html`
                <div class="constant-placement-item">
                  <div class=${`constant-placement-stage constant-placement-stage--${value}`}>
                    <span>${name}</span>
                  </div>
                  <code>PLACEMENT.${name}</code>
                </div>
              `,
            )}
          </div>
        </au-card>
      </section>
    </au-container>
  `;
}

function renderAppearanceConstants() {
  return html`
    <au-container class="constant-page" size="wide" gutter=${PADDING.large} margin=${MARGIN.large}>
      ${pageIntro(
        'FOUNDATIONS / APPEARANCE',
        'Shared semantic appearance.',
        'Appearance constants reference Aurora’s semantic colors and existing radius and shadow tokens. They do not duplicate the underlying CSS values.',
      )}

      <section class="constant-section">
        ${sectionHeading(
          '01 / COLOR',
          'Semantic color intent',
          'COLORS exposes the CSS custom-property references. Components such as au-badge accept semantic intent through COLOR (or their own aliases such as BADGE_COLOR). Each example shows the public token and how a component applies its matching intent.',
        )}
        <au-card variant=${CARD_VARIANT.surface} padding=${PADDING.medium}>
          ${colorSamples()}
        </au-card>
      </section>

      <section class="constant-section constant-two-grid">
        <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
          ${sectionHeading('02 / RADIUS', 'Shape vocabulary', 'The semantic names point to the underlying RADII tokens: sm, md, lg, xl and pill.')}
          <div class="constant-shape-list">
            ${Object.entries(RADIUS).map(
              ([name, token]) => html`
                <div class="constant-shape-item">
                  <div
                    class="constant-radius-sample"
                    style=${`border-radius:var(--aurora-radius-${token});`}
                  ></div>
                  <div>
                    <strong>${name}</strong
                    ><code>RADII.${token} · ${RADII[token as keyof typeof RADII]}</code>
                  </div>
                </div>
              `,
            )}
          </div>
        </au-card>
        <au-card variant=${CARD_VARIANT.outlined} padding=${PADDING.medium}>
          ${sectionHeading('03 / ELEVATION', 'Depth vocabulary', 'Elevation maps to the existing SHADOWS scale. Themes can change the visual result without changing the semantic value.')}
          <div class="constant-elevation-list">
            ${Object.entries(ELEVATION).map(
              ([name, token]) => html`
                <div class="constant-elevation-item">
                  <div
                    class="constant-elevation-sample"
                    style=${`box-shadow:var(--aurora-shadow-${token});`}
                  ></div>
                  <div>
                    <strong>${name}</strong
                    ><code>SHADOWS.${token} · ${SHADOWS[token as keyof typeof SHADOWS]}</code>
                  </div>
                </div>
              `,
            )}
          </div>
        </au-card>
      </section>
    </au-container>
  `;
}

export const CoreScales: Story = { render: renderCoreScales };
export const Layout: Story = { render: renderLayoutConstants };
export const Appearance: Story = { render: renderAppearanceConstants };
export const CompleteCatalogue: Story = {
  render: () => html`${renderCoreScales()}${renderLayoutConstants()}${renderAppearanceConstants()}`,
};
