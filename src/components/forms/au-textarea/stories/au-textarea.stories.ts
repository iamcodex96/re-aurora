import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-textarea.stories.scss';

interface TextareaStoryArgs {
  label: string;
  size: 'small' | 'medium' | 'large';
  placeholder: string;
  rows: number;
  resize: 'none' | 'vertical' | 'horizontal' | 'both';
  required: boolean;
  hint: string;
}

const TEXTAREA_SIZES = ['small', 'medium', 'large'] as const;
const TEXTAREA_RESIZE = ['none', 'vertical', 'horizontal', 'both'] as const;

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const meta = {
  title: 'Forms/Textarea',
  argTypes: {
    size: { control: 'inline-radio', options: TEXTAREA_SIZES },
    resize: { control: 'inline-radio', options: TEXTAREA_RESIZE },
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
    <div class="textarea-story-stage">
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

export const Variants: Story = {
  render: () => html`
    <div class="textarea-story-grid">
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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="textarea-usage__heading">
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
    <main class="textarea-usage">
      <header class="textarea-usage__intro">
        <p class="textarea-usage__eyebrow">FORMS / TEXTAREA</p>
        <h1>Using textareas</h1>
        <p>
          A textarea collects multi-line text. It wraps a native <code>&lt;textarea&gt;</code>, so
          typing, line breaks and the <code>input</code> and <code>change</code> events behave like
          the platform, and it submits with the form that owns it. Always give it a
          <code>label</code>.
        </p>
      </header>

      <section class="textarea-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code>, <code>medium</code> (default) or
            <code>large</code>.`,
        )}
        <div class="textarea-usage__grid">
          ${TEXTAREA_SIZES.map(
            (size) => html`
              <article class="textarea-usage__sample">
                <au-textarea
                  label=${`${capitalize(size)} note`}
                  size=${size}
                  placeholder="Enter some text"
                ></au-textarea>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="textarea-usage__section" data-section="rows">
        ${usageHeading(
          '02 / ROWS',
          'Visible lines',
          html`<code>rows</code> sets how many lines the control shows before it scrolls.`,
        )}
        <div class="textarea-usage__grid">
          ${[2, 5].map(
            (rows) => html`
              <article class="textarea-usage__sample">
                <au-textarea
                  label=${`${rows} rows`}
                  rows=${rows}
                  placeholder="Enter some text"
                ></au-textarea>
                <code>${`rows="${rows}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="textarea-usage__section" data-section="resize">
        ${usageHeading(
          '03 / RESIZE',
          'Resize handle',
          html`<code>resize</code> controls the drag handle: <code>none</code>,
            <code>vertical</code> (default), <code>horizontal</code> or <code>both</code>.`,
        )}
        <div id="textarea-resize" class="textarea-usage__grid">
          <article class="textarea-usage__sample">
            <au-textarea label="Resize none" resize="none" value="Fixed size"></au-textarea>
            <code>resize="none"</code>
          </article>
          <article class="textarea-usage__sample">
            <au-textarea label="Resize vertical (default)" value="Grows vertically"></au-textarea>
            <code>resize="vertical"</code>
          </article>
          <article class="textarea-usage__sample">
            <au-textarea
              label="Resize horizontal"
              resize="horizontal"
              value="Grows sideways"
            ></au-textarea>
            <code>resize="horizontal"</code>
          </article>
          <article class="textarea-usage__sample">
            <au-textarea
              label="Resize both"
              resize="both"
              rows="5"
              value="Grows both ways"
            ></au-textarea>
            <code>resize="both"</code>
          </article>
        </div>
      </section>

      <section class="textarea-usage__section" data-section="states">
        ${usageHeading(
          '04 / STATES',
          'Hint, required, read only and invalid',
          html`<code>hint</code> adds helper text and <code>required</code> blocks an empty submit.
            <code>readonly</code> and <code>disabled</code> use native behavior.
            <code>error</code> marks the field invalid and links the message to the control.`,
        )}
        <div class="textarea-usage__grid">
          <article class="textarea-usage__sample">
            <au-textarea
              label="Bug report"
              hint="Describe the problem in a few sentences."
              placeholder="What happened?"
            ></au-textarea>
            <code>${`hint="Describe the problem in a few sentences."`}</code>
          </article>
          <article class="textarea-usage__sample">
            <au-textarea label="Release notes" value="Frozen text" readonly></au-textarea>
            <code>readonly</code>
          </article>
          <article class="textarea-usage__sample">
            <au-textarea
              label="Summary"
              value="Too short"
              error="Enter at least 20 characters."
            ></au-textarea>
            <code>${`error="Enter at least 20 characters."`}</code>
          </article>
        </div>
      </section>

      <section class="textarea-usage__section" data-section="form">
        ${usageHeading(
          '05 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the value with the owning form.
            <code>default-value</code> is what a form reset restores. A <code>readonly</code> value
            is submitted; a <code>disabled</code> value, or one inside a disabled
            <code>&lt;fieldset&gt;</code>, is not.`,
        )}
        <form
          id="textarea-form"
          class="textarea-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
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
          <fieldset id="textarea-disabled-fieldset" class="textarea-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-textarea
              name="fieldset-note"
              label="Fieldset-disabled note"
              value="Exclude me too"
            ></au-textarea>
          </fieldset>
          <div class="textarea-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>
    </main>
  `,
};
