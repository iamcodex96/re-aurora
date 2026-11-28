import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applyTheme } from '../../../../foundations/themes/theme';
import type { Theme } from '../../../../foundations/themes/theme';
import './au-segmented-control.stories.scss';

interface SegmentedControlStoryArgs {
  label: string;
  hint: string;
  multiple: boolean;
  orientation: 'horizontal' | 'vertical';
  size: 'small' | 'medium' | 'large';
  required: boolean;
  disabled: boolean;
}

const views = () => html`
  <au-segmented-option value="list" label="List"></au-segmented-option>
  <au-segmented-option value="grid" label="Grid"></au-segmented-option>
  <au-segmented-option value="board" label="Board"></au-segmented-option>
`;

const iconViews = () => html`
  <au-segmented-option value="list">
    <au-icon slot="start" icon="list" decorative></au-icon>
    List
  </au-segmented-option>
  <au-segmented-option value="grid">
    <au-icon slot="start" icon="layout-grid" decorative></au-icon>
    Grid
  </au-segmented-option>
  <au-segmented-option value="board">
    <au-icon slot="start" icon="kanban" decorative></au-icon>
    Board
  </au-segmented-option>
`;

const iconOnlyViews = () => html`
  <au-segmented-option value="list" aria-label="List">
    <au-icon slot="start" icon="list" decorative></au-icon>
  </au-segmented-option>
  <au-segmented-option value="grid" aria-label="Grid">
    <au-icon slot="start" icon="layout-grid" decorative></au-icon>
  </au-segmented-option>
  <au-segmented-option value="board" aria-label="Board">
    <au-icon slot="start" icon="kanban" decorative></au-icon>
  </au-segmented-option>
`;

const meta = {
  title: 'Forms/Segmented Control',
  argTypes: {
    label: { control: 'text' },
    hint: { control: 'text' },
    multiple: { control: 'boolean' },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'View',
    hint: '',
    multiple: false,
    orientation: 'horizontal',
    size: 'medium',
    required: false,
    disabled: false,
  },
  render: (args: SegmentedControlStoryArgs) => html`
    <div class="segmented-control-story-stage">
      <au-segmented-control
        name="view"
        label=${args.label}
        hint=${args.hint}
        orientation=${args.orientation}
        size=${args.size}
        ?multiple=${args.multiple}
        ?required=${args.required}
        ?disabled=${args.disabled}
      >
        ${views()}
      </au-segmented-control>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated row of mutually exclusive options (single) or independent toggles (multiple), with one tab stop and arrow-key navigation. The group owns the value, the keyboard and the form value; its items are au-segmented-option elements. Import both au-segmented-control and au-segmented-option.',
      },
    },
  },
} satisfies Meta<SegmentedControlStoryArgs>;

export default meta;
type Story = StoryObj<SegmentedControlStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="segmented-control-story-grid">
      <au-segmented-control data-variant="single" label="Single" value="grid">
        ${views()}
      </au-segmented-control>
      <au-segmented-control data-variant="multiple" label="Multiple" multiple>
        <au-segmented-option value="a" label="Alpha" selected></au-segmented-option>
        <au-segmented-option value="b" label="Beta"></au-segmented-option>
        <au-segmented-option value="c" label="Gamma"></au-segmented-option>
      </au-segmented-control>
      <au-segmented-control data-variant="icons" label="With icons" value="list">
        ${iconViews()}
      </au-segmented-control>
      <au-segmented-control data-variant="icon-only" label="Icon only" value="list">
        ${iconOnlyViews()}
      </au-segmented-control>
      <au-segmented-control data-variant="small" label="Small" size="small" value="list">
        ${views()}
      </au-segmented-control>
      <au-segmented-control data-variant="large" label="Large" size="large" value="list">
        ${views()}
      </au-segmented-control>
      <au-segmented-control data-variant="vertical" label="Vertical" orientation="vertical">
        ${views()}
      </au-segmented-control>
      <au-segmented-control data-variant="disabled-option" label="Disabled option" value="list">
        <au-segmented-option value="list" label="List"></au-segmented-option>
        <au-segmented-option value="grid" label="Grid" disabled></au-segmented-option>
        <au-segmented-option value="board" label="Board"></au-segmented-option>
      </au-segmented-control>
      <au-segmented-control data-variant="disabled" label="Disabled group" value="grid" disabled>
        ${views()}
      </au-segmented-control>
      <au-segmented-control
        data-variant="invalid"
        label="Invalid"
        error="Choose a view to continue."
      >
        ${views()}
      </au-segmented-control>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="segmented-control-usage__heading">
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

/**
 * The non-persistent theme switcher demo: `applyTheme` writes the attributes on the section's
 * wrapper only, with no `storageKey`, so the Storybook preview root and `localStorage` stay as they
 * are.
 */
const switchDemoTheme = (event: Event): void => {
  const control = event.currentTarget as HTMLElement & { value?: string };
  const wrapper = control.closest<HTMLElement>('[data-theme-demo]');
  if (!wrapper) return;
  applyTheme({ theme: (control.value ?? 'system') as Theme | 'system' }, { target: wrapper });
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="segmented-control-usage">
      <header class="segmented-control-usage__intro">
        <p class="segmented-control-usage__eyebrow">FORMS / SEGMENTED CONTROL</p>
        <h1>Using segmented controls</h1>
        <p>
          A segmented control is a compact row of mutually exclusive options, or with
          <code>multiple</code> a row of independent toggles, with one tab stop and arrow-key
          navigation. The group owns the value, the keyboard and the form value; its items are
          <code>au-segmented-option</code> elements. Import both
          <code>au-segmented-control</code> and <code>au-segmented-option</code>, and give the group
          a <code>label</code> or an <code>aria-label</code>. The group dispatches
          <code>input</code> and <code>change</code> on user changes only.
        </p>
      </header>

      <section class="segmented-control-usage__section" data-section="single">
        ${usageHeading(
          '01 / SINGLE',
          'One option at a time',
          html`In single mode the group is a <code>radiogroup</code> and each option a
            <code>radio</code>. <code>value</code> holds the selected option's value; the arrow keys
            move and select, and Space selects.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="View" value="grid">${views()}</au-segmented-control>
            <code>value="grid"</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="No selection yet">${views()}</au-segmented-control>
            <code>no value</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="multiple">
        ${usageHeading(
          '02 / MULTIPLE',
          'Independent toggles',
          html`<code>multiple</code> turns the group into a <code>group</code> of toggle buttons.
            The selection is the <code>values</code> array (a JS property). Arrows move focus only;
            Space and Enter toggle; Home and End go to the ends.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control id="seg-multiple" label="Filters" multiple>
              <au-segmented-option value="open" label="Open"></au-segmented-option>
              <au-segmented-option value="mine" label="Mine"></au-segmented-option>
              <au-segmented-option value="urgent" label="Urgent"></au-segmented-option>
            </au-segmented-control>
            <code>multiple</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Pre-selected" multiple>
              <au-segmented-option value="a" label="Alpha" selected></au-segmented-option>
              <au-segmented-option value="b" label="Beta"></au-segmented-option>
              <au-segmented-option value="c" label="Gamma" selected></au-segmented-option>
            </au-segmented-control>
            <code>selected</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="icons">
        ${usageHeading(
          '03 / ICONS',
          'Icons and icon-only options',
          html`The <code>start</code> slot takes a decorative icon. An icon-only option needs an
            <code>aria-label</code> on the option itself, because the icon names nothing.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Icon and text" value="list">
              ${iconViews()}
            </au-segmented-control>
            <code>slot="start"</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Icon only" value="grid">
              ${iconOnlyViews()}
            </au-segmented-control>
            <code>aria-label="Grid"</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="sizes">
        ${usageHeading(
          '04 / SIZES',
          'Small, medium and large',
          html`<code>size</code> sets the density. Every segment is at least 24 by 24 CSS pixels,
            even at <code>small</code>.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Small" size="small" value="list">
              ${views()}
            </au-segmented-control>
            <code>size="small"</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Medium" size="medium" value="list">
              ${views()}
            </au-segmented-control>
            <code>size="medium"</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Large" size="large" value="list">
              ${views()}
            </au-segmented-control>
            <code>size="large"</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="orientation">
        ${usageHeading(
          '05 / ORIENTATION',
          'Horizontal and vertical',
          html`<code>orientation</code> lays the segments out in a row (default) or a column. In
            multiple mode it also chooses the arrow keys; single mode always answers all four
            arrows.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Horizontal" value="list">${views()}</au-segmented-control>
            <code>orientation="horizontal"</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Vertical" orientation="vertical" value="list">
              ${views()}
            </au-segmented-control>
            <code>orientation="vertical"</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="states">
        ${usageHeading(
          '06 / STATES',
          'Hint, required, disabled and invalid',
          html`<code>hint</code> adds helper text and <code>required</code> blocks a submit with
            nothing chosen (single mode only). <code>disabled</code> on the group or on one option
            blocks selection. <code>error</code> marks the group invalid and links the message to
            it.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Layout" hint="You can change this later.">
              ${views()}
            </au-segmented-control>
            <code>${`hint="You can change this later."`}</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Required view" required> ${views()} </au-segmented-control>
            <code>required</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Disabled option" value="list">
              <au-segmented-option value="list" label="List"></au-segmented-option>
              <au-segmented-option value="grid" label="Grid" disabled></au-segmented-option>
              <au-segmented-option value="board" label="Board"></au-segmented-option>
            </au-segmented-control>
            <code>disabled</code> <code>on one option</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Disabled group" value="grid" disabled>
              ${views()}
            </au-segmented-control>
            <code>disabled</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control label="Invalid" error="Choose a view to continue.">
              ${views()}
            </au-segmented-control>
            <code>${`error="Choose a view to continue."`}</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="rtl">
        ${usageHeading(
          '07 / RIGHT TO LEFT',
          'Direction',
          html`In a <code>dir="rtl"</code> context the segments lay out from the right. In single
            mode ArrowLeft selects the next option; in multiple mode it moves focus to the next one.`,
        )}
        <div class="segmented-control-usage__grid" dir="rtl">
          <article class="segmented-control-usage__sample">
            <au-segmented-control id="seg-rtl-single" label="Single, right to left">
              ${views()}
            </au-segmented-control>
            <code>dir="rtl"</code>
          </article>
          <article class="segmented-control-usage__sample">
            <au-segmented-control id="seg-rtl-multiple" label="Multiple, right to left" multiple>
              ${views()}
            </au-segmented-control>
            <code>dir="rtl" multiple</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="form">
        ${usageHeading(
          '08 / FORM ASSOCIATION',
          'Submit, reset and disabled fieldsets',
          html`<code>name</code> submits the selected option's <code>value</code>. A
            <code>multiple</code> group submits one <code>name</code> entry per selected option, as
            same-named checkboxes do (read them with <code>FormData.getAll</code>). Reset restores
            the initial selection. A disabled group, or one inside a disabled
            <code>&lt;fieldset&gt;</code>, is not submitted.`,
        )}
        <form
          id="seg-form"
          class="segmented-control-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-segmented-control name="view" label="View" value="list">
            ${views()}
          </au-segmented-control>
          <au-segmented-control name="tags" label="Tags" multiple>
            <au-segmented-option value="a" label="Alpha"></au-segmented-option>
            <au-segmented-option value="b" label="Beta" selected></au-segmented-option>
            <au-segmented-option value="c" label="Gamma"></au-segmented-option>
          </au-segmented-control>
          <au-segmented-control name="size" label="Size">
            <au-segmented-option value="s" label="Small"></au-segmented-option>
            <au-segmented-option value="m" label="Medium"></au-segmented-option>
            <au-segmented-option value="l" label="Large"></au-segmented-option>
          </au-segmented-control>
          <au-segmented-control name="disabled-view" label="Disabled group" value="grid" disabled>
            ${views()}
          </au-segmented-control>
          <au-segmented-control name="disabled-tags" label="Disabled multiple" multiple disabled>
            <au-segmented-option value="a" label="Alpha" selected></au-segmented-option>
            <au-segmented-option value="b" label="Beta"></au-segmented-option>
          </au-segmented-control>
          <fieldset id="seg-disabled-fieldset" class="segmented-control-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-segmented-control name="fieldset-view" label="Fieldset view" value="grid">
              ${views()}
            </au-segmented-control>
            <au-segmented-control name="fieldset-tags" label="Fieldset tags" multiple>
              <au-segmented-option value="a" label="Alpha"></au-segmented-option>
              <au-segmented-option value="b" label="Beta" selected></au-segmented-option>
            </au-segmented-control>
          </fieldset>
          <div class="segmented-control-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>

      <section class="segmented-control-usage__section" data-section="chip-set">
        ${usageHeading(
          '09 / CHIP SET',
          'Chip row or segmented control',
          html`A set of <strong>selection-only</strong> chips that needs one tab stop, a group name
            or a form value is a <code>multiple</code> segmented control. A row of chips that mixes
            removable and static pills, or wraps freely as independent filters, stays a list of
            <code>au-chip</code>.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control aria-label="Languages" multiple name="languages">
              <au-segmented-option value="ts" label="TypeScript"></au-segmented-option>
              <au-segmented-option value="js" label="JavaScript"></au-segmented-option>
              <au-segmented-option value="py" label="Python"></au-segmented-option>
            </au-segmented-control>
            <code>multiple aria-label="Languages"</code>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="theme-switcher">
        ${usageHeading(
          '10 / THEME SWITCHER',
          'A theme switcher recipe',
          html`A theme switcher is a segmented control plus a few lines of script. This demo is
            <strong>not persistent</strong>: it calls <code>applyTheme</code> from
            <code>@re-code/aurora/theme</code> with <code>target</code> set to the frame below, so
            it never changes this page's theme or storage. <code>system</code> removes the theme
            attributes, so the frame follows its surroundings.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <div class="segmented-control-usage__theme-demo" data-theme-demo>
              <au-segmented-control aria-label="Theme" value="system" @change=${switchDemoTheme}>
                <au-segmented-option value="system" label="System"></au-segmented-option>
                <au-segmented-option value="dark" label="Dark"></au-segmented-option>
                <au-segmented-option value="glass" label="Glass"></au-segmented-option>
                <au-segmented-option value="minimal" label="Minimal"></au-segmented-option>
              </au-segmented-control>
              <p>Text, surface and border colors in this frame follow the selected theme.</p>
            </div>
            <code>applyTheme({ theme: control.value }, { target: frame })</code>
          </article>
          <article class="segmented-control-usage__sample">
            <p class="segmented-control-usage__note">
              For the whole page, add <code>storageKey</code> and restore the theme before first
              paint with a render-blocking module script in the head:
            </p>
            <pre
              class="segmented-control-usage__code"
            ><code>${`<script type="module" blocking="render">
  import { restoreTheme } from '@re-code/aurora/theme';
  restoreTheme({ storageKey: 'aurora-theme' });
</script>

control.addEventListener('change', () =>
  applyTheme(
    { theme: control.value },
    { storageKey: 'aurora-theme' },
  ),
);`}</code></pre>
          </article>
        </div>
      </section>

      <section class="segmented-control-usage__section" data-section="theming">
        ${usageHeading(
          '11 / THEMING',
          'Custom properties',
          html`Every part of the look is a <code>--aurora-segmented-control-*</code> custom property
            that falls back to the semantic tokens, so all four themes work without extra work.`,
        )}
        <div class="segmented-control-usage__grid">
          <article class="segmented-control-usage__sample">
            <au-segmented-control class="segmented-control-usage__themed" label="Pill" value="grid">
              ${views()}
            </au-segmented-control>
            <code>--aurora-segmented-control-radius: 999px</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
