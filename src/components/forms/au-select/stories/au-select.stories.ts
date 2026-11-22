import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface SelectStoryArgs {
  label: string;
  size: 'small' | 'medium' | 'large';
  required: boolean;
  hint: string;
}

const meta = {
  title: 'Forms/Select',
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    required: { control: 'boolean' },
    label: { control: 'text' },
    hint: { control: 'text' },
  },
  args: {
    label: 'Country',
    size: 'medium',
    required: false,
    hint: '',
  },
  render: (args: SelectStoryArgs) => html`
    <div id="select-playground" style="max-width: 28rem; padding: 2rem;">
      <au-select
        name="country"
        label=${args.label}
        size=${args.size}
        hint=${args.hint}
        ?required=${args.required}
      >
        <option value="">Choose…</option>
        <option value="de">Germany</option>
        <option value="fr" disabled>France</option>
        <optgroup label="Other">
          <option>Italy</option>
        </optgroup>
      </au-select>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated select. It wraps a native select, reads its options from light-DOM option and optgroup children, keeps the native input event and forwards one change event from the host.',
      },
    },
  },
} satisfies Meta<SelectStoryArgs>;

export default meta;
type Story = StoryObj<SelectStoryArgs>;

export const Playground: Story = {};

export const States: Story = {
  render: () => html`
    <div id="select-states" style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
      <au-select label="Default">
        <option value="">Choose…</option>
        <option value="de">Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <au-select label="With hint" hint="Used for shipping estimates.">
        <option value="">Choose…</option>
        <option value="de">Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <au-select label="Required" required>
        <option value="">Choose…</option>
        <option value="de">Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <au-select label="Disabled" disabled>
        <option value="de" selected>Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <au-select label="Invalid" error="Choose a country.">
        <option value="">Choose…</option>
        <option value="de">Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <au-select label="Small" size="small">
        <option value="de">Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <au-select label="Large" size="large">
        <option value="de">Germany</option>
        <option value="it">Italy</option>
      </au-select>
      <div id="select-rtl" dir="rtl">
        <au-select label="Right to left">
          <option value="de">Germany</option>
          <option value="it">Italy</option>
        </au-select>
      </div>
      <div id="select-ltr" dir="ltr">
        <au-select label="Left to right">
          <option value="de">Germany</option>
          <option value="it">Italy</option>
        </au-select>
      </div>
    </div>
  `,
};

export const OptionGroups: Story = {
  name: 'Option Groups',
  render: () => html`
    <div id="select-groups" style="max-width: 28rem; padding: 2rem;">
      <au-select label="Country" name="country">
        <option value="">Choose…</option>
        <optgroup label="Europe">
          <option value="de">Germany</option>
          <option value="fr">France</option>
        </optgroup>
        <optgroup label="Asia">
          <option value="jp">Japan</option>
          <option value="kr">South Korea</option>
        </optgroup>
      </au-select>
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
        id="select-form"
        @submit=${handleSubmit}
        @reset=${handleReset}
        style="display: grid; gap: 1rem; max-width: 28rem; padding: 2rem;"
      >
        <au-select name="country" label="Country" hint="Try choosing, then reset the form.">
          <option value="">Choose…</option>
          <option value="de" selected>Germany</option>
          <option value="fr" disabled>France</option>
          <optgroup label="Other">
            <option>Italy</option>
          </optgroup>
        </au-select>
        <au-select name="region" label="Region">
          <option value="">Choose…</option>
          <option value="north">North</option>
          <option value="south">South</option>
        </au-select>
        <au-select name="disabled-country" label="Disabled country" disabled>
          <option value="de" selected>Germany</option>
          <option value="it">Italy</option>
        </au-select>
        <fieldset
          id="select-disabled-fieldset"
          disabled
          style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
        >
          <legend>Disabled fieldset</legend>
          <au-select name="fieldset-country" label="Fieldset country">
            <option value="de" selected>Germany</option>
            <option value="it">Italy</option>
          </au-select>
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
