import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-checkbox.stories.scss';

interface CheckboxStoryArgs {
  label: string;
  hint: string;
  checked: boolean;
  indeterminate: boolean;
  required: boolean;
  disabled: boolean;
}

const meta = {
  title: 'Forms/Checkbox',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    checked: { control: 'boolean' },
    indeterminate: { control: 'boolean' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Subscribe to updates',
    hint: '',
    checked: false,
    indeterminate: false,
    required: false,
    disabled: false,
  },
  render: (args: CheckboxStoryArgs) => html`
    <div class="checkbox-story-stage">
      <au-checkbox
        label=${args.label}
        hint=${args.hint}
        ?checked=${args.checked}
        ?indeterminate=${args.indeterminate}
        ?required=${args.required}
        ?disabled=${args.disabled}
      ></au-checkbox>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated checkbox. It wraps a native checkbox, supports a mixed (indeterminate) state and submits its value only while checked.',
      },
    },
  },
} satisfies Meta<CheckboxStoryArgs>;

export default meta;
type Story = StoryObj<CheckboxStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="checkbox-story-grid">
      <au-checkbox label="Default"></au-checkbox>
      <au-checkbox label="With hint" hint="You can change this later."></au-checkbox>
      <au-checkbox label="Required" required></au-checkbox>
      <au-checkbox label="Disabled" disabled></au-checkbox>
      <au-checkbox label="Disabled checked" checked disabled></au-checkbox>
      <au-checkbox label="Invalid" error="You must accept the terms."></au-checkbox>
      <au-checkbox label="Checked" checked></au-checkbox>
      <au-checkbox label="Indeterminate" indeterminate></au-checkbox>
      <au-checkbox><strong>Slotted</strong> rich label</au-checkbox>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="checkbox-usage__heading">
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
    <main class="checkbox-usage">
      <header class="checkbox-usage__intro">
        <p class="checkbox-usage__eyebrow">FORMS / CHECKBOX</p>
        <h1>Using checkboxes</h1>
        <p>
          A checkbox records an independent yes or no. It wraps a native checkbox, so Space, the
          label click and the <code>change</code> event behave like the platform, and its value is
          submitted only while it is checked.
        </p>
      </header>

      <section class="checkbox-usage__section" data-section="states">
        ${usageHeading(
          '01 / STATES',
          'Checked, indeterminate and disabled',
          html`<code>checked</code> is the on state. <code>indeterminate</code> shows a mixed state
            for a parent of partly selected children; a click checks the box and clears it.
            <code>disabled</code> blocks interaction and removes the value from the form.`,
        )}
        <div class="checkbox-usage__grid">
          <article class="checkbox-usage__sample">
            <au-checkbox label="Remember me" checked></au-checkbox>
            <code>checked</code>
          </article>
          <article class="checkbox-usage__sample">
            <au-checkbox label="Select all files" indeterminate></au-checkbox>
            <code>indeterminate</code>
          </article>
          <article class="checkbox-usage__sample">
            <au-checkbox label="Beta access" disabled></au-checkbox>
            <code>disabled</code>
          </article>
        </div>
      </section>

      <section class="checkbox-usage__section" data-section="content">
        ${usageHeading(
          '02 / LABEL AND HINT',
          'Naming the checkbox',
          html`<code>label</code> sets the text and <code>hint</code> adds helper text linked to the
            control. The default slot takes rich label content and replaces <code>label</code>.`,
        )}
        <div class="checkbox-usage__grid">
          <article class="checkbox-usage__sample">
            <au-checkbox label="Product emails" hint="At most one message a week."></au-checkbox>
            <code>${`hint="At most one message a week."`}</code>
          </article>
          <article class="checkbox-usage__sample">
            <au-checkbox><strong>Slotted</strong> rich label</au-checkbox>
            <code>default slot</code>
          </article>
        </div>
      </section>

      <section class="checkbox-usage__section" data-section="validation">
        ${usageHeading(
          '03 / VALIDATION',
          'Required and invalid',
          html`<code>required</code> keeps the form invalid until the box is checked.
            <code>error</code> marks the checkbox invalid and links the message to the control.`,
        )}
        <div class="checkbox-usage__grid">
          <article class="checkbox-usage__sample">
            <au-checkbox label="I am over 18" required></au-checkbox>
            <code>required</code>
          </article>
          <article class="checkbox-usage__sample">
            <au-checkbox label="Privacy policy" error="You must accept the policy."></au-checkbox>
            <code>${`error="You must accept the policy."`}</code>
          </article>
        </div>
      </section>

      <section class="checkbox-usage__section" data-section="form">
        ${usageHeading(
          '04 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> and <code>value</code> are submitted only while checked;
            <code>on</code> is the default value. A form reset restores the initial state, and a
            disabled checkbox, or one inside a disabled <code>&lt;fieldset&gt;</code>, is not
            submitted.`,
        )}
        <form
          id="checkbox-form"
          class="checkbox-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-checkbox name="terms" value="yes" label="Accept terms" checked required></au-checkbox>
          <au-checkbox name="news" label="Newsletter"></au-checkbox>
          <au-checkbox name="plain" label="Default value" checked></au-checkbox>
          <au-checkbox name="disabled-box" label="Disabled box" checked disabled></au-checkbox>
          <fieldset id="checkbox-disabled-fieldset" class="checkbox-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-checkbox name="fieldset-box" label="Fieldset box" checked></au-checkbox>
          </fieldset>
          <div class="checkbox-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>
    </main>
  `,
};
