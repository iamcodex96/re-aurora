import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { DIVIDER_ALIGN, DIVIDER_INSET, DIVIDER_ORIENTATION } from '../au-divider.constants';
import './au-divider.stories.scss';

interface DividerStoryArgs {
  orientation: (typeof DIVIDER_ORIENTATION)[keyof typeof DIVIDER_ORIENTATION];
  decorative: boolean;
  inset: '' | (typeof DIVIDER_INSET)[keyof typeof DIVIDER_INSET];
  align: (typeof DIVIDER_ALIGN)[keyof typeof DIVIDER_ALIGN];
  label: string;
}

const meta = {
  title: 'Layout/Divider',
  argTypes: {
    orientation: { control: 'inline-radio', options: Object.values(DIVIDER_ORIENTATION) },
    decorative: { control: 'boolean' },
    inset: { control: 'inline-radio', options: ['', ...Object.values(DIVIDER_INSET)] },
    align: { control: 'inline-radio', options: Object.values(DIVIDER_ALIGN) },
    label: { control: 'text' },
  },
  args: {
    orientation: DIVIDER_ORIENTATION.horizontal,
    decorative: false,
    inset: '',
    align: DIVIDER_ALIGN.center,
    label: 'Or continue with',
  },
  render: (args: DividerStoryArgs) => html`
    <div
      class="divider-story-stage ${
        args.orientation === 'vertical' ? 'divider-story-stage--row' : ''
      }"
    >
      <span>Sign in</span>
      <au-divider
        orientation=${args.orientation}
        align=${args.align}
        .decorative=${args.decorative}
        .inset=${args.inset === '' ? undefined : args.inset}
        >${args.label}</au-divider
      >
      <span>Create an account</span>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A separator between groups of content: horizontal or vertical, with an optional label, an inset for list dividers and a decorative mode. A bare <hr> is still the right choice for a plain horizontal rule.',
      },
    },
  },
} satisfies Meta<DividerStoryArgs>;

export default meta;
type Story = StoryObj<DividerStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <div class="divider-story-grid">
      <section class="divider-story-cell" data-variant="default">
        <p class="divider-story__caption">Default</p>
        <au-divider></au-divider>
      </section>
      <section class="divider-story-cell" data-variant="label">
        <p class="divider-story__caption">Label, centered</p>
        <au-divider>Or</au-divider>
      </section>
      <section class="divider-story-cell" data-variant="align-start">
        <p class="divider-story__caption">Label at the start</p>
        <au-divider align="start">Section</au-divider>
      </section>
      <section class="divider-story-cell" data-variant="align-end">
        <p class="divider-story__caption">Label at the end</p>
        <au-divider align="end">More</au-divider>
      </section>
      <section class="divider-story-cell" data-variant="inset-start">
        <p class="divider-story__caption">Inset at the start</p>
        <au-divider inset="start"></au-divider>
      </section>
      <section class="divider-story-cell" data-variant="inset-end">
        <p class="divider-story__caption">Inset at the end</p>
        <au-divider inset="end"></au-divider>
      </section>
      <section class="divider-story-cell" data-variant="inset-both">
        <p class="divider-story__caption">Inset at both ends</p>
        <au-divider inset="both"></au-divider>
      </section>
      <section class="divider-story-cell" data-variant="vertical">
        <p class="divider-story__caption">Vertical, in a row</p>
        <div class="divider-story-row">
          <span>Edit</span><au-divider orientation="vertical"></au-divider><span>Share</span
          ><au-divider orientation="vertical"></au-divider><span>Delete</span>
        </div>
      </section>
      <section class="divider-story-cell" data-variant="decorative">
        <p class="divider-story__caption">Decorative</p>
        <au-divider decorative></au-divider>
      </section>
      <section class="divider-story-cell" data-variant="decorative-label">
        <p class="divider-story__caption">Decorative, labelled (the text stays readable)</p>
        <au-divider decorative>Or</au-divider>
      </section>
      <section class="divider-story-cell" data-variant="dashed">
        <p class="divider-story__caption">Dashed and thick, through custom properties</p>
        <au-divider class="divider-story__dashed"></au-divider>
      </section>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="divider-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="divider-usage">
      <header class="divider-usage__intro">
        <p class="divider-usage__eyebrow">LAYOUT / DIVIDER</p>
        <h1>Using dividers</h1>
        <p>
          <code>au-divider</code> separates groups of content. A plain horizontal rule is just a
          native <code>&lt;hr&gt;</code>; reach for the component for a label, a vertical rule in a
          row, an inset or the decorative mode.
        </p>
      </header>

      <section class="divider-usage__section" data-section="horizontal">
        ${usageHeading(
          '01 / HORIZONTAL',
          'Horizontal (default)',
          html`A separator that fills the inline size of its container. It draws no outer margin;
            <code>--aurora-divider-spacing</code> adds block margin.`,
        )}
        <div class="divider-usage__sample">
          <p>Account</p>
          <au-divider></au-divider>
          <p>Security</p>
          <code>&lt;au-divider&gt;</code>
        </div>
      </section>

      <section class="divider-usage__section" data-section="vertical">
        ${usageHeading(
          '02 / VERTICAL',
          'Vertical, in a row',
          html`<code>orientation="vertical"</code> stretches to the height of a flex row and is
            <code>1em</code> tall inline. It reports <code>aria-orientation="vertical"</code>.`,
        )}
        <div class="divider-usage__sample">
          <div class="divider-usage__toolbar">
            <span>Bold</span><au-divider orientation="vertical"></au-divider><span>Italic</span
            ><au-divider orientation="vertical"></au-divider><span>Link</span>
          </div>
          <p>
            Inline: <b>Docs</b>
            <au-divider
              orientation="vertical"
              style="--aurora-divider-spacing: 0.5rem"
            ></au-divider>
            <b>API</b>
          </p>
          <code>orientation="vertical"</code>
        </div>
      </section>

      <section class="divider-usage__section" data-section="label">
        ${usageHeading(
          '03 / LABEL',
          'Label',
          html`Slotted text names the separator and is shown between two lines. It is plain text:
          interactive content in it is not supported.`,
        )}
        <div class="divider-usage__sample">
          <au-divider>Or continue with</au-divider>
          <code>&lt;au-divider&gt;Or continue with&lt;/au-divider&gt;</code>
        </div>
      </section>

      <section class="divider-usage__section" data-section="align">
        ${usageHeading(
          '04 / ALIGN',
          'Label alignment',
          html`<code>align</code> places the label at the inline start, center (default) or inline
            end. It only matters when there is a label.`,
        )}
        <div class="divider-usage__stack">
          <div class="divider-usage__sample">
            <au-divider align="start">Section title</au-divider><code>align="start"</code>
          </div>
          <div class="divider-usage__sample">
            <au-divider align="center">Section title</au-divider
            ><code>align="center" (default)</code>
          </div>
          <div class="divider-usage__sample">
            <au-divider align="end">Section title</au-divider><code>align="end"</code>
          </div>
        </div>
      </section>

      <section class="divider-usage__section" data-section="inset">
        ${usageHeading(
          '05 / INSET',
          'Inset for list dividers',
          html`<code>inset</code> shortens the line at the start, the end or both by
            <code>--aurora-divider-inset</code>, for dividers aligned with text after an avatar.`,
        )}
        <div class="divider-usage__sample">
          <div class="divider-usage__list">
            <div class="divider-usage__row">
              <span class="divider-usage__dot" aria-hidden="true"></span> Ada Lovelace
            </div>
            <au-divider inset="start" style="--aurora-divider-inset: 2.75rem"></au-divider>
            <div class="divider-usage__row">
              <span class="divider-usage__dot" aria-hidden="true"></span> Grace Hopper
            </div>
          </div>
          <code>inset="start" --aurora-divider-inset: 2.75rem</code>
        </div>
      </section>

      <section class="divider-usage__section" data-section="decorative">
        ${usageHeading(
          '06 / DECORATIVE',
          'Decorative or semantic',
          html`By default a divider is a <code>separator</code>. With <code>decorative</code> it has
            no role, for lists and cards whose structure is already conveyed. Visible label text is
            never hidden.`,
        )}
        <div class="divider-usage__stack">
          <div class="divider-usage__sample">
            <au-divider decorative></au-divider><code>decorative</code>
          </div>
          <div class="divider-usage__sample">
            <au-divider decorative>Or</au-divider><code>decorative, with a label</code>
          </div>
        </div>
      </section>

      <section class="divider-usage__section" data-section="rtl">
        ${usageHeading(
          '07 / RIGHT TO LEFT',
          'Right-to-left pages',
          html`Inset and alignment are logical: they follow the direction of the page.`,
        )}
        <div class="divider-usage__sample">
          <div dir="rtl">
            <au-divider align="start" inset="start">Section title</au-divider>
          </div>
          <code>dir="rtl" align="start" inset="start"</code>
        </div>
      </section>

      <section class="divider-usage__section" data-section="theming">
        ${usageHeading(
          '08 / THEMING',
          'Custom properties',
          html`Every value is a <code>--aurora-divider-*</code> property with a fallback to a
            semantic token. If a divider is the only cue between two groups, raise
            <code>--aurora-divider-color</code>.`,
        )}
        <div class="divider-usage__sample">
          <au-divider class="divider-usage__themed">Custom line</au-divider>
          <code
            >--aurora-divider-color, --aurora-divider-thickness, --aurora-divider-style,
            --aurora-divider-label-gap</code
          >
        </div>
      </section>
    </main>
  `,
};
