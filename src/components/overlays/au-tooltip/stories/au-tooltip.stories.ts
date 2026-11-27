import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TOOLTIP_PLACEMENT } from '../au-tooltip.constants';
import './au-tooltip.stories.scss';

interface TooltipStoryArgs {
  placement: (typeof TOOLTIP_PLACEMENT)[keyof typeof TOOLTIP_PLACEMENT];
  open: boolean;
  text: string;
}

type DialogElement = HTMLElement & { show(): Promise<void> };

const STAGE = 'display: grid; gap: 1rem; justify-items: start; padding: 2rem;';
/** Far from the trigger, so moving the pointer there ends the hover. */
const OUTSIDE = 'margin-block-start: 8rem;';

const showDialog = (id: string) => () =>
  void (document.getElementById(id) as DialogElement | null)?.show();

const TIP = 'Saves the file';

/** A native button before and after a trigger, so keyboard focus order can be seen and tested. */
const around = (section: string, trigger: TemplateResult) => html`
  <div class="tooltip-usage__stage">
    <button id=${`${section}-before`} type="button">Before</button>
    ${trigger}
    <button id=${`${section}-after`} type="button">After</button>
  </div>
`;

const meta = {
  title: 'Overlays/Tooltip',
  args: { placement: TOOLTIP_PLACEMENT.top, open: false, text: TIP },
  argTypes: {
    placement: { control: 'select', options: Object.values(TOOLTIP_PLACEMENT) },
    open: { control: 'boolean' },
    text: { control: 'text' },
  },
  /**
   * Renders, in DOM order: a native button before, the trigger, the tooltip, a native button after
   * and an outside button far from the trigger. End-to-end tests resolve these ids.
   */
  render: (args: TooltipStoryArgs) => html`
    <div id="tooltip-playground" style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-button id="trigger" aria-describedby="tip">Save</au-button>
      <au-tooltip id="tip" for="trigger" placement=${args.placement} ?open=${args.open}
        >${args.text}</au-tooltip
      >
      <button id="after" type="button">After</button>
      <button id="outside" type="button" style=${OUTSIDE}>Outside</button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A short, plain-text description of a trigger, shown on hover (after a delay) and on keyboard focus. You write both `for` on the tooltip and `aria-describedby` on the trigger. It never takes focus and has no events.',
      },
    },
  },
} satisfies Meta<TooltipStoryArgs>;

export default meta;
type Story = StoryObj<TooltipStoryArgs>;

export const Playground: Story = {};

/** One trigger and tooltip per placement. Hover or focus a button to show its tooltip. */
export const Variants: Story = {
  render: () => html`
    <div class="tooltip-variants">
      ${Object.values(TOOLTIP_PLACEMENT).map(
        (placement) => html`
          <article class="tooltip-variants__item" data-placement=${placement}>
            <au-button
              id=${`variant-${placement}-trigger`}
              aria-describedby=${`variant-${placement}-tip`}
              >${placement}</au-button
            >
            <au-tooltip
              id=${`variant-${placement}-tip`}
              for=${`variant-${placement}-trigger`}
              placement=${placement}
              >${TIP}</au-tooltip
            >
            <code>${`placement="${placement}"`}</code>
          </article>
        `,
      )}
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="tooltip-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="tooltip-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="tooltip-usage">
      <header class="tooltip-usage__intro">
        <p class="tooltip-usage__eyebrow">OVERLAYS / TOOLTIP</p>
        <h1>Using tooltips</h1>
        <p>
          <code>au-tooltip</code> is a short, plain-text description of a trigger. It shows on hover
          after a delay and on keyboard focus, never takes focus and has no events. You write both
          sides of the link: <code>for</code> on the tooltip and <code>aria-describedby</code> on
          the trigger. Hover or Tab to the buttons below.
        </p>
      </header>

      <section class="tooltip-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Describe an au-button',
          html`Point <code>for</code> at the trigger's id and <code>aria-describedby</code> back at
            the tooltip's id. Escape hides it until the trigger is reached again.`,
        )}
        <div class="tooltip-usage__grid">
          ${sample(
            'for="basic-trigger"',
            around(
              'basic',
              html`
                <au-button id="basic-trigger" aria-describedby="basic-tip">Save</au-button>
                <au-tooltip id="basic-tip" for="basic-trigger">${TIP}</au-tooltip>
              `,
            ),
          )}
        </div>
      </section>

      <section class="tooltip-usage__section" data-section="native-trigger">
        ${usageHeading(
          '02 / NATIVE TRIGGER',
          'Describe a native button',
          html`Any focusable element can be the trigger, such as a plain <code>button</code>.`,
        )}
        <div class="tooltip-usage__grid">
          ${sample(
            '<button aria-describedby>',
            around(
              'native-trigger',
              html`
                <button
                  id="native-trigger-trigger"
                  type="button"
                  aria-describedby="native-trigger-tip"
                >
                  Save
                </button>
                <au-tooltip id="native-trigger-tip" for="native-trigger-trigger">${TIP}</au-tooltip>
              `,
            ),
          )}
        </div>
      </section>

      <section class="tooltip-usage__section" data-section="icon-button">
        ${usageHeading(
          '03 / ICON BUTTON',
          'Name and describe an icon-only button',
          html`An icon-only button needs an accessible name, so give it <code>aria-label</code>. The
            tooltip then shows that name to sighted users as its description.`,
        )}
        <div class="tooltip-usage__grid">
          ${sample(
            'aria-label + aria-describedby',
            around(
              'icon-button',
              html`
                <au-button
                  id="icon-button-trigger"
                  aria-label="Save"
                  aria-describedby="icon-button-tip"
                >
                  <au-icon icon="save" decorative></au-icon>
                </au-button>
                <au-tooltip id="icon-button-tip" for="icon-button-trigger">${TIP}</au-tooltip>
              `,
            ),
          )}
        </div>
      </section>

      <section class="tooltip-usage__section" data-section="placements">
        ${usageHeading(
          '04 / PLACEMENTS',
          'Choose a side and an alignment',
          html`<code>placement</code> takes <code>top</code> (the default), <code>bottom</code>,
            <code>start</code> or <code>end</code>, plus <code>-start</code> or
            <code>-end</code> alignment on the top and bottom sides. Pick a value, then hover or
            focus the button.`,
        )}
        <div class="tooltip-usage__stack">
          <div role="radiogroup" aria-label="Placement" class="tooltip-usage__row">
            ${Object.values(TOOLTIP_PLACEMENT).map(
              (placement) => html`
                <label>
                  <input
                    type="radio"
                    name="placements-placement"
                    value=${placement}
                    ?checked=${placement === TOOLTIP_PLACEMENT.top}
                    @change=${(event: Event) => {
                      document
                        .getElementById('placements-tip')
                        ?.setAttribute('placement', (event.target as HTMLInputElement).value);
                    }}
                  />
                  ${placement}
                </label>
              `,
            )}
          </div>
          <au-button id="placements-trigger" aria-describedby="placements-tip">Save</au-button>
          <au-tooltip id="placements-tip" for="placements-trigger" placement="top"
            >${TIP}</au-tooltip
          >
          <code>${`placement="top"`}</code>
        </div>
      </section>

      <section class="tooltip-usage__section" data-section="in-dialog">
        ${usageHeading(
          '05 / IN A DIALOG',
          'Inside a modal dialog',
          html`Put the trigger and the tooltip in the dialog's content, so the tooltip stays visible
          above the inert page. Escape closes the tooltip first and the dialog second.`,
        )}
        <div class="tooltip-usage__grid">
          ${sample(
            'tooltip inside au-dialog',
            html`
              <au-button id="in-dialog-open" @click=${showDialog('in-dialog-dialog')}
                >Open dialog</au-button
              >
              <au-dialog id="in-dialog-dialog" label="Settings">
                <p>A tooltip used in a modal dialog lives inside the dialog's content.</p>
                <au-button id="in-dialog-trigger" aria-describedby="in-dialog-tip">Save</au-button>
                <au-tooltip id="in-dialog-tip" for="in-dialog-trigger">${TIP}</au-tooltip>
              </au-dialog>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
