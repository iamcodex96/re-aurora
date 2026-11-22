import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

const colorTokens = [
  { name: 'Canvas', token: '--aurora-color-canvas' },
  { name: 'Surface', token: '--aurora-color-surface' },
  { name: 'Raised surface', token: '--aurora-color-surface-raised' },
  { name: 'Text', token: '--aurora-color-text' },
  { name: 'Muted text', token: '--aurora-color-text-muted' },
  { name: 'Primary', token: '--aurora-color-primary' },
  { name: 'Border', token: '--aurora-color-border' },
  { name: 'Focus', token: '--aurora-color-focus' },
];

const meta = {
  title: 'Foundations/Design tokens',
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'A visual review surface for Aurora semantic CSS custom properties. Use the global theme toolbar to compare visual themes without changing component behavior.',
      },
    },
  },
  render: () => html`
    <section class="storybook-foundation">
      <header class="storybook-foundation__intro">
        <h1>Design tokens</h1>
        <p>
          Aurora exposes CSS custom properties for runtime theming. The default theme is
          intentionally neutral; glass and minimal are optional themes that can be selected per
          application.
        </p>
      </header>
      <div class="storybook-foundation__grid">
        ${colorTokens.map(
          (token) => html`
            <article class="storybook-foundation__swatch">
              <div
                class="storybook-foundation__color"
                style=${`background-color: var(${token.token});`}
                aria-hidden="true"
              ></div>
              <div class="storybook-foundation__meta">
                <strong>${token.name}</strong>
                <code>${token.token}</code>
              </div>
            </article>
          `,
        )}
      </div>
    </section>
  `,
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const ColorTokens: Story = {};
