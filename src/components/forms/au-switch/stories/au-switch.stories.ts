import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-switch.stories.scss';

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
    <div class="switch-story-stage">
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

export const Variants: Story = {
  render: () => html`
    <div class="switch-story-grid">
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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="switch-usage__heading">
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
    <main class="switch-usage">
      <header class="switch-usage__intro">
        <p class="switch-usage__eyebrow">FORMS / SWITCH</p>
        <h1>Using switches</h1>
        <p>
          A switch turns a setting on or off at once. It wraps a native checkbox with
          <code>role="switch"</code>, so Space, the label click and the <code>change</code> event
          behave like the platform, and its value is submitted only while it is on.
        </p>
      </header>

      <section class="switch-usage__section" data-section="states">
        ${usageHeading(
          '01 / STATES',
          'On, off, disabled and invalid',
          html`<code>checked</code> is the on state; the thumb sits at the inline end.
            <code>disabled</code> blocks interaction and removes the value from the form.
            <code>required</code> keeps the form invalid until the switch is on, and
            <code>error</code> marks it invalid with a linked message.`,
        )}
        <div class="switch-usage__grid">
          <article class="switch-usage__sample">
            <au-switch label="Dark mode" checked></au-switch>
            <code>checked</code>
          </article>
          <article class="switch-usage__sample">
            <au-switch label="Auto-save" disabled></au-switch>
            <code>disabled</code>
          </article>
          <article class="switch-usage__sample">
            <au-switch label="Share analytics" required></au-switch>
            <code>required</code>
          </article>
          <article class="switch-usage__sample">
            <au-switch label="Two-factor sign-in" error="This setting must be on."></au-switch>
            <code>${`error="This setting must be on."`}</code>
          </article>
        </div>
      </section>

      <section class="switch-usage__section" data-section="content">
        ${usageHeading(
          '02 / LABEL AND HINT',
          'Naming the switch',
          html`<code>label</code> sets the text and <code>hint</code> adds helper text linked to the
            control. The default slot takes rich label content and replaces <code>label</code>.`,
        )}
        <div class="switch-usage__grid">
          <article class="switch-usage__sample">
            <au-switch label="Push alerts" hint="Sent to this device only."></au-switch>
            <code>${`hint="Sent to this device only."`}</code>
          </article>
          <article class="switch-usage__sample">
            <au-switch><strong>Slotted</strong> rich label</au-switch>
            <code>default slot</code>
          </article>
        </div>
      </section>

      <section class="switch-usage__section" data-section="rtl">
        ${usageHeading(
          '03 / RIGHT TO LEFT',
          'Direction',
          html`The track and thumb follow the writing direction: with <code>dir="rtl"</code> the on
            position moves to the inline end on the left.`,
        )}
        <div id="switch-rtl" class="switch-usage__grid">
          <article class="switch-usage__sample" dir="ltr">
            <au-switch label="LTR off"></au-switch>
            <au-switch label="LTR on" checked></au-switch>
            <code>dir="ltr"</code>
          </article>
          <article class="switch-usage__sample" dir="rtl">
            <au-switch label="RTL off"></au-switch>
            <au-switch label="RTL on" checked></au-switch>
            <code>dir="rtl"</code>
          </article>
        </div>
      </section>

      <section class="switch-usage__section" data-section="form">
        ${usageHeading(
          '04 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> and <code>value</code> are submitted only while the switch is on;
            <code>on</code> is the default value. A form reset restores the initial state, and a
            disabled switch, or one inside a disabled <code>&lt;fieldset&gt;</code>, is not
            submitted.`,
        )}
        <form
          id="switch-form"
          class="switch-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-switch name="alerts" value="yes" label="Enable alerts" checked required></au-switch>
          <au-switch name="digest" label="Weekly digest"></au-switch>
          <au-switch name="plain" label="Default value" checked></au-switch>
          <au-switch name="disabled-switch" label="Disabled switch" checked disabled></au-switch>
          <fieldset id="switch-disabled-fieldset" class="switch-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-switch name="fieldset-switch" label="Fieldset switch" checked></au-switch>
          </fieldset>
          <div class="switch-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>
    </main>
  `,
};
