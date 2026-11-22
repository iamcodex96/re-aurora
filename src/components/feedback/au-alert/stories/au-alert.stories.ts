import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ICONS } from '../../../../foundations/icons/icon.constants';
import { ALERT_LIVE, ALERT_VARIANT } from '../au-alert.constants';

interface AlertStoryArgs {
  variant: (typeof ALERT_VARIANT)[keyof typeof ALERT_VARIANT];
  live: (typeof ALERT_LIVE)[keyof typeof ALERT_LIVE] | '';
  dismissible: boolean;
  title: string;
  message: string;
}

const STAGE = 'display: grid; gap: 1rem; max-width: 40rem; padding: 2rem;';

const meta = {
  title: 'Feedback/Alert',
  args: {
    variant: ALERT_VARIANT.info,
    live: '',
    dismissible: false,
    title: 'Heads up',
    message: 'Your changes are visible to your team.',
  },
  argTypes: {
    variant: { control: 'inline-radio', options: Object.values(ALERT_VARIANT) },
    live: { control: 'inline-radio', options: ['', ...Object.values(ALERT_LIVE)] },
    dismissible: { control: 'boolean' },
    title: { control: 'text' },
    message: { control: 'text' },
  },
  render: (args: AlertStoryArgs) => html`
    <div id="alert-playground" style=${STAGE}>
      <au-alert
        variant=${args.variant}
        live=${args.live || nothing}
        ?dismissible=${args.dismissible}
      >
        ${args.title ? html`<strong slot="title">${args.title}</strong>` : ''} ${args.message}
      </au-alert>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'An inline message about the status or outcome of something on the page. The variant sets the colors, the icon and the live-region role. It can be dismissed, and it never moves focus.',
      },
    },
  },
} satisfies Meta<AlertStoryArgs>;

export default meta;
type Story = StoryObj<AlertStoryArgs>;

export const Playground: Story = {};

const VARIANT_COPY = {
  [ALERT_VARIANT.info]: ['Information', 'A new version of this page is available.'],
  [ALERT_VARIANT.success]: ['Profile saved', 'Your changes are visible to your team.'],
  [ALERT_VARIANT.warning]: ['Storage almost full', 'You have used 95% of your storage.'],
  [ALERT_VARIANT.danger]: ['Payment failed', 'The card was declined. Try another card.'],
} as const;

export const Variants: Story = {
  render: () => html`
    <div id="alert-variants" style=${STAGE}>
      <button>Before</button>
      ${Object.values(ALERT_VARIANT).map(
        (variant) => html`
          <au-alert variant=${variant} dismissible>
            <strong slot="title">${VARIANT_COPY[variant][0]}</strong>
            ${VARIANT_COPY[variant][1]}
          </au-alert>
        `,
      )}
      <button>After</button>
    </div>
  `,
};

export const LiveRegions: Story = {
  name: 'Live Regions',
  render: () => html`
    <div id="alert-live-regions" style=${STAGE}>
      <au-alert variant=${ALERT_VARIANT.warning} live=${ALERT_LIVE.off}>
        <strong slot="title">Static callout</strong>
        This action cannot be undone.
      </au-alert>
      <au-alert variant=${ALERT_VARIANT.info} live=${ALERT_LIVE.assertive}>
        <strong slot="title">Session expiring</strong>
        You will be signed out in one minute.
      </au-alert>
      <au-alert variant=${ALERT_VARIANT.danger} live=${ALERT_LIVE.polite}>
        <strong slot="title">Sync problem</strong>
        Some changes could not be synced yet.
      </au-alert>
    </div>
  `,
};

export const WithoutTitle: Story = {
  name: 'Without Title',
  render: () => html`
    <div id="alert-without-title" style=${STAGE}>
      <au-alert variant=${ALERT_VARIANT.success}>Your changes were saved.</au-alert>
      <au-alert variant=${ALERT_VARIANT.danger} dismissible>The upload failed. Try again.</au-alert>
    </div>
  `,
};

export const CustomIcon: Story = {
  name: 'Custom Icon',
  render: () => html`
    <div id="alert-custom-icon" style=${STAGE}>
      <au-alert variant=${ALERT_VARIANT.info}>
        <au-icon slot="icon" icon=${ICONS.outline.star} decorative></au-icon>
        <strong slot="title">New feature</strong>
        Starred items now sync across devices.
      </au-alert>
    </div>
  `,
};

export const Dynamic: Story = {
  render: () => {
    let statusUpdates = 0;
    const status = () => document.querySelector<HTMLElement>('#dynamic-status');
    const insertDanger = () => {
      const alert = document.createElement('au-alert');
      alert.setAttribute('variant', ALERT_VARIANT.danger);
      alert.innerHTML = '<strong slot="title">Payment failed</strong>The card was declined.';
      document.querySelector('#dynamic-inserted')?.append(alert);
    };
    const setStatusText = () => {
      statusUpdates += 1;
      const alert = status();
      if (alert) alert.textContent = `Status update ${statusUpdates}`;
    };
    const switchVariant = () => {
      const alert = status();
      if (alert) {
        alert.setAttribute(
          'variant',
          alert.getAttribute('variant') === ALERT_VARIANT.danger
            ? ALERT_VARIANT.info
            : ALERT_VARIANT.danger,
        );
      }
    };
    return html`
      <div id="alert-dynamic" style=${STAGE}>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
          <button id="dynamic-insert" @click=${insertDanger}>Insert danger alert</button>
          <button id="dynamic-set-text" @click=${setStatusText}>Set status text</button>
          <button id="dynamic-switch-variant" @click=${switchVariant}>Switch variant</button>
        </div>
        <au-alert id="dynamic-status" variant=${ALERT_VARIANT.info}></au-alert>
        <div id="dynamic-inserted" style="display: grid; gap: 1rem;"></div>
      </div>
    `;
  },
};

export const Keyboard: Story = {
  render: () => html`
    <div id="alert-keyboard" style=${STAGE}>
      <h2 id="target" tabindex="-1">Messages</h2>
      <button>Before</button>
      <au-alert variant=${ALERT_VARIANT.info}>
        <strong slot="title">Read more</strong>
        Open the <a href="#details">details</a> for this change.
      </au-alert>
      <au-alert variant=${ALERT_VARIANT.success} dismissible>
        <strong slot="title">Saved</strong>
        Your changes were saved.
      </au-alert>
      <au-alert variant=${ALERT_VARIANT.danger} dismissible>
        <strong slot="title">Failed</strong>
        The upload failed.
      </au-alert>
      <button>After</button>
    </div>
  `,
};
