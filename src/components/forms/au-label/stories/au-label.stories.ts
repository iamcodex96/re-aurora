import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { LABEL_SIZES } from '../au-label.constants';
import './au-label.stories.scss';

interface LabelStoryArgs {
  label: string;
  size: (typeof LABEL_SIZES)[keyof typeof LABEL_SIZES];
  required: boolean;
}

const LABEL_SIZE_LIST = Object.values(LABEL_SIZES);

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const nativeInputStyle =
  'font: inherit; padding: 0.625rem 0.75rem; border: 1px solid var(--aurora-color-border); border-radius: var(--aurora-radius-md);';

const meta = {
  title: 'Forms/Label',
  argTypes: {
    size: { control: 'inline-radio', options: LABEL_SIZE_LIST },
    required: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    label: 'Email address',
    size: LABEL_SIZES.medium,
    required: false,
  },
  render: (args: LabelStoryArgs) => html`
    <div class="label-story-stage">
      <au-label for="storybook-email" size=${args.size} ?required=${args.required}>
        ${args.label}
      </au-label>
      <input
        id="storybook-email"
        type="email"
        placeholder="you@example.com"
        style=${nativeInputStyle}
      />
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A label primitive. With `for`, it renders a native label for a control in the same DOM tree scope; without `for`, it renders inline content suitable for composition inside a parent control.',
      },
    },
  },
} satisfies Meta<LabelStoryArgs>;

export default meta;
type Story = StoryObj<LabelStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="label-story-grid">
      <div class="label-story-row">
        ${LABEL_SIZE_LIST.map(
          (size) => html`<au-label size=${size}>${capitalize(size)} label</au-label>`,
        )}
      </div>
      <div class="label-story-row">
        <au-label required>Required label</au-label>
        <au-label required size="large">Required large label</au-label>
      </div>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="label-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="label-usage">
      <header class="label-usage__intro">
        <p class="label-usage__eyebrow">FORMS / LABEL</p>
        <h1>Using labels</h1>
        <p>
          A label names a control. With <code>for</code> it renders a native
          <code>&lt;label&gt;</code> that points at a control in the same DOM tree scope; without it
          the label is plain inline content for a composite control to place itself.
        </p>
      </header>

      <section class="label-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code>, <code>medium</code> (default) or
            <code>large</code>.`,
        )}
        <div class="label-usage__grid">
          ${LABEL_SIZE_LIST.map(
            (size) => html`
              <article class="label-usage__sample">
                <au-label size=${size}>${capitalize(size)} label</au-label>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="label-usage__section" data-section="associated">
        ${usageHeading(
          '02 / ASSOCIATED CONTROL',
          'Naming a native control',
          html`<code>for</code> holds the <code>id</code> of a control in the same tree scope. The
            control receives the label as its accessible name and a click on the label focuses it.`,
        )}
        <div class="label-usage__grid">
          <article class="label-usage__sample">
            <au-label for="usage-work-email">Work email</au-label>
            <input
              id="usage-work-email"
              type="email"
              placeholder="you@example.com"
              style=${nativeInputStyle}
            />
            <code>for="usage-work-email"</code>
          </article>
        </div>
      </section>

      <section class="label-usage__section" data-section="required">
        ${usageHeading(
          '03 / REQUIRED',
          'Required marker',
          html`<code>required</code> adds a visual marker after the text. It does not validate: set
            <code>required</code> on the control itself.`,
        )}
        <div class="label-usage__grid">
          <article class="label-usage__sample">
            <au-label for="usage-full-name" required>Full name</au-label>
            <input id="usage-full-name" required style=${nativeInputStyle} />
            <code>required</code>
          </article>
        </div>
      </section>

      <section class="label-usage__section" data-section="inline">
        ${usageHeading(
          '04 / INLINE COMPOSITION',
          'Label without for',
          html`Without <code>for</code>, <code>au-label</code> renders inline content that a parent
            control (a group or a custom field) can place itself.`,
        )}
        <div class="label-usage__grid">
          <article class="label-usage__sample">
            <div class="label-usage__row">
              <au-label size="small">Label content for a composite control</au-label>
              <span>No standalone for association</span>
            </div>
            <code>no for</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
