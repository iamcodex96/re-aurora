import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

const STAGE = 'display: grid; gap: 1.5rem; max-width: 40rem; padding: 2rem;';
const ROW = 'display: flex; flex-wrap: wrap; gap: 1rem; align-items: center;';

// Decorative inline icons: au-nav-link has no au-icon dependency, so the slots take any element.
const dot = html`<svg
  slot="start"
  aria-hidden="true"
  focusable="false"
  viewBox="0 0 24 24"
  width="1em"
  height="1em"
  fill="currentColor"
>
  <circle cx="12" cy="12" r="5" />
</svg>`;

const meta = {
  title: 'Navigation/Nav Link',
  parameters: {
    docs: {
      description: {
        component:
          'A site navigation link. It renders one native <a> in its shadow root, so it keeps one tab stop and one focus ring. aria-current is written by the consumer or router on the host; the component never infers it from the URL.',
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const States: Story = {
  render: () => html`
    <div style=${STAGE}>
      <nav aria-label="Nav link states" style=${ROW}>
        <au-nav-link id="default" href="#default">Default</au-nav-link>
        <au-nav-link id="current" href="#current" aria-current="page">Current</au-nav-link>
        <au-nav-link id="disabled" href="#disabled" disabled>Disabled</au-nav-link>
        <au-nav-link id="new-tab" href="https://example.com" target="_blank">New tab</au-nav-link>
        <au-nav-link id="slots" href="#slots"
          >${dot}With icon<span slot="end"> (3)</span></au-nav-link
        >
      </nav>
    </div>
  `,
};
