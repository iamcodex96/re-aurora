import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';

interface ButtonStoryArgs {
  label: string;
  variant: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size: 'small' | 'medium' | 'large';
  disabled: boolean;
  loading: boolean;
}

const meta = {
  title: 'Actions/Button',
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'danger'],
    },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    label: { control: 'text' },
  },
  args: {
    label: 'Save changes',
    variant: 'primary',
    size: 'medium',
    disabled: false,
    loading: false,
  },
  render: (args: ButtonStoryArgs) => html`
    <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; padding: 2rem;">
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
    <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 2rem;">
      <au-button variant="primary">Primary</au-button>
      <au-button variant="secondary">Secondary</au-button>
      <au-button variant="outline">Outline</au-button>
      <au-button variant="ghost">Ghost</au-button>
      <au-button variant="danger">Danger</au-button>
    </div>
  `,
};

export const States: Story = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding: 2rem;">
      <au-button>Available</au-button>
      <au-button disabled>Disabled</au-button>
      <au-button loading>Saving changes</au-button>
    </div>
  `,
};

export const FormAssociated: Story = {
  render: () => {
    const log = (form: HTMLFormElement | null, text: string): void => {
      const output = form?.querySelector('output');
      if (output) output.textContent = text;
    };

    const handleSubmit = (event: Event): void => {
      // Keep the Storybook iframe on the story page.
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const entries = Array.from(new FormData(form).entries()).map(
        ([key, value]) => `${key}=${String(value)}`,
      );
      log(form, `submit: ${entries.join('&')}`);
    };

    const handleReset = (event: Event): void => {
      log(event.currentTarget as HTMLFormElement, 'reset');
    };

    return html`
      <div style="display: grid; gap: 1.5rem; max-width: 28rem; padding: 2rem;">
        <form
          id="button-main-form"
          @submit=${handleSubmit}
          @reset=${handleReset}
          style="display: grid; gap: 1rem;"
        >
          <au-input
            name="email"
            type="email"
            label="Email address"
            default-value="person@example.com"
            autocomplete="email"
            required
          ></au-input>
          <fieldset
            id="button-disabled-fieldset"
            disabled
            style="display: grid; gap: 0.5rem; border: 1px solid var(--aurora-color-border); padding: 0.75rem;"
          >
            <legend>Disabled fieldset</legend>
            <au-button type="submit" variant="secondary">Submit from disabled fieldset</au-button>
          </fieldset>
          <div style="display: flex; gap: 0.75rem;">
            <au-button type="submit">Submit</au-button>
            <au-button type="reset" variant="outline">Reset</au-button>
          </div>
          <output aria-live="polite"></output>
        </form>
        <form id="button-external-form" @submit=${handleSubmit} @reset=${handleReset}>
          <p style="margin: 0 0 0.5rem;">External form: the button below lives outside it.</p>
          <output aria-live="polite"></output>
        </form>
        <div>
          <au-button type="submit" form="button-external-form" variant="ghost">
            Submit external form
          </au-button>
        </div>
      </div>
    `;
  },
};

const BUTTON_VARIANT_LIST = ['primary', 'secondary', 'outline', 'ghost', 'danger'] as const;

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

export const Toggle: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A toggle button is an `au-button` with `aria-pressed`. The consumer owns the attribute: the click handler below flips it on the host. The pressed state is shown with an inset ring, not by color alone. `mixed` shows an inset bar.',
      },
    },
  },
  render: () => {
    const flip = (event: Event): void => {
      const button = (event.target as Element).closest('au-button');
      if (!button) return;
      button.setAttribute(
        'aria-pressed',
        button.getAttribute('aria-pressed') === 'true' ? 'false' : 'true',
      );
    };

    return html`
      <div
        id="button-toggle"
        @click=${flip}
        style="display: grid; gap: 0.75rem; padding: 2rem; background: var(--aurora-color-canvas); color: var(--aurora-color-text);"
      >
        ${BUTTON_VARIANT_LIST.map(
          (variant) => html`
            <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
              <au-button id=${`toggle-${variant}-on`} variant=${variant} aria-pressed="true">
                ${capitalize(variant)} on
              </au-button>
              <au-button id=${`toggle-${variant}-off`} variant=${variant} aria-pressed="false">
                ${capitalize(variant)} off
              </au-button>
            </div>
          `,
        )}
        <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
          <au-button id="toggle-mixed" variant="secondary" aria-pressed="mixed"
            >Select all</au-button
          >
        </div>
      </div>
    `;
  },
};

export const MenuTrigger: Story = {
  name: 'Menu Trigger',
  parameters: {
    docs: {
      description: {
        story:
          'A disclosure or menu trigger forwards `aria-expanded`, `aria-haspopup` and `aria-controls` to the inner button. The script below toggles the list and the attribute. An `au-popover` trigger sets only `popovertarget`: the platform owns its expanded state, so an `aria-expanded` written on the host is not forwarded.',
      },
    },
  },
  render: () => {
    const toggleList = (event: Event): void => {
      const button = event.currentTarget as HTMLElement;
      const list = document.getElementById('menu-list');
      if (!list) return;
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      list.hidden = expanded;
    };

    return html`
      <div
        id="button-menu"
        style="display: flex; align-items: flex-start; gap: 2rem; flex-wrap: wrap; padding: 2rem; background: var(--aurora-color-canvas); color: var(--aurora-color-text);"
      >
        <div style="display: grid; gap: 0.5rem;">
          <au-button
            id="menu-trigger"
            variant="outline"
            aria-expanded="false"
            aria-haspopup="menu"
            aria-controls="menu-list"
            @click=${toggleList}
          >
            Actions
          </au-button>
          <ul id="menu-list" hidden style="margin: 0; padding-left: 1.25rem;">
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
    `;
  },
};

export const Links: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'With a non-blank `href`, `au-button` renders an `<a>` instead of a `<button>`. `target="_blank"` adds a visually hidden "(opens in a new tab)" text, an icon and `rel="noopener noreferrer"`. A disabled or loading link has no `href` and is not focusable.',
      },
    },
  },
  render: () => html`
    <div
      id="button-links"
      style="display: grid; gap: 1.25rem; padding: 2rem; background: var(--aurora-color-canvas); color: var(--aurora-color-text);"
    >
      <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
        ${BUTTON_VARIANT_LIST.map(
          (variant) => html`
            <au-button id=${`link-${variant}`} variant=${variant} href="#links-target">
              ${capitalize(variant)} link
            </au-button>
          `,
        )}
      </div>
      <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
        ${BUTTON_VARIANT_LIST.map(
          (variant) => html`
            <au-button id=${`pair-button-${variant}`} variant=${variant}>Open docs</au-button>
            <au-button id=${`pair-link-${variant}`} variant=${variant} href="#links-target">
              Open docs
            </au-button>
          `,
        )}
      </div>
      <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
        <au-button id="link-new-tab" variant="outline" href="https://example.com" target="_blank">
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
      <p id="links-target" style="margin: 0;">Link target</p>
    </div>
  `,
};
