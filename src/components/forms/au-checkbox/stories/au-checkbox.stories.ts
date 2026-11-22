import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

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
    <div style="max-width: 28rem; padding: 2rem;">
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

export const States: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.25rem; max-width: 28rem; padding: 2rem;">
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

export const FormAssociated: Story = {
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
        id="checkbox-form"
        @submit=${handleSubmit}
        @reset=${handleReset}
        style="display: grid; gap: 1rem; max-width: 28rem; padding: 2rem;"
      >
        <au-checkbox name="terms" value="yes" label="Accept terms" checked required></au-checkbox>
        <au-checkbox name="news" label="Newsletter"></au-checkbox>
        <au-checkbox name="plain" label="Default value" checked></au-checkbox>
        <au-checkbox name="disabled-box" label="Disabled box" checked disabled></au-checkbox>
        <fieldset
          id="checkbox-disabled-fieldset"
          disabled
          style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
        >
          <legend>Disabled fieldset</legend>
          <au-checkbox name="fieldset-box" label="Fieldset box" checked></au-checkbox>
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
