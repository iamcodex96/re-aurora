import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-input.stories.scss';

interface InputStoryArgs {
  label: string;
  type: string;
  size: 'small' | 'medium' | 'large';
  placeholder: string;
  required: boolean;
  hint: string;
}

const INPUT_SIZES = ['small', 'medium', 'large'] as const;
const INPUT_TYPES = ['text', 'email', 'password', 'number', 'search', 'tel', 'url'];

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const meta = {
  title: 'Forms/Input',
  argTypes: {
    type: { control: 'select', options: INPUT_TYPES },
    size: { control: 'inline-radio', options: INPUT_SIZES },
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
    <div class="input-story-stage">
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

export const Variants: Story = {
  render: () => html`
    <div class="input-story-grid">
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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="input-usage__heading">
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
    <main class="input-usage">
      <header class="input-usage__intro">
        <p class="input-usage__eyebrow">FORMS / INPUT</p>
        <h1>Using inputs</h1>
        <p>
          An input collects a single line of text. It wraps a native <code>&lt;input&gt;</code>, so
          typing, autofill and the <code>input</code> and <code>change</code> events behave like the
          platform, and it submits with the form that owns it. Always give it a <code>label</code>.
        </p>
      </header>

      <section class="input-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code>, <code>medium</code> (default) or
            <code>large</code>.`,
        )}
        <div class="input-usage__grid">
          ${INPUT_SIZES.map(
            (size) => html`
              <article class="input-usage__sample">
                <au-input
                  label=${`${capitalize(size)} field`}
                  size=${size}
                  placeholder="Enter a value"
                ></au-input>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="input-usage__section" data-section="states">
        ${usageHeading(
          '02 / STATES',
          'Hint, disabled, read only and invalid',
          html`<code>hint</code> adds helper text. <code>disabled</code> and
            <code>readonly</code> use native behavior, and a disabled field is left out of the form
            data. <code>error</code> marks the field invalid and links the message to the control.`,
        )}
        <div class="input-usage__grid">
          <article class="input-usage__sample">
            <au-input
              label="Display name"
              hint="Shown on your public profile."
              placeholder="Ada"
            ></au-input>
            <code>${`hint="Shown on your public profile."`}</code>
          </article>
          <article class="input-usage__sample">
            <au-input label="Account ID" value="AU-2041" readonly></au-input>
            <code>readonly</code>
          </article>
          <article class="input-usage__sample">
            <au-input label="Region" value="Not editable" disabled></au-input>
            <code>disabled</code>
          </article>
          <article class="input-usage__sample">
            <au-input
              label="Contact email"
              type="email"
              value="not-an-email"
              error="Enter a valid email address."
            ></au-input>
            <code>${`error="Enter a valid email address."`}</code>
          </article>
        </div>
      </section>

      <section class="input-usage__section" data-section="adornments">
        ${usageHeading(
          '03 / PREFIX AND SUFFIX',
          'Slotted adornments',
          html`Slot content into <code>prefix</code> and <code>suffix</code> for units, currency or
            icons.`,
        )}
        <div class="input-usage__grid">
          <article class="input-usage__sample">
            <au-input label="Amount" type="number" value="49.99" min="0">
              <span slot="prefix">$</span>
              <span slot="suffix">USD</span>
            </au-input>
            <code>${`slot="prefix"`}</code>
            <code>${`slot="suffix"`}</code>
          </article>
        </div>
      </section>

      <section class="input-usage__section" data-section="form">
        ${usageHeading(
          '04 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the value with the owning form.
            <code>default-value</code> is what a form reset restores. A <code>readonly</code> value
            is submitted; a <code>disabled</code> value, or one inside a disabled
            <code>&lt;fieldset&gt;</code>, is not. Try editing the value, then reset the form.`,
        )}
        <form
          id="input-form"
          class="input-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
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
          <au-input
            name="readonly-note"
            label="Read-only value"
            value="Keep me"
            readonly
          ></au-input>
          <au-input
            name="disabled-note"
            label="Disabled value"
            value="Exclude me"
            disabled
          ></au-input>
          <fieldset id="input-disabled-fieldset" class="input-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-input
              name="fieldset-note"
              label="Fieldset-disabled value"
              value="Exclude me too"
            ></au-input>
          </fieldset>
          <div class="input-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>
    </main>
  `,
};
