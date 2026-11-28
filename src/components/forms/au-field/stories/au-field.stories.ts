import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import './au-field.stories.scss';

interface FieldStoryArgs {
  label: string;
  hint: string;
  error: string;
  required: boolean;
}

const meta = {
  title: 'Forms/Field',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    error: { control: 'text' },
    required: { control: 'boolean' },
  },
  args: {
    label: 'Email',
    hint: 'Work address',
    error: '',
    required: true,
  },
  render: (args: FieldStoryArgs) => html`
    <div class="field-story-stage">
      <au-field>
        <label slot="label">${args.label}</label>
        <input type="email" name="email" ?required=${args.required} />
        ${args.hint ? html`<span slot="hint">${args.hint}</span>` : null}
        ${args.error ? html`<span slot="error">${args.error}</span>` : null}
      </au-field>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A minimal field wrapper for native and third-party controls. The shadow DOM is layout only; the label, the control, the hint and the error are your own elements, and the field wires their ids, for, aria-describedby and aria-invalid. Aurora controls own their label, hint and error, so they do not go inside it.',
      },
    },
  },
} satisfies Meta<FieldStoryArgs>;

export default meta;
type Story = StoryObj<FieldStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="field-story-grid">
      <au-field data-variant="hint">
        <label slot="label">Email</label>
        <input type="email" />
        <span slot="hint">Work address</span>
      </au-field>
      <au-field data-variant="required">
        <label slot="label">Name</label>
        <input type="text" required />
      </au-field>
      <au-field data-variant="error">
        <label slot="label">Email</label>
        <input type="email" value="name@" />
        <span slot="hint">Work address</span>
        <span slot="error">Enter an address such as name@example.com.</span>
      </au-field>
      <au-field data-variant="select">
        <label slot="label">Country</label>
        <select>
          <option>Finland</option>
          <option>Japan</option>
        </select>
        <span slot="hint">Where you live.</span>
      </au-field>
      <au-field data-variant="widget">
        <span slot="label">Notes</span>
        <div role="textbox" contenteditable="true" tabindex="0" aria-multiline="true"></div>
        <span slot="hint">Saved as you type.</span>
      </au-field>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="field-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="field-usage">
      <header class="field-usage__intro">
        <p class="field-usage__eyebrow">FORMS / FIELD</p>
        <h1>Using fields</h1>
        <p>
          <code>au-field</code> gives a native or third-party control a consistent label, hint and
          error layout and writes the wiring that is easy to get wrong: the ids, <code>for</code> or
          <code>aria-labelledby</code>, <code>aria-describedby</code> and <code>aria-invalid</code>.
          The shadow DOM is for layout only, and your elements stay in your tree. It has no
          properties and dispatches no event. Aurora controls do not go inside it.
        </p>
      </header>

      <section class="field-usage__section" data-section="native-input">
        ${usageHeading(
          '01 / NATIVE INPUT',
          'Label, control and hint',
          html`Slot a <code>&lt;label&gt;</code> into <code>label</code>, one control into the
            default slot and the description into <code>hint</code>. The field generates the ids
            (only where you wrote none), sets <code>for</code> on the label, and lists the hint in
            the control's <code>aria-describedby</code>.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field>
              <label slot="label">Email</label>
              <input type="email" name="email" />
              <span slot="hint">Work address</span>
            </au-field>
            <code>slot="label" slot="hint"</code>
          </article>
        </div>
      </section>

      <section class="field-usage__section" data-section="native-select">
        ${usageHeading(
          '02 / NATIVE SELECT',
          'Any labelable element',
          html`A native <code>select</code>, <code>textarea</code>, <code>button</code>,
            <code>meter</code>, <code>output</code>, <code>progress</code> or a form-associated
            custom element is labelable, so the label gets <code>for</code>.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field>
              <label slot="label">Country</label>
              <select name="country">
                <option>Finland</option>
                <option>Japan</option>
              </select>
              <span slot="hint">Where you live.</span>
            </au-field>
            <code>select</code>
          </article>
        </div>
      </section>

      <section class="field-usage__section" data-section="third-party">
        ${usageHeading(
          '03 / THIRD-PARTY CONTROL',
          'A control a label cannot target',
          html`A control that is not labelable (a rich-text editor, a custom widget) cannot be the
            target of <code>for</code>. The label can be any element, and the field names the
            control with <code>aria-labelledby</code> instead. A control that already has its own
            <code>aria-labelledby</code> keeps it.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field>
              <span slot="label">Notes</span>
              <div role="textbox" contenteditable="true" tabindex="0" aria-multiline="true"></div>
              <span slot="hint">Saved as you type.</span>
            </au-field>
            <code>aria-labelledby</code>
          </article>
        </div>
      </section>

      <section class="field-usage__section" data-section="error">
        ${usageHeading(
          '04 / ERROR',
          'An error that is described and announced',
          html`Add an element to the <code>error</code> slot when validation fails and empty it when
            the value is fixed. While it has text, the control is
            <code>aria-invalid="true"</code> and the error is in its description. The error sits
            inside a polite live region. You decide when to show it: the field does not validate.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field>
              <label slot="label">Email</label>
              <input type="email" value="name@" />
              <span slot="error">Enter an address such as name@example.com.</span>
            </au-field>
            <code>slot="error"</code>
          </article>
        </div>
      </section>

      <section class="field-usage__section" data-section="required">
        ${usageHeading(
          '05 / REQUIRED',
          'The marker follows the control',
          html`The marker is shown while the control has <code>required</code> or
            <code>aria-required="true"</code>, and removed when it loses them. It is a character
            hidden from assistive technology, because the control itself is already announced as
            required.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field>
              <label slot="label">Name</label>
              <input type="text" required />
            </au-field>
            <code>required</code>
          </article>
          <article class="field-usage__sample">
            <au-field>
              <span slot="label">Notes</span>
              <div role="textbox" contenteditable="true" tabindex="0" aria-required="true"></div>
            </au-field>
            <code>aria-required="true"</code>
          </article>
        </div>
      </section>

      <section class="field-usage__section" data-section="aurora-controls">
        ${usageHeading(
          '06 / AURORA CONTROLS',
          'Do not wrap an Aurora control',
          html`Every Aurora form control already owns its label, hint and error inside its own
            shadow root, so a field around one would give it two writers. With an Aurora control as
            its child, <code>au-field</code> logs one warning per document and wires nothing. Use
            the control's own <code>label</code>, <code>hint</code> and
            <code>error</code> instead.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field>
              <au-input label="Email"></au-input>
            </au-field>
            <code>au-field > au-input: unsupported, nothing is wired</code>
          </article>
          <article class="field-usage__sample">
            <au-input label="Email" hint="Work address"></au-input>
            <code>au-input label hint error</code>
          </article>
        </div>
      </section>

      <section class="field-usage__section" data-section="theming">
        ${usageHeading(
          '07 / THEMING',
          'Custom properties',
          html`The layout is five custom properties that fall back to the semantic tokens:
            <code>--aurora-field-gap</code>, <code>-label-color</code>, <code>-hint-color</code>,
            <code>-error-color</code> and <code>-required-color</code>. The colors are set on the
            part wrappers and inherit into your elements, so your own color on a slotted element
            wins.`,
        )}
        <div class="field-usage__grid">
          <article class="field-usage__sample">
            <au-field class="field-usage__themed">
              <label slot="label">Email</label>
              <input type="email" required />
              <span slot="hint">Work address</span>
            </au-field>
            <code>--aurora-field-label-color: primary</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
