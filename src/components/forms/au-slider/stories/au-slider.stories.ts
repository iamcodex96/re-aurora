import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-slider.stories.scss';

interface SliderStoryArgs {
  label: string;
  hint: string;
  min: number;
  max: number;
  step: number;
  value: number;
  orientation: 'horizontal' | 'vertical';
  showValue: boolean;
  disabled: boolean;
}

const percent = (value: number): string => `${value} %`;
const level = (value: number): string => (value < 34 ? 'Low' : value < 67 ? 'Medium' : 'High');

const meta = {
  title: 'Forms/Slider',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    value: { control: 'number' },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    showValue: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Volume',
    hint: '',
    min: 0,
    max: 100,
    step: 1,
    value: 50,
    orientation: 'horizontal',
    showValue: true,
    disabled: false,
  },
  render: (args: SliderStoryArgs) => html`
    <div class="slider-story-stage">
      <au-slider
        name="volume"
        label=${args.label}
        hint=${args.hint}
        min=${args.min}
        max=${args.max}
        step=${args.step}
        .value=${args.value}
        orientation=${args.orientation}
        ?show-value=${args.showValue}
        ?disabled=${args.disabled}
      ></au-slider>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated single-value range control on a native input type range, with a visible value readout, optional decorative marks and a vertical orientation. The native input gives the slider role and the keyboard; the component adds the label, hint and error shell, the track fill and form parity.',
      },
    },
  },
} satisfies Meta<SliderStoryArgs>;

export default meta;
type Story = StoryObj<SliderStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="slider-story-grid">
      <au-slider data-variant="default" label="Default" value="40"></au-slider>
      <au-slider data-variant="show-value" label="With readout" value="65" show-value></au-slider>
      <au-slider
        data-variant="value-text"
        label="Opacity"
        value="40"
        show-value
        .formatter=${percent}
      ></au-slider>
      <au-slider
        data-variant="marks"
        label="With marks"
        value="50"
        .marks=${[0, 25, 50, 75, { value: 100, label: 'Max' }]}
      ></au-slider>
      <au-slider
        data-variant="hint"
        label="With hint"
        hint="Applies to every track."
        value="30"
      ></au-slider>
      <au-slider
        data-variant="vertical"
        label="Vertical"
        orientation="vertical"
        value="50"
        show-value
      ></au-slider>
      <au-slider data-variant="disabled" label="Disabled" value="60" disabled></au-slider>
      <au-slider
        data-variant="invalid"
        label="Invalid"
        value="90"
        error="Too loud for a quiet room."
      ></au-slider>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="slider-usage__heading">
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
    <main class="slider-usage">
      <header class="slider-usage__intro">
        <p class="slider-usage__eyebrow">FORMS / SLIDER</p>
        <h1>Using sliders</h1>
        <p>
          <code>au-slider</code> is a themed single-value range control on a native
          <code>input type="range"</code>. The native input gives the <code>slider</code> role, the
          arrow, Page Up, Page Down, Home and End keys and <code>min</code>, <code>max</code> and
          <code>step</code>. The component adds the label, hint and error shell, a track fill,
          localized value text and form-control parity. Give it a <code>label</code> or an
          <code>aria-label</code>. It dispatches the native <code>input</code> and one
          <code>change</code> on user changes only.
        </p>
      </header>

      <section class="slider-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Label, value and readout',
          html`<code>value</code> is a number, sanitized to the range and step. Without a value the
            slider starts at the midpoint. <code>show-value</code> adds a visual readout that
            assistive technology does not read twice.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample">
            <au-slider label="Volume" value="30"></au-slider>
            <code>value="30"</code>
          </article>
          <article class="slider-usage__sample">
            <au-slider label="Brightness" show-value></au-slider>
            <code>show-value</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="value-text">
        ${usageHeading(
          '02 / VALUE TEXT',
          'A formatter for units and words',
          html`The JS-only <code>formatter</code> turns the value into the readout and the input's
            <code>aria-valuetext</code>. Use it for units, percentages and words. Without it the
            browser announces the number.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample">
            <au-slider
              id="slider-percent"
              label="Opacity"
              value="40"
              show-value
              .formatter=${percent}
            ></au-slider>
            <code>formatter = (v) => v + ' %'</code>
          </article>
          <article class="slider-usage__sample">
            <au-slider
              id="slider-words"
              label="Quality"
              value="50"
              show-value
              .formatter=${level}
            ></au-slider>
            <code>formatter = (v) => 'Low' | 'Medium' | 'High'</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="marks">
        ${usageHeading(
          '03 / MARKS',
          'Decorative marks',
          html`The JS-only <code>marks</code> property takes numbers or
            <code>{ value, label }</code> objects. Marks are decorative: they are hidden from
            assistive technology and values do not snap to them. Use <code>step</code> to restrict
            the values.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample">
            <au-slider
              id="slider-marks"
              label="Rating"
              min="0"
              max="100"
              step="25"
              value="50"
              .marks=${[0, 25, 50, 75, { value: 100, label: 'Max' }]}
            ></au-slider>
            <code>marks = [0, 25, 50, 75, { value: 100, label: 'Max' }]</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="step">
        ${usageHeading(
          '04 / STEP',
          'Step, range and no snapping',
          html`<code>min</code>, <code>max</code> and <code>step</code> set the range. The value
            snaps to the nearest step counted from <code>min</code>. <code>step="any"</code> turns
            snapping off.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample">
            <au-slider
              label="Steps of 10"
              min="0"
              max="100"
              step="10"
              value="30"
              show-value
            ></au-slider>
            <code>step="10"</code>
          </article>
          <article class="slider-usage__sample">
            <au-slider
              label="Temperature"
              min="-10"
              max="40"
              step="0.5"
              value="21.5"
              show-value
            ></au-slider>
            <code>min="-10" max="40" step="0.5"</code>
          </article>
          <article class="slider-usage__sample">
            <au-slider label="Free" step="any" value="33.3" show-value></au-slider>
            <code>step="any"</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="vertical">
        ${usageHeading(
          '05 / VERTICAL',
          'A vertical slider',
          html`<code>orientation="vertical"</code> puts the minimum at the bottom, and ArrowUp
            increases the value. The length is <code>--aurora-slider-vertical-size</code>.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample slider-usage__sample--vertical">
            <au-slider
              id="slider-vertical"
              label="Level"
              orientation="vertical"
              value="50"
              show-value
              .marks=${[0, 50, 100]}
            ></au-slider>
            <code>orientation="vertical"</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="states">
        ${usageHeading(
          '06 / STATES',
          'Hint, disabled and invalid',
          html`<code>hint</code> adds helper text. <code>disabled</code> blocks input and
            submission. <code>error</code> marks the slider invalid and links the message to the
            input. There is no <code>required</code> (a range always has a value) and no
            <code>readonly</code>.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample">
            <au-slider label="With hint" hint="Applies to every track." value="30"></au-slider>
            <code>${`hint="Applies to every track."`}</code>
          </article>
          <article class="slider-usage__sample">
            <au-slider label="Disabled" value="60" disabled></au-slider>
            <code>disabled</code>
          </article>
          <article class="slider-usage__sample">
            <au-slider label="Invalid" value="90" error="Too loud for a quiet room."></au-slider>
            <code>${`error="Too loud for a quiet room."`}</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="rtl">
        ${usageHeading(
          '07 / RIGHT TO LEFT',
          'Direction',
          html`In a <code>dir="rtl"</code> context a horizontal range runs right to left: the
            minimum is at the right end and ArrowRight decreases the value. Marks use logical
            insets.`,
        )}
        <div class="slider-usage__grid" dir="rtl">
          <article class="slider-usage__sample">
            <au-slider
              id="slider-rtl"
              label="Right to left"
              value="0"
              .marks=${[0, 50, 100]}
            ></au-slider>
            <code>dir="rtl"</code>
          </article>
        </div>
      </section>

      <section class="slider-usage__section" data-section="form">
        ${usageHeading(
          '08 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the value as a string. Reset restores
            <code>default-value</code>, else the initial value, and dispatches nothing. A disabled
            slider, or one inside a disabled <code>&lt;fieldset&gt;</code>, is not submitted.`,
        )}
        <form
          id="slider-form"
          class="slider-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-slider name="vol" label="Volume" value="30" show-value></au-slider>
          <au-slider name="gain" label="Gain" default-value="20" value="70" show-value></au-slider>
          <au-slider name="off" label="Disabled" value="60" disabled></au-slider>
          <fieldset id="slider-disabled-fieldset" class="slider-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-slider name="inside" label="In a fieldset" value="40"></au-slider>
          </fieldset>
          <div class="slider-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>

      <section class="slider-usage__section" data-section="theming">
        ${usageHeading(
          '09 / THEMING',
          'Custom properties',
          html`Every part of the look is a <code>--aurora-slider-*</code> custom property that falls
            back to the semantic tokens, so all four themes work without extra work.`,
        )}
        <div class="slider-usage__grid">
          <article class="slider-usage__sample">
            <au-slider
              class="slider-usage__themed"
              label="Custom track"
              value="60"
              show-value
            ></au-slider>
            <code>--aurora-slider-track-size: 0.75rem</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
