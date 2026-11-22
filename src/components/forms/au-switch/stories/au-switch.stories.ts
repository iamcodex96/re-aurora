import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface SwitchStoryArgs {
  label: string;
  hint: string;
  checked: boolean;
  required: boolean;
  disabled: boolean;
}

const meta = {
  title: 'Forms/Switch',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    checked: { control: 'boolean' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Enable notifications',
    hint: '',
    checked: false,
    required: false,
    disabled: false,
  },
  render: (args: SwitchStoryArgs) => html`
    <div style="max-width: 28rem; padding: 2rem;">
      <au-switch
        label=${args.label}
        hint=${args.hint}
        ?checked=${args.checked}
        ?required=${args.required}
        ?disabled=${args.disabled}
      ></au-switch>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated switch. It wraps a native checkbox with role="switch", exposes its state natively and submits its value only while on.',
      },
    },
  },
} satisfies Meta<SwitchStoryArgs>;

export default meta;
type Story = StoryObj<SwitchStoryArgs>;

export const Playground: Story = {};

export const States: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.25rem; max-width: 28rem; padding: 2rem;">
      <au-switch label="Default"></au-switch>
      <au-switch label="With hint" hint="You can change this later."></au-switch>
      <au-switch label="Required" required></au-switch>
      <au-switch label="Disabled" disabled></au-switch>
      <au-switch label="Disabled on" checked disabled></au-switch>
      <au-switch label="Invalid" error="This setting must be on."></au-switch>
      <au-switch label="On" checked></au-switch>
      <au-switch><strong>Slotted</strong> rich label</au-switch>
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
        id="switch-form"
        @submit=${handleSubmit}
        @reset=${handleReset}
        style="display: grid; gap: 1rem; max-width: 28rem; padding: 2rem;"
      >
        <au-switch name="alerts" value="yes" label="Enable alerts" checked required></au-switch>
        <au-switch name="digest" label="Weekly digest"></au-switch>
        <au-switch name="plain" label="Default value" checked></au-switch>
        <au-switch name="disabled-switch" label="Disabled switch" checked disabled></au-switch>
        <fieldset
          id="switch-disabled-fieldset"
          disabled
          style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
        >
          <legend>Disabled fieldset</legend>
          <au-switch name="fieldset-switch" label="Fieldset switch" checked></au-switch>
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

export const RTL: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
      <div dir="ltr" style="display: grid; gap: 0.75rem;">
        <au-switch label="LTR off"></au-switch>
        <au-switch label="LTR on" checked></au-switch>
      </div>
      <div dir="rtl" style="display: grid; gap: 0.75rem;">
        <au-switch label="RTL off"></au-switch>
        <au-switch label="RTL on" checked></au-switch>
      </div>
    </div>
  `,
};
