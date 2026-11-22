import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { BREAKPOINTS, SPACING_SCALE } from '../../src/foundations/tokens/tokens.generated.mjs';
import './Responsive.scss';

const breakpointEntries = Object.entries(BREAKPOINTS).map(([name, value]) => ({
  name,
  value: typeof value === 'number' ? `${value}px` : value,
  label: name === 'xs' ? 'Base / mobile' : `≥ ${value}`,
}));

const spacingExamples = [
  { className: 'p-6', description: 'Padding on all sides', preview: 'padding' },
  {
    className: 'pl-2',
    description: 'Physical left padding compatibility alias',
    preview: 'padding-left',
  },
  { className: 'px-10', description: 'Horizontal padding', preview: 'padding-inline' },
  { className: 'mx-auto', description: 'Center an element horizontally', preview: 'margin-inline' },
  { className: 'gap-3', description: 'Gap between layout children', preview: 'gap' },
] as const;

const responsiveExamples = [
  { className: 'w-md-50', description: 'Half width from the md breakpoint', preview: 'width' },
  {
    className: 'text-lg-center',
    description: 'Centered text from the lg breakpoint',
    preview: 'text',
  },
  {
    className: 'bg-md-surface',
    description: 'Semantic surface background from md',
    preview: 'surface',
  },
  {
    className: 'position-lg-relative',
    description: 'Relative positioning from lg',
    preview: 'position',
  },
  { className: 'flex-md-grow-1', description: 'Flex growth enabled from md', preview: 'flex-grow' },
] as const;

function spacingPreview(preview: (typeof spacingExamples)[number]['preview'], className: string) {
  switch (preview) {
    case 'padding':
    case 'padding-left':
    case 'padding-inline':
      return html`
        <div class="responsive-story__spacing-stage">
          <div
            class=${`responsive-story__spacing-object responsive-story__spacing-object--${preview} ${className}`}
          >
            <span>Content</span>
          </div>
        </div>
      `;
    case 'margin-inline':
      return html`
        <div class="responsive-story__spacing-stage responsive-story__spacing-stage--margin">
          <div
            class=${`responsive-story__spacing-object responsive-story__spacing-object--narrow ${className}`}
          >
            <span>Element</span>
          </div>
        </div>
      `;
    case 'gap':
      return html`
        <div class="responsive-story__spacing-stage">
          <div class=${`responsive-story__gap-preview ${className}`}>
            <span>One</span><span>Two</span><span>Three</span>
          </div>
        </div>
      `;
  }
}

function responsivePreview(
  preview: (typeof responsiveExamples)[number]['preview'],
  className: string,
) {
  switch (preview) {
    case 'width':
      return html`
        <div class="responsive-story__spacing-stage">
          <div class=${`responsive-story__responsive-block ${className}`}>
            <span>50% at md</span>
          </div>
        </div>
      `;
    case 'text':
      return html`
        <div class="responsive-story__spacing-stage">
          <div class=${`responsive-story__responsive-text ${className}`}>Text aligns from lg</div>
        </div>
      `;
    case 'surface':
      return html`
        <div class="responsive-story__spacing-stage">
          <div class=${`responsive-story__responsive-surface ${className}`}>Surface from md</div>
        </div>
      `;
    case 'position':
      return html`
        <div class="responsive-story__spacing-stage">
          <div class=${`responsive-story__position-demo ${className}`}>
            <span>Position context</span
            ><span class="responsive-story__position-marker">Marker</span>
          </div>
        </div>
      `;
    case 'flex-grow':
      return html`
        <div class="responsive-story__spacing-stage">
          <div class="responsive-story__flex-preview d-flex gap-2">
            <span class=${className}>Grow</span><span>Item</span><span>Item</span>
          </div>
        </div>
      `;
  }
}

const meta = {
  title: 'Foundations/Responsive',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Aurora follows the Bootstrap 5 mobile-first breakpoint convention. Unprefixed utilities apply at every viewport; breakpoint infixes such as md and lg apply at that breakpoint and wider.',
      },
    },
  },
  render: () => html`
    <main class="responsive-story">
      <header class="responsive-story__intro">
        <p class="responsive-story__eyebrow">FOUNDATIONS / RESPONSIVE</p>
        <h1>One layout vocabulary. Every viewport.</h1>
        <p>
          Aurora uses the familiar Bootstrap 5 breakpoint names and mobile-first utility syntax.
          Resize this preview to see the same markup adapt without JavaScript layout logic.
        </p>
      </header>

      <section class="responsive-story__section" aria-labelledby="responsive-breakpoints-title">
        <div class="responsive-story__section-heading">
          <div>
            <span class="responsive-story__index">01 / BREAKPOINTS</span>
            <h2 id="responsive-breakpoints-title">The responsive scale</h2>
          </div>
          <p>
            These values are generated from <code>tokens.json</code> and exported as
            <code>BREAKPOINTS</code>.
          </p>
        </div>
        <div class="responsive-story__breakpoints">
          ${breakpointEntries.map(
            (breakpoint) => html`
              <article class="responsive-story__breakpoint">
                <span class="responsive-story__breakpoint-name">${breakpoint.name}</span>
                <strong>${breakpoint.label}</strong>
                <code>${breakpoint.value}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="responsive-story__section" aria-labelledby="responsive-spacing-title">
        <div class="responsive-story__section-heading">
          <div>
            <span class="responsive-story__index">02 / SPACING</span>
            <h2 id="responsive-spacing-title">Bootstrap-style spacing utilities</h2>
          </div>
          <p>
            The numeric utility scale is independent from component-facing semantic spacing presets.
          </p>
        </div>
        <div class="responsive-story__spacing-demo p-3 p-md-6 px-lg-10">
          <span class="responsive-story__demo-label">Resize the preview</span>
          <strong class="d-block d-md-none" data-responsive="compact">Base spacing: p-3</strong>
          <strong class="d-none d-md-block d-lg-none" data-responsive="medium"
            >Medium spacing: p-md-6</strong
          >
          <strong class="d-none d-lg-block" data-responsive="wide"
            >Large horizontal spacing: px-lg-10</strong
          >
          <p>
            These responsive classes use the same canonical numeric spacing scale at every
            breakpoint.
          </p>
        </div>
        <div class="responsive-story__utility-group">
          <h3>Spacing in context</h3>
          <div class="responsive-story__utility-grid">
            ${spacingExamples.map(
              (example) => html`
                <article class="responsive-story__utility-card">
                  ${spacingPreview(example.preview, example.className)}
                  <div class="responsive-story__utility-copy">
                    <code>${example.className}</code>
                    <p>${example.description}</p>
                  </div>
                </article>
              `,
            )}
          </div>
        </div>
        <div class="responsive-story__utility-group">
          <h3>Responsive utilities in context</h3>
          <div class="responsive-story__utility-grid">
            ${responsiveExamples.map(
              (example) => html`
                <article class="responsive-story__utility-card">
                  ${responsivePreview(example.preview, example.className)}
                  <div class="responsive-story__utility-copy">
                    <code>${example.className}</code>
                    <p>${example.description}</p>
                  </div>
                </article>
              `,
            )}
          </div>
        </div>
        <p class="responsive-story__scale-note">
          ${Object.entries(SPACING_SCALE).length} steps are available from <code>0</code> through
          <code>10</code>. Logical directions <code>ps</code>/<code>pe</code> are preferred for RTL
          support; <code>pl</code>/<code>pr</code>
          remain available as physical-direction aliases.
        </p>
      </section>

      <section class="responsive-story__section" aria-labelledby="responsive-grid-title">
        <div class="responsive-story__section-heading">
          <div>
            <span class="responsive-story__index">03 / GRID</span>
            <h2 id="responsive-grid-title">A familiar 12-column grid</h2>
          </div>
          <p>
            Use <code>.row</code>, <code>.col</code> and responsive column widths just as you would
            in Bootstrap.
          </p>
        </div>
        <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          ${['Layout', 'Forms', 'Actions', 'Navigation', 'Content', 'Feedback'].map(
            (item, index) => html`
              <div data-responsive-grid-cell>
                <article class="responsive-story__grid-card">
                  <span>0${index + 1}</span>
                  <strong>${item}</strong>
                  <code>${index < 2 ? 'col-sm-6' : 'row-cols-lg-3'}</code>
                </article>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="responsive-story__section" aria-labelledby="responsive-composition-title">
        <div class="responsive-story__section-heading">
          <div>
            <span class="responsive-story__index">04 / COMPOSITION</span>
            <h2 id="responsive-composition-title">Combine responsive utilities</h2>
          </div>
          <p>
            Utilities compose on the element; responsive infixes override only the properties they
            represent.
          </p>
        </div>
        <div class="responsive-story__composition">
          <div
            class="d-flex flex-column flex-md-row align-items-md-center justify-content-md-between gap-3 p-3 p-md-4"
          >
            <div>
              <strong>Responsive toolbar</strong>
              <p>Stacks on small screens and becomes a row at md.</p>
            </div>
            <div class="d-flex flex-column flex-sm-row gap-2">
              <span class="responsive-story__chip">flex-column</span>
              <span class="responsive-story__chip">flex-sm-row</span>
              <span class="responsive-story__chip">gap-2</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  `,
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const BreakpointCatalogue: Story = {};
