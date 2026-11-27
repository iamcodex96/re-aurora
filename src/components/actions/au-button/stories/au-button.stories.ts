import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '../au-button.constants';
import './au-button.stories.scss';

interface ButtonStoryArgs {
  label: string;
  variant: (typeof BUTTON_VARIANTS)[keyof typeof BUTTON_VARIANTS];
  size: (typeof BUTTON_SIZES)[keyof typeof BUTTON_SIZES];
  disabled: boolean;
  loading: boolean;
}

const BUTTON_VARIANT_LIST = Object.values(BUTTON_VARIANTS);

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const meta = {
  title: 'Actions/Button',
  argTypes: {
    variant: { control: 'select', options: BUTTON_VARIANT_LIST },
    size: { control: 'inline-radio', options: Object.values(BUTTON_SIZES) },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    label: 'Save changes',
    variant: BUTTON_VARIANTS.primary,
    size: BUTTON_SIZES.medium,
    disabled: false,
    loading: false,
  },
  render: (args: ButtonStoryArgs) => html`
    <div class="button-story-stage">
      <au-button
        variant=${args.variant}
        size=${args.size}
        ?disabled=${args.disabled}
        ?loading=${args.loading}
      >
        ${args.label}
      </au-button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A native button with explicit variants, safe defaults, component-owned loading state, and themeable CSS custom properties. Use the theme toolbar to compare appearances.',
      },
    },
  },
} satisfies Meta<ButtonStoryArgs>;

export default meta;
type Story = StoryObj<ButtonStoryArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => html`
    <div class="button-story-grid">
      <div class="button-story-row">
        ${BUTTON_VARIANT_LIST.map(
          (variant) => html`<au-button variant=${variant}>${capitalize(variant)}</au-button>`,
        )}
      </div>
      <div class="button-story-row">
        <au-button>Available</au-button>
        <au-button disabled>Disabled</au-button>
        <au-button loading>Saving changes</au-button>
      </div>
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="button-usage__heading">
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
    ([key, value]) => `${key}=${String(value)}`,
  );
  logFormEvent(form, `submit: ${entries.join('&')}`);
};

const handleFormReset = (event: Event): void => {
  logFormEvent(event.currentTarget as HTMLFormElement, 'reset');
};

/** Flip `aria-pressed` on the clicked `au-button`: the consumer owns the toggle state. */
const flipPressed = (event: Event): void => {
  const button = (event.target as Element).closest('au-button');
  if (!button) return;
  button.setAttribute(
    'aria-pressed',
    button.getAttribute('aria-pressed') === 'true' ? 'false' : 'true',
  );
};

const toggleMenuList = (event: Event): void => {
  const button = event.currentTarget as HTMLElement;
  const list = document.getElementById('menu-list');
  if (!list) return;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  list.hidden = expanded;
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="button-usage">
      <header class="button-usage__intro">
        <p class="button-usage__eyebrow">ACTIONS / BUTTON</p>
        <h1>Using buttons</h1>
        <p>
          A button runs an action. It renders a native <code>&lt;button&gt;</code>, or an
          <code>&lt;a&gt;</code> when it has an <code>href</code>, so keyboard and assistive
          technology behavior comes from the platform. Icon-only buttons need an
          <code>aria-label</code>.
        </p>
      </header>

      <section class="button-usage__section" data-section="size">
        ${usageHeading(
          '01 / SIZE',
          'Size scale',
          html`Set <code>size</code> to <code>small</code>, <code>medium</code> (default) or
            <code>large</code>.`,
        )}
        <div class="button-usage__grid">
          ${Object.values(BUTTON_SIZES).map(
            (size) => html`
              <article class="button-usage__sample">
                <au-button size=${size}>${capitalize(size)}</au-button>
                <code>${`size="${size}"`}</code>
              </article>
            `,
          )}
        </div>
      </section>

      <section class="button-usage__section" data-section="states">
        ${usageHeading(
          '02 / STATES',
          'Disabled and loading',
          html`<code>disabled</code> applies native disabled behavior. <code>loading</code> shows an
            inline indicator, sets <code>aria-busy</code> and blocks activation while keeping the
            label.`,
        )}
        <div class="button-usage__grid">
          <article class="button-usage__sample">
            <au-button disabled>Unavailable</au-button>
            <code>disabled</code>
          </article>
          <article class="button-usage__sample">
            <au-button loading>Working</au-button>
            <code>loading</code>
          </article>
        </div>
      </section>

      <section class="button-usage__section" data-section="form">
        ${usageHeading(
          '03 / FORM ASSOCIATION',
          'Submit and reset',
          html`<code>type="submit"</code> and <code>type="reset"</code> act on the form that owns
            the button: an ancestor <code>&lt;form&gt;</code>, or the one named by
            <code>form</code>. A button inside a disabled <code>&lt;fieldset&gt;</code> is disabled
            too.`,
        )}
        <div class="button-usage__stack">
          <form
            id="button-main-form"
            class="button-usage__form"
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
            ></au-input>
            <fieldset id="button-disabled-fieldset" class="button-usage__fieldset" disabled>
              <legend>Disabled fieldset</legend>
              <au-button type="submit" variant="secondary">Submit from disabled fieldset</au-button>
            </fieldset>
            <div class="button-usage__row">
              <au-button type="submit">Submit</au-button>
              <au-button type="reset" variant="outline">Reset</au-button>
            </div>
            <output aria-live="polite"></output>
          </form>
          <form id="button-external-form" @submit=${handleFormSubmit} @reset=${handleFormReset}>
            <p>
              External form: the button below lives outside it
              (<code>form="button-external-form"</code>).
            </p>
            <output aria-live="polite"></output>
          </form>
          <div>
            <au-button type="submit" form="button-external-form" variant="ghost">
              Submit external form
            </au-button>
          </div>
        </div>
      </section>

      <section class="button-usage__section" data-section="toggle">
        ${usageHeading(
          '04 / TOGGLE',
          'Toggle button',
          html`Add <code>aria-pressed</code> (<code>true</code>, <code>false</code> or
            <code>mixed</code>) to make a toggle. The consumer owns the attribute; the click handler
            on this page flips it. The pressed state shows an inset ring, never color alone, and
            <code>mixed</code> shows an inset bar.`,
        )}
        <div id="button-toggle" class="button-usage__stack" @click=${flipPressed}>
          ${BUTTON_VARIANT_LIST.map(
            (variant) => html`
              <div class="button-usage__row">
                <au-button id=${`toggle-${variant}-on`} variant=${variant} aria-pressed="true">
                  ${capitalize(variant)} on
                </au-button>
                <au-button id=${`toggle-${variant}-off`} variant=${variant} aria-pressed="false">
                  ${capitalize(variant)} off
                </au-button>
              </div>
            `,
          )}
          <div class="button-usage__row">
            <au-button id="toggle-mixed" variant="secondary" aria-pressed="mixed"
              >Select all</au-button
            >
            <code>aria-pressed="mixed"</code>
          </div>
        </div>
      </section>

      <section class="button-usage__section" data-section="menu">
        ${usageHeading(
          '05 / MENU TRIGGER',
          'Disclosure and popover triggers',
          html`A menu trigger forwards <code>aria-expanded</code>, <code>aria-haspopup</code> and
            <code>aria-controls</code> to the inner button; the script on this page toggles the list
            and the attribute. An <code>au-popover</code> trigger sets only
            <code>popovertarget</code>: the platform owns its expanded state, so an
            <code>aria-expanded</code> written on the host is not forwarded.`,
        )}
        <div id="button-menu" class="button-usage__menu">
          <div class="button-usage__stack">
            <au-button
              id="menu-trigger"
              variant="outline"
              aria-expanded="false"
              aria-haspopup="menu"
              aria-controls="menu-list"
              @click=${toggleMenuList}
            >
              Actions
            </au-button>
            <ul id="menu-list" hidden>
              <li>Rename</li>
              <li>Duplicate</li>
              <li>Delete</li>
            </ul>
          </div>
          <div>
            <au-button id="popover-trigger" popovertarget="menu-popover" aria-expanded="false">
              Filters
            </au-button>
            <au-popover id="menu-popover">Filter options</au-popover>
          </div>
        </div>
      </section>

      <section class="button-usage__section" data-section="links">
        ${usageHeading(
          '06 / LINKS',
          'Buttons as links',
          html`With a non-blank <code>href</code>, <code>au-button</code> renders an
            <code>&lt;a&gt;</code>. <code>target="_blank"</code> adds a visually hidden "(opens in a
            new tab)" text, an icon and <code>rel="noopener noreferrer"</code>; localize the text
            with <code>new-tab-label</code>. A disabled or loading link has no <code>href</code> and
            is not focusable.`,
        )}
        <div id="button-links" class="button-usage__stack">
          <div class="button-usage__row">
            ${BUTTON_VARIANT_LIST.map(
              (variant) => html`
                <au-button id=${`link-${variant}`} variant=${variant} href="#links-target">
                  ${capitalize(variant)} link
                </au-button>
              `,
            )}
          </div>
          <div class="button-usage__row">
            ${BUTTON_VARIANT_LIST.map(
              (variant) => html`
                <au-button id=${`pair-button-${variant}`} variant=${variant}>Open docs</au-button>
                <au-button id=${`pair-link-${variant}`} variant=${variant} href="#links-target">
                  Open docs
                </au-button>
              `,
            )}
          </div>
          <div class="button-usage__row">
            <au-button
              id="link-new-tab"
              variant="outline"
              href="https://example.com"
              target="_blank"
            >
              Documentation
            </au-button>
            <au-button
              id="link-localized"
              variant="outline"
              href="https://example.com"
              target="_blank"
              new-tab-label="(s'ouvre dans un nouvel onglet)"
            >
              Documentation
            </au-button>
            <au-button id="link-disabled" href="#links-target" disabled>Disabled link</au-button>
            <au-button id="button-disabled" disabled>Disabled link</au-button>
            <au-button id="link-loading" href="#links-target" loading>Loading link</au-button>
            <au-button id="link-current" variant="ghost" href="#links-target" aria-current="page">
              Current page
            </au-button>
          </div>
          <p id="links-target">Link target</p>
        </div>
      </section>
    </main>
  `,
};
