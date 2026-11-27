import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-select.stories.scss';

interface SelectStoryArgs {
  label: string;
  size: 'small' | 'medium' | 'large';
  required: boolean;
  hint: string;
}

const SELECT_SIZES = ['small', 'medium', 'large'] as const;

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const meta = {
  title: 'Forms/Select',
  argTypes: {
    size: { control: 'inline-radio', options: SELECT_SIZES },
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
    <div id="select-playground" class="select-story-stage">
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

export const Variants: Story = {
  render: () => html`
    <div id="select-variants" class="select-story-grid">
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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="select-usage__heading">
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
    <main class="select-usage">
      <header class="select-usage__intro">
        <p class="select-usage__eyebrow">FORMS / SELECT</p>
        <h1>Using selects</h1>
        <p>
          A select picks one option from a list. It wraps a native <code>&lt;select&gt;</code> and
          reads its options from <code>&lt;option&gt;</code> and
          <code>&lt;optgroup&gt;</code> children, so the picker, keyboard search and the
          <code>input</code> event behave like the platform. The host forwards one
          <code>change</code> event.
        </p>
      </header>

      <section class="select-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code>, <code>medium</code> (default) or
            <code>large</code>.`,
        )}
        <div class="select-usage__grid">
          ${SELECT_SIZES.map(
            (size) => html`
              <article class="select-usage__sample">
                <au-select label=${`${capitalize(size)} picker`} size=${size}>
                  <option value="s">Spring</option>
                  <option value="a">Autumn</option>
                </au-select>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="select-usage__section" data-section="states">
        ${usageHeading(
          '02 / STATES',
          'Hint, required, disabled and invalid',
          html`<code>hint</code> adds helper text and <code>required</code> blocks an empty submit.
            <code>disabled</code> uses native behavior and removes the value from the form.
            <code>error</code> marks the field invalid and links the message to the control.`,
        )}
        <div class="select-usage__grid">
          <article class="select-usage__sample">
            <au-select label="Delivery zone" hint="Used for shipping estimates.">
              <option value="">Choose…</option>
              <option value="n">North</option>
              <option value="s">South</option>
            </au-select>
            <code>${`hint="Used for shipping estimates."`}</code>
          </article>
          <article class="select-usage__sample">
            <au-select label="Billing cycle" required>
              <option value="">Choose…</option>
              <option value="m">Monthly</option>
              <option value="y">Yearly</option>
            </au-select>
            <code>required</code>
          </article>
          <article class="select-usage__sample">
            <au-select label="Locked plan" disabled>
              <option value="pro" selected>Pro</option>
              <option value="team">Team</option>
            </au-select>
            <code>disabled</code>
          </article>
          <article class="select-usage__sample">
            <au-select label="Time slot" error="Choose a time slot.">
              <option value="">Choose…</option>
              <option value="am">Morning</option>
              <option value="pm">Afternoon</option>
            </au-select>
            <code>${`error="Choose a time slot."`}</code>
          </article>
        </div>
      </section>

      <section class="select-usage__section" data-section="groups">
        ${usageHeading(
          '03 / OPTION GROUPS',
          'Grouped options',
          html`Wrap related options in <code>&lt;optgroup label="..."&gt;</code>. The group label
            heads its options in the list; each option is exposed once to assistive technology.`,
        )}
        <div id="select-groups" class="select-usage__grid">
          <article class="select-usage__sample">
            <au-select label="Destination" name="destination">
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
            <code>${`<optgroup label="Europe">`}</code>
          </article>
        </div>
      </section>

      <section class="select-usage__section" data-section="direction">
        ${usageHeading(
          '04 / RIGHT TO LEFT',
          'Direction',
          html`The chevron follows the writing direction: with <code>dir="rtl"</code> it moves to
            the left side of the control.`,
        )}
        <div class="select-usage__grid">
          <article class="select-usage__sample" dir="rtl">
            <au-select label="Reading order RTL">
              <option value="a">First</option>
              <option value="b">Second</option>
            </au-select>
            <code>dir="rtl"</code>
          </article>
          <article class="select-usage__sample" dir="ltr">
            <au-select label="Reading order LTR">
              <option value="a">First</option>
              <option value="b">Second</option>
            </au-select>
            <code>dir="ltr"</code>
          </article>
        </div>
      </section>

      <section class="select-usage__section" data-section="form">
        ${usageHeading(
          '05 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the chosen value with the owning form, and a
            <code>selected</code> option is what a form reset restores. A disabled select, or one
            inside a disabled <code>&lt;fieldset&gt;</code>, is not submitted.`,
        )}
        <form
          id="select-form"
          class="select-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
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
          <fieldset id="select-disabled-fieldset" class="select-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-select name="fieldset-country" label="Fieldset country">
              <option value="de" selected>Germany</option>
              <option value="it">Italy</option>
            </au-select>
          </fieldset>
          <div class="select-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>
    </main>
  `,
};
