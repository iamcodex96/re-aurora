import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-radio.stories.scss';

interface RadioStoryArgs {
  label: string;
  value: string;
  disabled: boolean;
}

// au-radio is only supported inside an au-radio-group, so every story shows items in a group.
// The group's own stories live under "Forms/Radio Group".
const meta = {
  title: 'Forms/Radio',
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Express courier',
    value: 'express',
    disabled: false,
  },
  render: (args: RadioStoryArgs) => html`
    <div class="radio-story-stage">
      <au-radio-group label="Delivery" value="post">
        <au-radio value="post" label="Standard post"></au-radio>
        <au-radio value=${args.value} label=${args.label} ?disabled=${args.disabled}></au-radio>
        <au-radio value="pickup" label="Store pickup"></au-radio>
      </au-radio-group>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'One option of an au-radio-group. It renders role="radio" on its host; the group owns the selection, tabindex and aria-disabled. The default slot takes rich label content and wins over the label property.',
      },
    },
  },
} satisfies Meta<RadioStoryArgs>;

export default meta;
type Story = StoryObj<RadioStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="radio-story-grid">
      <au-radio-group label="Selection" value="b">
        <au-radio value="a" label="Unchecked"></au-radio>
        <au-radio value="b" label="Checked"></au-radio>
        <au-radio value="c" label="Unchecked again"></au-radio>
      </au-radio-group>
      <au-radio-group label="Disabled radios" value="a">
        <au-radio value="a" label="Checked"></au-radio>
        <au-radio value="b" label="Disabled" disabled></au-radio>
        <au-radio value="c" label="Disabled too" disabled></au-radio>
      </au-radio-group>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="radio-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="radio-usage">
      <header class="radio-usage__intro">
        <p class="radio-usage__eyebrow">FORMS / RADIO</p>
        <h1>Using radios</h1>
        <p>
          A radio is one option of an <code>au-radio-group</code>. It renders
          <code>role="radio"</code> on its host, and the group owns the selection, the tab stop and
          the arrow-key navigation, so a radio is always used inside a group. Import both
          components.
        </p>
      </header>

      <section class="radio-usage__section" data-section="label">
        ${usageHeading(
          '01 / LABEL',
          'Label property',
          html`<code>value</code> is what the group submits and <code>label</code> is the text shown
            beside the radio.`,
        )}
        <div class="radio-usage__grid">
          <article class="radio-usage__sample">
            <au-radio-group label="Delivery method" value="post">
              <au-radio value="post" label="Standard post"></au-radio>
              <au-radio value="pickup" label="Store pickup"></au-radio>
            </au-radio-group>
            <code>${`value="pickup" label="Store pickup"`}</code>
          </article>
        </div>
      </section>

      <section class="radio-usage__section" data-section="slot">
        ${usageHeading(
          '02 / SLOT',
          'Rich label content',
          html`The default slot takes rich label content and wins over <code>label</code>.`,
        )}
        <div class="radio-usage__grid">
          <article class="radio-usage__sample">
            <au-radio-group label="Shipping speed" value="express">
              <au-radio value="express"><strong>Express</strong> courier, next day</au-radio>
              <au-radio value="slow"><em>Economy</em> parcel, five days</au-radio>
            </au-radio-group>
            <code>default slot</code>
          </article>
        </div>
      </section>

      <section class="radio-usage__section" data-section="states">
        ${usageHeading(
          '03 / STATES',
          'Checked and disabled',
          html`The group's <code>value</code> checks one radio. <code>disabled</code> on a radio
            skips it in arrow-key navigation and blocks selecting it.`,
        )}
        <div class="radio-usage__grid">
          <article class="radio-usage__sample">
            <au-radio-group label="Pickup point" value="post">
              <au-radio value="post" label="Standard post"></au-radio>
              <au-radio value="pickup" label="Store pickup" disabled></au-radio>
            </au-radio-group>
            <code>disabled</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
