import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { ComboboxOption } from '../au-combobox.types';
import './au-combobox.stories.scss';

interface ComboboxStoryArgs {
  label: string;
  placeholder: string;
  hint: string;
  filter: 'contains' | 'starts-with' | 'none';
  size: 'small' | 'medium' | 'large';
  required: boolean;
  disabled: boolean;
  readonly: boolean;
}

type ComboboxElement = HTMLElement & {
  options: ComboboxOption[];
  loading: boolean;
  query: string;
};
type DialogElement = HTMLElement & { show(): Promise<void> };

/** Fixture F5 of the spec: France is disabled and the last label has an accent. */
const COUNTRIES: ComboboxOption[] = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France', disabled: true },
  { value: 'fi', label: 'Finland' },
  { value: 'ie', label: 'Éire' },
];

const PLANS: ComboboxOption[] = [
  { value: 'free', label: 'Free', description: 'For trying things out' },
  { value: 'team', label: 'Team', description: 'Up to 25 people' },
  { value: 'pro', label: 'Pro', description: 'Unlimited, with support' },
];

/** The server of the async section: no name here contains `ger` except Germany. */
const REMOTE_COUNTRIES: ComboboxOption[] = [
  { value: 'de', label: 'Germany' },
  { value: 'ge', label: 'Georgia' },
  { value: 'gh', label: 'Ghana' },
  { value: 'gr', label: 'Greece' },
  { value: 'fi', label: 'Finland' },
  { value: 'fr', label: 'France' },
  { value: 'es', label: 'Spain' },
];

const showDialog = (id: string) => () =>
  void (document.getElementById(id) as DialogElement | null)?.show();

const timers = new WeakMap<HTMLElement, number>();

/** The README recipe, with a fake fetch: abort the previous request, show loading, then set options. */
const searchRemote = (event: Event): void => {
  const host = event.currentTarget as ComboboxElement;
  window.clearTimeout(timers.get(host));
  const query = host.query.trim().toLowerCase();
  host.loading = true;
  timers.set(
    host,
    window.setTimeout(() => {
      host.options = query
        ? REMOTE_COUNTRIES.filter((option) => option.label.toLowerCase().includes(query))
        : [];
      host.loading = false;
    }, 300),
  );
};

const meta = {
  title: 'Forms/Combobox',
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
    filter: { control: 'inline-radio', options: ['contains', 'starts-with', 'none'] },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
  },
  args: {
    label: 'Country',
    placeholder: 'Search a country',
    hint: '',
    filter: 'contains',
    size: 'medium',
    required: false,
    disabled: false,
    readonly: false,
  },
  /** A button far below the combobox lets end-to-end tests click outside. */
  render: (args: ComboboxStoryArgs) => html`
    <div class="combobox-story-stage">
      <au-combobox
        name="country"
        label=${args.label}
        placeholder=${args.placeholder}
        hint=${args.hint}
        filter=${args.filter}
        size=${args.size}
        .options=${COUNTRIES}
        ?required=${args.required}
        ?disabled=${args.disabled}
        ?readonly=${args.readonly}
      ></au-combobox>
      <button id="outside" type="button" style="margin-block-start: 12rem;">Outside</button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A themeable, form-associated editable combobox with a popup listbox (ARIA 1.2, list autocomplete with automatic selection). Options are data, filtered locally or loaded asynchronously; the result count is announced and the selected option is the form value.',
      },
    },
  },
} satisfies Meta<ComboboxStoryArgs>;

export default meta;
type Story = StoryObj<ComboboxStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="combobox-story-grid">
      <au-combobox
        data-variant="default"
        label="Default"
        placeholder="Search a country"
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="filled"
        label="With a selection"
        value="fi"
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="hint"
        label="With a hint"
        hint="Type to filter the list."
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="required"
        label="Required"
        required
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="readonly"
        label="Read only"
        value="de"
        readonly
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="disabled"
        label="Disabled"
        value="de"
        disabled
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="invalid"
        label="Invalid"
        error="Choose a country from the list."
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="small"
        label="Small"
        size="small"
        .options=${COUNTRIES}
      ></au-combobox>
      <au-combobox
        data-variant="large"
        label="Large"
        size="large"
        .options=${COUNTRIES}
      ></au-combobox>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="combobox-usage__heading">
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
    <main class="combobox-usage">
      <header class="combobox-usage__intro">
        <p class="combobox-usage__eyebrow">FORMS / COMBOBOX</p>
        <h1>Using comboboxes</h1>
        <p>
          <code>au-combobox</code> is an editable combobox with a popup listbox, for the API search,
          a command palette and long lists that need filtering. Options are data, set through the
          JS-only <code>options</code> property. The first enabled result is active, so Enter picks
          the top result; the focus never leaves the input. The selected option's
          <code>value</code> is the form value. It dispatches the native <code>input</code> while
          typing and one <code>change</code> per commit. For a short list without filtering use
          <code>au-select</code>.
        </p>
      </header>

      <section class="combobox-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Label, options and value',
          html`<code>label</code> names the input and the listbox. <code>options</code> is an array
            of <code>{ value, label, disabled? }</code>. A disabled option is listed and reachable,
            but cannot be chosen. Setting <code>value</code> shows that option's label.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-combobox
              id="basic-combobox"
              label="Country"
              placeholder="Search a country"
              .options=${COUNTRIES}
            ></au-combobox>
            <code>.options = [{ value: 'de', label: 'Germany' }, …]</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox label="Preselected" value="de" .options=${COUNTRIES}></au-combobox>
            <code>value="de"</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="filter">
        ${usageHeading(
          '02 / FILTER',
          'Contains, starts with and none',
          html`<code>filter</code> decides how the text narrows the list. Matching ignores case and
            accents, so <code>eire</code> finds <code>Éire</code>. <code>none</code> shows the
            options as given: use it when the consumer filters, for example on a server.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-combobox id="filter-contains" label="Contains" .options=${COUNTRIES}></au-combobox>
            <code>filter="contains"</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox
              id="filter-starts-with"
              label="Starts with"
              filter="starts-with"
              .options=${COUNTRIES}
            ></au-combobox>
            <code>filter="starts-with"</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox
              id="filter-none"
              label="No filtering"
              filter="none"
              .options=${COUNTRIES}
            ></au-combobox>
            <code>filter="none"</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="async">
        ${usageHeading(
          '03 / ASYNC OPTIONS',
          'Loading results as the user types',
          html`The component does not fetch or debounce. Listen to <code>input</code>, read
            <code>host.query</code>, set <code>loading</code>, then set <code>options</code> with
            <code>filter="none"</code>. While <code>loading</code> is true only the loading text is
            announced; the count follows once it is false. This sample uses a fake fetch of 300 ms.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-combobox
              id="async-combobox"
              label="Country (remote)"
              placeholder="Type ger"
              filter="none"
              @input=${searchRemote}
            ></au-combobox>
            <code>@input → loading = true → options = await fetch(…)</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="descriptions">
        ${usageHeading(
          '04 / DESCRIPTIONS',
          'A second line per option',
          html`An option's <code>description</code> is secondary text under the label. It is not
            used for filtering and is read as part of the option.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-combobox id="descriptions-combobox" label="Plan" .options=${PLANS}></au-combobox>
            <code>{ value, label, description }</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="states">
        ${usageHeading(
          '05 / STATES',
          'Hint, required, read only, disabled, invalid and loading',
          html`<code>required</code> needs a selection. <code>readonly</code> never opens the popup.
            <code>error</code> marks the field invalid. <code>loading</code> shows and announces the
            loading text and marks the listbox busy.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-combobox
              label="With hint"
              hint="Type to filter the list."
              .options=${COUNTRIES}
            ></au-combobox>
            <code>hint="…"</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox label="Required" required .options=${COUNTRIES}></au-combobox>
            <code>required</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox label="Read only" value="fi" readonly .options=${COUNTRIES}></au-combobox>
            <code>readonly</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox label="Disabled" value="de" disabled .options=${COUNTRIES}></au-combobox>
            <code>disabled</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox
              label="Invalid"
              error="Choose a country from the list."
              .options=${COUNTRIES}
            ></au-combobox>
            <code>${`error="Choose a country from the list."`}</code>
          </article>
          <article class="combobox-usage__sample">
            <au-combobox
              id="states-loading"
              label="Loading"
              loading
              .options=${COUNTRIES}
            ></au-combobox>
            <code>loading</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="localization">
        ${usageHeading(
          '06 / LOCALIZATION',
          'Result texts in another language',
          html`The announced and shown texts are attributes. <code>{count}</code> is replaced by a
            number formatted for the closest <code>lang</code>. Filtering also uses that
            <code>lang</code>.`,
        )}
        <div class="combobox-usage__grid" lang="de">
          <article class="combobox-usage__sample">
            <au-combobox
              id="localization-combobox"
              label="Land"
              placeholder="Land suchen"
              results-label="{count} Treffer"
              one-result-label="1 Treffer"
              no-results-label="Keine Treffer"
              loading-label="Lädt…"
              .options=${COUNTRIES}
            ></au-combobox>
            <code>results-label="{count} Treffer" no-results-label="Keine Treffer"</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="in-dialog">
        ${usageHeading(
          '07 / IN A DIALOG',
          'Inside a modal dialog',
          html`Put the combobox in the dialog's content, so its popup stays usable above the inert
          page. Escape closes the popup first and the dialog second.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-button id="in-dialog-open" @click=${showDialog('in-dialog-dialog')}
              >Open dialog</au-button
            >
            <au-dialog id="in-dialog-dialog" label="Settings">
              <p>A combobox used in a modal dialog lives inside the dialog's content.</p>
              <au-combobox
                id="in-dialog-combobox"
                label="Country"
                .options=${COUNTRIES}
              ></au-combobox>
            </au-dialog>
            <code>au-combobox inside au-dialog</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="rtl">
        ${usageHeading(
          '08 / RIGHT TO LEFT',
          'Direction',
          html`In a <code>dir="rtl"</code> context the chevron sits at the inline end, the popup
            aligns to the right edge of the field and the active bar is at the inline start.`,
        )}
        <div class="combobox-usage__grid" dir="rtl">
          <article class="combobox-usage__sample">
            <au-combobox
              id="rtl-combobox"
              label="الدولة"
              .options=${[
                { value: 'eg', label: 'مصر' },
                { value: 'sa', label: 'السعودية' },
                { value: 'ma', label: 'المغرب' },
              ]}
            ></au-combobox>
            <code>dir="rtl"</code>
          </article>
        </div>
      </section>

      <section class="combobox-usage__section" data-section="form">
        ${usageHeading(
          '09 / FORM ASSOCIATION',
          'Submit, reset, required and disabled fieldsets',
          html`<code>name</code> submits the selected option's <code>value</code> (nothing when
            there is no selection). Reset restores the initial value and its label and dispatches
            nothing. A required combobox with no selection is invalid. A disabled combobox, or one
            inside a disabled <code>&lt;fieldset&gt;</code>, is not submitted.`,
        )}
        <form
          id="combobox-form"
          class="combobox-usage__form"
          @submit=${handleFormSubmit}
          @reset=${handleFormReset}
        >
          <au-combobox name="country" label="Country" .options=${COUNTRIES}></au-combobox>
          <au-combobox name="plan" label="Plan" value="free" .options=${PLANS}></au-combobox>
          <au-combobox
            name="required-country"
            label="Required country"
            required
            .options=${COUNTRIES}
          ></au-combobox>
          <au-combobox
            name="off"
            label="Disabled"
            value="de"
            disabled
            .options=${COUNTRIES}
          ></au-combobox>
          <fieldset id="combobox-disabled-fieldset" class="combobox-usage__fieldset" disabled>
            <legend>Disabled fieldset</legend>
            <au-combobox
              name="inside"
              label="In a fieldset"
              value="fi"
              .options=${COUNTRIES}
            ></au-combobox>
          </fieldset>
          <div class="combobox-usage__row">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
      </section>

      <section class="combobox-usage__section" data-section="theming">
        ${usageHeading(
          '10 / THEMING',
          'Custom properties',
          html`Every part of the look is a <code>--aurora-combobox-*</code> custom property that
            falls back to the semantic tokens, so all four themes work without extra work. The popup
            is opaque in every theme.`,
        )}
        <div class="combobox-usage__grid">
          <article class="combobox-usage__sample">
            <au-combobox
              class="combobox-usage__themed"
              label="Custom border and radius"
              .options=${COUNTRIES}
            ></au-combobox>
            <code>--aurora-combobox-radius: 999px</code>
          </article>
        </div>
      </section>
    </main>
  `,
};
