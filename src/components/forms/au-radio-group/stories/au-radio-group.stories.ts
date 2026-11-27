import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-radio-group.stories.scss';

interface RadioGroupStoryArgs {
  label: string;
  hint: string;
  orientation: 'vertical' | 'horizontal';
  required: boolean;
  disabled: boolean;
}

const plans = () => html`
  <au-radio value="a" label="Basic"></au-radio>
  <au-radio value="b" label="Pro"></au-radio>
  <au-radio value="c" label="Team"></au-radio>
`;

const meta = {
  title: 'Forms/Radio Group',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Plan',
    hint: '',
    orientation: 'vertical',
    required: false,
    disabled: false,
  },
  render: (args: RadioGroupStoryArgs) => html`
    <div class="radio-group-story-stage">
      <au-radio-group
        name="plan"
        label=${args.label}
        hint=${args.hint}
        orientation=${args.orientation}
        ?required=${args.required}
        ?disabled=${args.disabled}
      >
        ${plans()}
      </au-radio-group>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated radio group. The group owns the value, the arrow-key navigation (one tab stop) and the form value; its items are au-radio elements. Import both au-radio-group and au-radio.',
      },
    },
  },
} satisfies Meta<RadioGroupStoryArgs>;

export default meta;
type Story = StoryObj<RadioGroupStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="radio-group-story-grid">
      <au-radio-group label="Default">${plans()}</au-radio-group>
      <au-radio-group label="With hint" hint="You can change this later.">
        ${plans()}
      </au-radio-group>
      <au-radio-group label="Required" required>${plans()}</au-radio-group>
      <au-radio-group label="Disabled radio" value="a">
        <au-radio value="a" label="Basic"></au-radio>
        <au-radio value="b" label="Pro" disabled></au-radio>
        <au-radio value="c" label="Team"></au-radio>
      </au-radio-group>
      <au-radio-group label="Disabled group" value="b" disabled>${plans()}</au-radio-group>
      <au-radio-group label="Invalid" error="Choose a plan to continue.">
        ${plans()}
      </au-radio-group>
      <au-radio-group label="Rich label content" value="a">
        <au-radio value="a"><strong>Basic</strong> (free)</au-radio>
        <au-radio value="b"><strong>Pro</strong> (billed monthly)</au-radio>
      </au-radio-group>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="radio-group-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const logFormEvent = (form: HTMLFormElement | null, text: string): void => {
  const output = form?.querySelector('output');
  if (output) output.textContent = text;
};

const handleFormSubmit = (event: Event): void => {
  // Keep the Storybook iframe on the story page.
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const entries = Array.from(new FormData(form).entries()).map(
    ([key, value]) => `${key}=${JSON.stringify(String(value))}`,
  );
  logFormEvent(form, `submit: ${entries.join('&')}`);
};

const handleFormReset = (event: Event): void => {
  logFormEvent(event.currentTarget as HTMLFormElement, 'reset');
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="radio-group-usage">
      <header class="radio-group-usage__intro">
        <p class="radio-group-usage__eyebrow">FORMS / RADIO GROUP</p>
        <h1>Using radio groups</h1>
        <p>
          A radio group picks exactly one of a few options. The group owns the value, the arrow-key
          navigation (one tab stop) and the form value; its items are
          <code>au-radio</code> elements. Import both <code>au-radio-group</code> and
          <code>au-radio</code>, and give the group a <code>label</code>.
        </p>
      </header>

      <section class="radio-group-usage__section" data-section="orientation">
        ${usageHeading(
          '01 / ORIENTATION',
          'Vertical and horizontal',
          html`<code>orientation</code> lays the options out in a column (<code>vertical</code>,
            default) or a row (<code>horizontal</code>). Arrow keys move through the options in
            both.`,
        )}
        <div class="radio-group-usage__grid">
          <article class="radio-group-usage__sample">
            <au-radio-group label="Stacked plans" value="a">${plans()}</au-radio-group>
            <code>orientation="vertical"</code>
          </article>
          <article class="radio-group-usage__sample">
            <au-radio-group label="Horizontal" orientation="horizontal" value="a">
              ${plans()}
            </au-radio-group>
            <code>orientation="horizontal"</code>
          </article>
        </div>
      </section>

      <section class="radio-group-usage__section" data-section="states">
        ${usageHeading(
          '02 / STATES',
          'Hint, required, disabled and invalid',
          html`<code>hint</code> adds helper text and <code>required</code> blocks a submit with
            nothing chosen. <code>disabled</code> on the group or on one radio blocks selection.
            <code>error</code> marks the group invalid and links the message to it.`,
        )}
        <div class="radio-group-usage__grid">
          <article class="radio-group-usage__sample">
            <au-radio-group label="Billing" hint="You can change this later.">
              <au-radio value="m" label="Monthly"></au-radio>
              <au-radio value="y" label="Yearly"></au-radio>
            </au-radio-group>
            <code>${`hint="You can change this later."`}</code>
          </article>
          <article class="radio-group-usage__sample">
            <au-radio-group label="Seat type" required>
              <au-radio value="a" label="Aisle"></au-radio>
              <au-radio value="w" label="Window"></au-radio>
            </au-radio-group>
            <code>required</code>
          </article>
          <article class="radio-group-usage__sample">
            <au-radio-group label="Support tier" value="b" disabled>${plans()}</au-radio-group>
            <code>disabled</code>
          </article>
          <article class="radio-group-usage__sample">
            <au-radio-group label="Preferred contact" error="Choose a contact method.">
              <au-radio value="e" label="Email"></au-radio>
              <au-radio value="p" label="Phone"></au-radio>
            </au-radio-group>
            <code>${`error="Choose a contact method."`}</code>
          </article>
        </div>
      </section>

      <section class="radio-group-usage__section" data-section="rtl">
        ${usageHeading(
          '03 / RIGHT TO LEFT',
          'Direction',
          html`In a <code>dir="rtl"</code> context a horizontal group lays out from the right, and
            ArrowLeft selects the next option while ArrowRight goes back.`,
        )}
        <div id="radio-rtl" class="radio-group-usage__grid" dir="rtl">
          <article class="radio-group-usage__sample">
            <au-radio-group label="Right to left" orientation="horizontal" value="a">
              ${plans()}
            </au-radio-group>
            <code>dir="rtl"</code>
          </article>
        </div>
      </section>

      <section class="radio-group-usage__section" data-section="form">
        ${usageHeading(
          '04 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the checked option's <code>value</code> with the owning
            form, and <code>value</code> on the group is what a form reset restores. A disabled
            group, or one inside a disabled <code>&lt;fieldset&gt;</code>, is not submitted.`,
        )}
        <form
          id="radio-form"
          class="radio-group-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-radio-group name="plan" label="Plan" value="a">${plans()}</au-radio-group>
          <au-radio-group name="size" label="Size">
            <au-radio value="s" label="Small"></au-radio>
            <au-radio value="m" label="Medium"></au-radio>
            <au-radio value="l" label="Large"></au-radio>
          </au-radio-group>
          <au-radio-group name="disabled-group" label="Disabled group" value="b" disabled>
            ${plans()}
          </au-radio-group>
          <fieldset id="radio-disabled-fieldset" class="radio-group-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-radio-group name="fieldset-group" label="Fieldset group" value="b">
              ${plans()}
            </au-radio-group>
          </fieldset>
          <div class="radio-group-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>
    </main>
  `,
};
