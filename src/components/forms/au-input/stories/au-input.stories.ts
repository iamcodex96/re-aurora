import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface InputStoryArgs {
  label: string;
  type: string;
  size: 'small' | 'medium' | 'large';
  placeholder: string;
  required: boolean;
  hint: string;
}

const meta = {
  title: 'Forms/Input',
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'search', 'tel', 'url'],
    },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    required: { control: 'boolean' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
  },
  args: {
    label: 'Email address',
    type: 'email',
    size: 'medium',
    placeholder: 'you@example.com',
    required: true,
    hint: 'We will only use this to contact you.',
  },
  render: (args: InputStoryArgs) => html`
    <div style="max-width: 28rem; padding: 2rem;">
      <au-input
        label=${args.label}
        type=${args.type}
        size=${args.size}
        placeholder=${args.placeholder}
        hint=${args.hint}
        ?required=${args.required}
        autocomplete="email"
      ></au-input>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated text-entry control. It wraps a native input, keeps native input/change events, and participates in browser form submission and constraint validation.',
      },
    },
  },
} satisfies Meta<InputStoryArgs>;

export default meta;
type Story = StoryObj<InputStoryArgs>;

export const Playground: Story = {};

export const States: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
      <au-input label="Default" placeholder="Enter a value"></au-input>
      <au-input label="Price" type="number" value="49.99" min="0">
        <span slot="prefix">$</span>
        <span slot="suffix">USD</span>
      </au-input>
      <au-input label="Disabled" value="Not editable" disabled></au-input>
      <au-input label="Read only" value="Read-only value" readonly></au-input>
      <au-input label="With hint" hint="Use at least 8 characters." type="password"></au-input>
      <au-input
        label="Invalid"
        value="not-an-email"
        type="email"
        error="Enter a valid email address."
      ></au-input>
      <au-input label="Small" size="small" placeholder="Small control"></au-input>
      <au-input label="Large" size="large" placeholder="Large control"></au-input>
    </div>
  `,
};

export const FormAssociated: Story = {
  render: () => {
    const handleSubmit = (event: Event): void => {
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const value = new FormData(form).get('email');
      const output = form.querySelector('output');
      if (output) output.textContent = String(value ?? 'No value submitted');
    };

    return html`
      <form
        @submit=${handleSubmit}
        style="display: grid; gap: 1rem; max-width: 28rem; padding: 2rem;"
      >
        <au-input
          name="email"
          type="email"
          label="Email address"
          default-value="person@example.com"
          autocomplete="email"
          required
          hint="Try editing the value, then reset the form."
        ></au-input>
        <au-input name="readonly-note" label="Read-only value" value="Keep me" readonly></au-input>
        <au-input
          name="disabled-note"
          label="Disabled value"
          value="Exclude me"
          disabled
        ></au-input>
        <fieldset
          disabled
          style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
        >
          <legend>Disabled fieldset</legend>
          <au-input
            name="fieldset-note"
            label="Fieldset-disabled value"
            value="Exclude me too"
          ></au-input>
        </fieldset>
        <div style="display: flex; gap: 0.75rem;">
          <button type="submit">Submit</button>
          <button type="reset">Reset</button>
        </div>
        <output aria-live="polite"></output>
      </form>
    `;
  },
};
