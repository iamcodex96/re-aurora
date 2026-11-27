import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { ICONS } from '../../../../foundations/icons/icon.constants';
import { ALERT_LIVE, ALERT_VARIANT } from '../au-alert.constants';
import './au-alert.stories.scss';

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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="alert-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="alert-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

/** The Dynamic demo: nothing is rendered by Lit after the first paint, the buttons change the DOM. */
const dynamicDemo = () => {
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
    <div id="alert-dynamic" class="alert-usage__stack">
      <div class="alert-usage__row">
        <button id="dynamic-insert" @click=${insertDanger}>Insert danger alert</button>
        <button id="dynamic-set-text" @click=${setStatusText}>Set status text</button>
        <button id="dynamic-switch-variant" @click=${switchVariant}>Switch variant</button>
      </div>
      <au-alert id="dynamic-status" variant=${ALERT_VARIANT.info}></au-alert>
      <div id="dynamic-inserted" class="alert-usage__stack"></div>
    </div>
  `;
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="alert-usage">
      <header class="alert-usage__intro">
        <p class="alert-usage__eyebrow">FEEDBACK / ALERT</p>
        <h1>Using alerts</h1>
        <p>
          An alert is an inline message about the status or outcome of something on the page. The
          variant sets the colors, the icon and the live-region role, and the alert never moves
          focus.
        </p>
      </header>

      <section class="alert-usage__section" data-section="variant">
        ${usageHeading(
          '01 / VARIANT',
          'Info, success, warning and danger',
          html`Set <code>variant</code> to choose the meaning. <code>danger</code> is announced
            assertively; the others politely.`,
        )}
        <div class="alert-usage__grid">
          ${Object.values(ALERT_VARIANT).map((variant) =>
            sample(
              `variant="${variant}"`,
              html`<au-alert variant=${variant}>
                <strong slot="title">${VARIANT_COPY[variant][0]}</strong>
                ${VARIANT_COPY[variant][1]}
              </au-alert>`,
            ),
          )}
        </div>
      </section>

      <section class="alert-usage__section" data-section="title">
        ${usageHeading(
          '02 / TITLE',
          'With and without a title',
          html`Put a short heading in the <code>title</code> slot. Without one the title region is
            not displayed.`,
        )}
        <div class="alert-usage__grid">
          ${sample(
            'no title slot',
            html`<au-alert variant=${ALERT_VARIANT.success}>Your changes were saved.</au-alert>`,
          )}
          ${sample(
            'slot="title"',
            html`<au-alert variant=${ALERT_VARIANT.success}>
              <strong slot="title">Profile saved</strong>
              Your changes were saved.
            </au-alert>`,
          )}
        </div>
      </section>

      <section class="alert-usage__section" data-section="dismissible">
        ${usageHeading(
          '03 / DISMISSIBLE',
          'Let people close it',
          html`Add <code>dismissible</code> for a dismiss button. The cancelable
            <code>au-before-dismiss</code> event fires first, then the alert hides.`,
        )}
        <div class="alert-usage__grid">
          ${sample(
            'dismissible',
            html`<au-alert variant=${ALERT_VARIANT.danger} dismissible>
              The upload failed. Try again.
            </au-alert>`,
          )}
        </div>
      </section>

      <section class="alert-usage__section" data-section="icon">
        ${usageHeading(
          '04 / CUSTOM ICON',
          'Replace the variant icon',
          html`Slot an <code>au-icon</code> into <code>icon</code> to override the default icon of
            the variant.`,
        )}
        <div class="alert-usage__grid">
          ${sample(
            'slot="icon"',
            html`<au-alert variant=${ALERT_VARIANT.info}>
              <au-icon slot="icon" icon=${ICONS.outline.star} decorative></au-icon>
              <strong slot="title">New feature</strong>
              Starred items now sync across devices.
            </au-alert>`,
          )}
        </div>
      </section>

      <section class="alert-usage__section" data-section="live">
        ${usageHeading(
          '05 / LIVE REGIONS',
          'Override the announcement',
          html`Set <code>live</code> to <code>polite</code>, <code>assertive</code> or
            <code>off</code> to override the role the variant gives. <code>off</code> is a static
            callout, not a live region.`,
        )}
        <div class="alert-usage__grid">
          ${sample(
            `live="${ALERT_LIVE.off}"`,
            html`<au-alert variant=${ALERT_VARIANT.warning} live=${ALERT_LIVE.off}>
              <strong slot="title">Static callout</strong>
              This action cannot be undone.
            </au-alert>`,
          )}
          ${sample(
            `live="${ALERT_LIVE.assertive}"`,
            html`<au-alert variant=${ALERT_VARIANT.info} live=${ALERT_LIVE.assertive}>
              <strong slot="title">Session expiring</strong>
              You will be signed out in one minute.
            </au-alert>`,
          )}
          ${sample(
            `live="${ALERT_LIVE.polite}"`,
            html`<au-alert variant=${ALERT_VARIANT.danger} live=${ALERT_LIVE.polite}>
              <strong slot="title">Sync problem</strong>
              Some changes could not be synced yet.
            </au-alert>`,
          )}
        </div>
      </section>

      <section class="alert-usage__section" data-section="dynamic">
        ${usageHeading(
          '06 / DYNAMIC',
          'Change an alert after it is shown',
          html`An alert that is already connected announces new text, a new variant or a new
            <code>live</code> value. An empty alert paints nothing but keeps its live region, so
            fill it when there is something to say.`,
        )}
        ${dynamicDemo()}
      </section>

      <section class="alert-usage__section" data-section="keyboard">
        ${usageHeading(
          '07 / KEYBOARD',
          'Focus order',
          html`The alert host is never a tab stop. Tab reaches links inside it and the dismiss
            button; <kbd>Enter</kbd> or <kbd>Space</kbd> dismisses. Move focus in the
            <code>au-before-dismiss</code> handler if it should land somewhere specific.`,
        )}
        <div id="alert-keyboard" class="alert-usage__stack">
          <h3 id="target" tabindex="-1">Messages</h3>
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
      </section>
    </main>
  `,
};
