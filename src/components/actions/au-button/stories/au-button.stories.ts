import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ButtonStoryArgs {
  label: string;
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size: 'small' | 'medium' | 'large';
  disabled: boolean;
  loading: boolean;
}

const meta = {
  title: 'Actions/Button',
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'danger'],
    },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    label: 'Save changes',
    variant: 'primary',
    size: 'medium',
    disabled: false,
    loading: false,
  },
  render: (args: ButtonStoryArgs) => html`
    <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; padding: 2rem;">
      <au-button
        variant=${args.variant}
        size=${args.size}
        ?disabled=${args.disabled}
        ?loading=${args.loading}
      >
        ${args.label}
      </au-button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A native button with explicit variants, safe defaults, component-owned loading state, and themeable CSS custom properties. Use the theme toolbar to compare appearances.',
      },
    },
  },
} satisfies Meta<ButtonStoryArgs>;

export default meta;
type Story = StoryObj<ButtonStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 2rem;">
      <au-button variant="primary">Primary</au-button>
      <au-button variant="secondary">Secondary</au-button>
      <au-button variant="outline">Outline</au-button>
      <au-button variant="ghost">Ghost</au-button>
      <au-button variant="danger">Danger</au-button>
    </div>
  `,
};

export const States: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 2rem;">
      <au-button>Available</au-button>
      <au-button disabled>Disabled</au-button>
      <au-button loading>Saving changes</au-button>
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
        ([key, value]) => `${key}=${String(value)}`,
      );
      log(form, `submit: ${entries.join('&')}`);
    };

    const handleReset = (event: Event): void => {
      log(event.currentTarget as HTMLFormElement, 'reset');
    };

    return html`
      <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
        <form
          id="button-main-form"
          @submit=${handleSubmit}
          @reset=${handleReset}
          style="display: grid; gap: 1rem;"
        >
          <au-input
            name="email"
            type="email"
            label="Email address"
            default-value="person@example.com"
            autocomplete="email"
            required
          ></au-input>
          <fieldset
            id="button-disabled-fieldset"
            disabled
            style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
          >
            <legend>Disabled fieldset</legend>
            <au-button type="submit" variant="secondary">Submit from disabled fieldset</au-button>
          </fieldset>
          <div style="display: flex; gap: 0.75rem;">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
        <form id="button-external-form" @submit=${handleSubmit} @reset=${handleReset}>
          <p style="margin: 0 0 0.5rem;">External form: the button below lives outside it.</p>
          <output aria-live="polite"></output>
        </form>
        <div>
          <au-button type="submit" form="button-external-form" variant="ghost">
            Submit external form
          </au-button>
        </div>
      </div>
    `;
  },
};
