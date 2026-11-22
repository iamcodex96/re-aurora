import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TOOLTIP_PLACEMENT } from '../au-tooltip.constants';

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

/**
 * Every story except `Playground` renders, in DOM order: a native button before, the trigger, the
 * tooltip, a native button after, and an outside button far from the trigger. End-to-end tests
 * resolve these ids.
 */
const stage = (stageId: string, content: TemplateResult) => html`
  <div id=${stageId} style=${STAGE}>
    <button id="before" type="button">Before</button>
    ${content}
    <button id="after" type="button">After</button>
    <button id="outside" type="button" style=${OUTSIDE}>Outside</button>
  </div>
`;

const meta = {
  title: 'Overlays/Tooltip',
  args: { placement: TOOLTIP_PLACEMENT.top, open: false, text: 'Saves the file' },
  argTypes: {
    placement: { control: 'select', options: Object.values(TOOLTIP_PLACEMENT) },
    open: { control: 'boolean' },
    text: { control: 'text' },
  },
  render: (args: TooltipStoryArgs) => html`
    <div id="tooltip-playground" style=${STAGE}>
      <au-button id="trigger" aria-describedby="tip">Save</au-button>
      <au-tooltip id="tip" for="trigger" placement=${args.placement} ?open=${args.open}
        >${args.text}</au-tooltip
      >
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

export const Basic: Story = {
  render: () =>
    stage(
      'tooltip-basic',
      html`
        <au-button id="trigger" aria-describedby="tip">Save</au-button>
        <au-tooltip id="tip" for="trigger">Saves the file</au-tooltip>
      `,
    ),
};

export const NativeTrigger: Story = {
  name: 'Native Trigger',
  render: () =>
    stage(
      'tooltip-native-trigger',
      html`
        <button id="trigger" type="button" aria-describedby="tip">Save</button>
        <au-tooltip id="tip" for="trigger">Saves the file</au-tooltip>
      `,
    ),
};

/** The documented recipe: an icon-only button has an accessible name and a tooltip that shows it. */
export const IconButton: Story = {
  name: 'Icon Button',
  render: () =>
    stage(
      'tooltip-icon-button',
      html`
        <au-button id="trigger" aria-label="Save" aria-describedby="tip">
          <au-icon icon="save" decorative></au-icon>
        </au-button>
        <au-tooltip id="tip" for="trigger">Saves the file</au-tooltip>
      `,
    ),
};

/** One centered trigger with a tooltip per placement chosen by the control. */
export const Placements: Story = {
  render: () =>
    stage(
      'tooltip-placements',
      html`
        <div
          role="radiogroup"
          aria-label="Placement"
          style="display: flex; flex-wrap: wrap; gap: 0.5rem 1rem;"
        >
          ${Object.values(TOOLTIP_PLACEMENT).map(
            (placement) => html`
              <label>
                <input
                  type="radio"
                  name="placement"
                  value=${placement}
                  ?checked=${placement === TOOLTIP_PLACEMENT.top}
                  @change=${(event: Event) => {
                    document
                      .getElementById('tip')
                      ?.setAttribute('placement', (event.target as HTMLInputElement).value);
                  }}
                />
                ${placement}
              </label>
            `,
          )}
        </div>
        <au-button id="trigger" aria-describedby="tip">Save</au-button>
        <au-tooltip id="tip" for="trigger" placement="top">Saves the file</au-tooltip>
      `,
    ),
};

export const InDialog: Story = {
  name: 'In Dialog',
  render: () =>
    stage(
      'tooltip-in-dialog',
      html`
        <au-button id="dialog-open" @click=${showDialog('dialog')}>Open dialog</au-button>
        <au-dialog id="dialog" label="Settings">
          <p>A tooltip used in a modal dialog lives inside the dialog's content.</p>
          <au-button id="dialog-trigger" aria-describedby="tip">Save</au-button>
          <au-tooltip id="tip" for="dialog-trigger">Saves the file</au-tooltip>
        </au-dialog>
      `,
    ),
};
