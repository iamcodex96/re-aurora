import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-number-input.stories.scss';

interface NumberInputStoryArgs {
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  size: 'small' | 'medium' | 'large';
  disabled: boolean;
  readonly: boolean;
}

const meta = {
  title: 'Forms/Number Input',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    value: { control: 'number' },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
  },
  args: {
    label: 'Quantity',
    hint: '',
    min: 0,
    max: 10,
    step: 1,
    value: 2,
    size: 'medium',
    disabled: false,
    readonly: false,
  },
  render: (args: NumberInputStoryArgs) => html`
    <div class="number-input-story-stage">
      <au-number-input
        name="quantity"
        label=${args.label}
        hint=${args.hint}
        min=${args.min}
        max=${args.max}
        step=${args.step}
        .value=${String(args.value)}
        size=${args.size}
        ?disabled=${args.disabled}
        ?readonly=${args.readonly}
      ></au-number-input>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated number field on a native input type number, with visible, named stepper buttons that are not extra tab stops. The native input keeps the spinbutton role, typing and the arrow keys; the steppers add touch-sized targets and the input and change events that native stepping never dispatches.',
      },
    },
  },
} satisfies Meta<NumberInputStoryArgs>;

export default meta;
type Story = StoryObj<NumberInputStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="number-input-story-grid">
      <au-number-input
        data-variant="default"
        label="Default"
        min="0"
        max="10"
        value="3"
      ></au-number-input>
      <au-number-input
        data-variant="small"
        label="Small"
        size="small"
        min="0"
        max="10"
        value="3"
      ></au-number-input>
      <au-number-input
        data-variant="large"
        label="Large"
        size="large"
        min="0"
        max="10"
        value="3"
      ></au-number-input>
      <au-number-input
        data-variant="limit"
        label="At its maximum"
        min="0"
        max="10"
        value="10"
      ></au-number-input>
      <au-number-input
        data-variant="hint"
        label="With hint"
        hint="Up to ten per order."
        min="0"
        max="10"
        value="4"
      ></au-number-input>
      <au-number-input
        data-variant="disabled"
        label="Disabled"
        min="0"
        max="10"
        value="5"
        disabled
      ></au-number-input>
      <au-number-input
        data-variant="readonly"
        label="Read only"
        min="0"
        max="10"
        value="6"
        readonly
      ></au-number-input>
      <au-number-input
        data-variant="invalid"
        label="Invalid"
        min="0"
        max="10"
        value="9"
        error="Only 8 are in stock."
      ></au-number-input>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="number-input-usage__heading">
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
    <main class="number-input-usage">
      <header class="number-input-usage__intro">
        <p class="number-input-usage__eyebrow">FORMS / NUMBER INPUT</p>
        <h1>Using number inputs</h1>
        <p>
          <code>au-number-input</code> is a number field with visible, named stepper buttons. The
          native <code>input type="number"</code> keeps the <code>spinbutton</code> role, typing,
          the arrow keys and native validation. The two buttons are not tab stops: they are for
          pointer, touch and screen-reader browse mode, and a click dispatches
          <code>input</code> and then <code>change</code>, which native stepping never does. Use
          <code>au-input type="number"</code> when you do not want steppers.
        </p>
      </header>

      <section class="number-input-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Label and value',
          html`<code>value</code> is the native number string, and empty when there is none. Give
            the field a <code>label</code> or an <code>aria-label</code>. An empty field steps from
            <code>0</code>.`,
        )}
        <div class="number-input-usage__grid">
          <article class="number-input-usage__sample">
            <au-number-input label="Quantity" value="2"></au-number-input>
            <code>value="2"</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="Empty" placeholder="0"></au-number-input>
            <code>placeholder="0"</code>
          </article>
        </div>
      </section>

      <section class="number-input-usage__section" data-section="limits">
        ${usageHeading(
          '02 / LIMITS',
          'Minimum and maximum',
          html`<code>min</code> and <code>max</code> clamp the stepper and disable the button that
            would pass the limit, so a click never dispatches an event without a change. Typing
            outside the range is a native <code>rangeUnderflow</code> or
            <code>rangeOverflow</code> failure.`,
        )}
        <div class="number-input-usage__grid">
          <article class="number-input-usage__sample">
            <au-number-input label="At minimum" min="0" max="5" value="0"></au-number-input>
            <code>min="0" value="0"</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="At maximum" min="0" max="5" value="5"></au-number-input>
            <code>max="5" value="5"</code>
          </article>
        </div>
      </section>

      <section class="number-input-usage__section" data-section="step">
        ${usageHeading(
          '03 / STEP',
          'Step size and decimals',
          html`A click moves by <code>step</code>, snapping to the grid counted from
            <code>min</code>. Results are rounded to the decimals of the step, so
            <code>0.1</code> plus <code>0.2</code> is <code>0.3</code>.
            <code>step="any"</code> steps by 1 without snapping.`,
        )}
        <div class="number-input-usage__grid">
          <article class="number-input-usage__sample">
            <au-number-input label="Steps of 5" min="0" max="100" step="5" value="10">
            </au-number-input>
            <code>step="5"</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="Price" min="0" step="0.1" value="0.2"></au-number-input>
            <code>step="0.1"</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="Free" step="any" value="4.5"></au-number-input>
            <code>step="any"</code>
          </article>
        </div>
      </section>

      <section class="number-input-usage__section" data-section="states">
        ${usageHeading(
          '04 / STATES',
          'Hint, required, disabled, read only and invalid',
          html`<code>hint</code> adds helper text. <code>required</code> adds the marker and native
            validation. <code>disabled</code> and <code>readonly</code> disable both steppers; only
            a read-only value is submitted. <code>error</code> marks the field invalid and links the
            message to the input.`,
        )}
        <div class="number-input-usage__grid">
          <article class="number-input-usage__sample">
            <au-number-input
              label="With hint"
              hint="Up to ten per order."
              min="0"
              max="10"
              value="4"
            ></au-number-input>
            <code>${`hint="Up to ten per order."`}</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="Required" required></au-number-input>
            <code>required</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="Disabled" value="5" disabled></au-number-input>
            <code>disabled</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input label="Read only" value="6" readonly></au-number-input>
            <code>readonly</code>
          </article>
          <article class="number-input-usage__sample">
            <au-number-input
              label="Invalid"
              min="0"
              max="10"
              value="9"
              error="Only 8 are in stock."
            ></au-number-input>
            <code>${`error="Only 8 are in stock."`}</code>
          </article>
        </div>
      </section>

      <section class="number-input-usage__section" data-section="localization">
        ${usageHeading(
          '05 / LOCALIZATION',
          'Button names and messages',
          html`The two buttons are named <code>Decrease</code> and <code>Increase</code>. Localize
            them with <code>decrement-label</code> and <code>increment-label</code>, and the
            fallback validation message with <code>invalid-message</code>. The browser localizes the
            native messages. The displayed number follows the native input, not a locale format.`,
        )}
        <div class="number-input-usage__grid">
          <article class="number-input-usage__sample">
            <au-number-input
              label="Menge"
              decrement-label="Verringern"
              increment-label="Erhöhen"
              invalid-message="Bitte eine Zahl angeben."
              min="0"
              max="10"
              value="3"
            ></au-number-input>
            <code>decrement-label="Verringern" increment-label="Erhöhen"</code>
          </article>
        </div>
      </section>

      <section class="number-input-usage__section" data-section="rtl">
        ${usageHeading(
          '06 / RIGHT TO LEFT',
          'Direction',
          html`In a <code>dir="rtl"</code> context the decrement button sits at the inline start,
            which is the right side, and the increment button at the inline end.`,
        )}
        <div class="number-input-usage__grid" dir="rtl">
          <article class="number-input-usage__sample">
            <au-number-input label="Right to left" min="0" max="10" value="3"></au-number-input>
            <code>dir="rtl"</code>
          </article>
        </div>
      </section>

      <section class="number-input-usage__section" data-section="form">
        ${usageHeading(
          '07 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the value. Native validation applies: type
            <code>7</code> into the field with <code>max="5"</code> and the form will not submit.
            Reset restores the initial value and dispatches nothing. A disabled field, or one in a
            disabled <code>&lt;fieldset&gt;</code>, disables its steppers and is not submitted.`,
        )}
        <form
          id="number-input-form"
          class="number-input-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-number-input
            name="qty"
            label="Quantity (0 to 5)"
            min="0"
            max="5"
            value="2"
          ></au-number-input>
          <au-number-input name="off" label="Disabled" value="1" disabled></au-number-input>
          <fieldset
            id="number-input-disabled-fieldset"
            class="number-input-usage__fieldset"
            disabled
          >
            <legend>Disabled fieldset</legend>
            <au-number-input
              name="inside"
              label="In a fieldset"
              min="0"
              max="10"
              value="3"
            ></au-number-input>
          </fieldset>
          <div class="number-input-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>

      <section class="number-input-usage__section" data-section="theming">
        ${usageHeading(
          '08 / THEMING',
          'Custom properties',
          html`Every part of the look is a <code>--aurora-number-input-*</code> custom property that
            falls back to the semantic tokens, so all four themes work without extra work. The
            stepper has its own background, color and size.`,
        )}
        <div class="number-input-usage__grid">
          <article class="number-input-usage__sample">
            <au-number-input
              class="number-input-usage__themed"
              label="Custom stepper"
              min="0"
              max="10"
              value="4"
            ></au-number-input>
            <code>--aurora-number-input-stepper-size: 3rem</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
