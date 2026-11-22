import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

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
    <div style="max-width: 28rem; padding: 2rem;">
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

export const States: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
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

export const HorizontalAndRtl: Story = {
  name: 'Horizontal and RTL',
  render: () => html`
    <div style="display: grid; gap: 1.5rem; max-width: 36rem; padding: 2rem;">
      <au-radio-group label="Horizontal" orientation="horizontal" value="a">
        ${plans()}
      </au-radio-group>
      <div dir="rtl" id="radio-rtl">
        <au-radio-group label="Right to left" orientation="horizontal" value="a">
          ${plans()}
        </au-radio-group>
      </div>
    </div>
  `,
};

export const FormAssociated: Story = {
  name: 'Form Associated',
  render: () => {
    const log = (form: HTMLFormElement | null, text: string): void => {
      const output = form?.querySelector('output');
      if (output) output.textContent = text;
    };

    const handleSubmit = (event: Event): void => {
      // Keep the Storybook iframe on the story page.
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const entries = Array.from(new FormData(form).entries()).map(
        ([key, value]) => `${key}=${JSON.stringify(String(value))}`,
      );
      log(form, `submit: ${entries.join('&')}`);
    };

    const handleReset = (event: Event): void => {
      log(event.currentTarget as HTMLFormElement, 'reset');
    };

    return html`
      <form
        id="radio-form"
        @submit=${handleSubmit}
        @reset=${handleReset}
        style="display: grid; gap: 1.25rem; max-width: 28rem; padding: 2rem;"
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
        <fieldset
          id="radio-disabled-fieldset"
          disabled
          style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
        >
          <legend>Disabled fieldset</legend>
          <au-radio-group name="fieldset-group" label="Fieldset group" value="b">
            ${plans()}
          </au-radio-group>
        </fieldset>
        <div style="display: flex; gap: 0.75rem;">
          <au-button type="submit">Submit</au-button>
          <au-button type="reset" variant="outline">Reset</au-button>
        </div>
        <output aria-live="polite"></output>
      </form>
    `;
  },
};
