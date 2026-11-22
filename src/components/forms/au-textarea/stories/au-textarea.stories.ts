import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface TextareaStoryArgs {
  label: string;
  size: 'small' | 'medium' | 'large';
  placeholder: string;
  rows: number;
  resize: 'none' | 'vertical' | 'horizontal' | 'both';
  required: boolean;
  hint: string;
}

const meta = {
  title: 'Forms/Textarea',
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    resize: { control: 'inline-radio', options: ['none', 'vertical', 'horizontal', 'both'] },
    rows: { control: 'number' },
    required: { control: 'boolean' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
  },
  args: {
    label: 'Message',
    size: 'medium',
    placeholder: 'Write your message',
    rows: 3,
    resize: 'vertical',
    required: true,
    hint: 'Plain text only.',
  },
  render: (args: TextareaStoryArgs) => html`
    <div style="max-width: 28rem; padding: 2rem;">
      <au-textarea
        label=${args.label}
        size=${args.size}
        placeholder=${args.placeholder}
        rows=${args.rows}
        resize=${args.resize}
        hint=${args.hint}
        ?required=${args.required}
      ></au-textarea>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated multi-line text control. It wraps a native textarea, keeps native input/change events, and participates in browser form submission and constraint validation.',
      },
    },
  },
} satisfies Meta<TextareaStoryArgs>;

export default meta;
type Story = StoryObj<TextareaStoryArgs>;

export const Playground: Story = {};

export const States: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
      <au-textarea label="Default" placeholder="Enter some text"></au-textarea>
      <au-textarea
        label="With hint"
        hint="Describe the problem in a few sentences."
        placeholder="What happened?"
      ></au-textarea>
      <au-textarea label="Required" required placeholder="Required text"></au-textarea>
      <au-textarea label="Disabled" value="Not editable" disabled></au-textarea>
      <au-textarea label="Read only" value="Read-only value" readonly></au-textarea>
      <au-textarea
        label="Invalid"
        value="Too short"
        error="Enter at least 20 characters."
      ></au-textarea>
      <au-textarea label="Small" size="small" placeholder="Small control"></au-textarea>
      <au-textarea label="Large" size="large" placeholder="Large control"></au-textarea>
    </div>
  `,
};

export const Resize: Story = {
  render: () => html`
    <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
      <au-textarea label="Resize none" resize="none" value="Fixed size"></au-textarea>
      <au-textarea label="Resize vertical (default)" value="Grows vertically"></au-textarea>
      <au-textarea
        label="Resize horizontal"
        resize="horizontal"
        value="Grows sideways"
      ></au-textarea>
      <au-textarea label="Resize both" resize="both" rows="5" value="Grows both ways"></au-textarea>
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
        id="textarea-form"
        @submit=${handleSubmit}
        @reset=${handleReset}
        style="display: grid; gap: 1rem; max-width: 28rem; padding: 2rem;"
      >
        <au-textarea
          name="message"
          label="Message"
          default-value="Hello"
          required
          hint="Try editing the value, then reset the form."
        ></au-textarea>
        <au-textarea name="readonly-note" label="Read-only note" value="Keep me" readonly>
        </au-textarea>
        <au-textarea
          name="disabled-note"
          label="Disabled note"
          value="Exclude me"
          disabled
        ></au-textarea>
        <fieldset
          id="textarea-disabled-fieldset"
          disabled
          style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
        >
          <legend>Disabled fieldset</legend>
          <au-textarea
            name="fieldset-note"
            label="Fieldset-disabled note"
            value="Exclude me too"
          ></au-textarea>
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
