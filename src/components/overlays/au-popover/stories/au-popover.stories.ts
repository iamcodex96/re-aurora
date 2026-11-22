import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { POPOVER_PLACEMENT } from '../au-popover.constants';

interface PopoverStoryArgs {
  placement: (typeof POPOVER_PLACEMENT)[keyof typeof POPOVER_PLACEMENT];
  open: boolean;
}

type DialogElement = HTMLElement & { show(): Promise<void> };

const STAGE = 'display: grid; gap: 1rem; justify-items: start; padding: 2rem;';
/** Far from the trigger, so an outside click is a real light dismiss. */
const OUTSIDE = 'margin-block-start: 8rem;';

const showDialog = (id: string) => () =>
  void (document.getElementById(id) as DialogElement | null)?.show();

/**
 * Every story except `Playground` renders, in DOM order: a native button before, the trigger, the
 * popover(s), a native button after, and an outside button far from the trigger. End-to-end tests
 * resolve these ids.
 */
const stage = (stageId: string, content: TemplateResult, style = STAGE) => html`
  <div id=${stageId} style=${style}>
    <button id="before" type="button">Before</button>
    ${content}
    <button id="after" type="button">After</button>
    <button id="outside" type="button" style=${OUTSIDE}>Outside</button>
  </div>
`;

const FILTERS = html`
  <h3>Filters</h3>
  <p>Narrow the list. See the <a id="inside-link" href="#x">help</a> page.</p>
  <button id="inside" type="button">Apply</button>
`;

const meta = {
  title: 'Overlays/Popover',
  args: { placement: POPOVER_PLACEMENT.bottomStart, open: false },
  argTypes: {
    placement: { control: 'select', options: Object.values(POPOVER_PLACEMENT) },
    open: { control: 'boolean' },
  },
  render: (args: PopoverStoryArgs) => html`
    <div id="popover-playground" style=${STAGE}>
      <au-button id="trigger" popovertarget="filters">Filters</au-button>
      <au-popover id="filters" placement=${args.placement} ?open=${args.open}
        >${FILTERS}</au-popover
      >
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A non-modal disclosure surface on the Popover API. Wire it from the trigger side with `popovertarget`, on a native button or on an `au-button`. The platform provides Escape, light dismiss, the top layer and focus return.',
      },
    },
  },
} satisfies Meta<PopoverStoryArgs>;

export default meta;
type Story = StoryObj<PopoverStoryArgs>;

export const Playground: Story = {};

export const Basic: Story = {
  render: () =>
    stage(
      'popover-basic',
      html`
        <au-button id="trigger" popovertarget="filters">Filters</au-button>
        <au-popover id="filters">${FILTERS}</au-popover>
      `,
    ),
};

export const NativeTrigger: Story = {
  name: 'Native Trigger',
  render: () =>
    stage(
      'popover-native-trigger',
      html`
        <button id="trigger" type="button" popovertarget="filters">Filters</button>
        <au-popover id="filters">${FILTERS}</au-popover>
      `,
    ),
};

export const Autofocus: Story = {
  render: () =>
    stage(
      'popover-autofocus',
      html`
        <au-button id="trigger" popovertarget="filters">Filters</au-button>
        <au-popover id="filters">
          ${FILTERS}
          <label>Name <input id="name" autofocus /></label>
        </au-popover>
      `,
    ),
};

export const Nested: Story = {
  render: () =>
    stage(
      'popover-nested',
      html`
        <au-button id="trigger" popovertarget="outer">Open outer</au-button>
        <au-popover id="outer">
          <p>The outer popover opens another one.</p>
          <au-button id="inner-trigger" popovertarget="inner">Open inner</au-button>
          <au-popover id="inner" placement="end"><p>The inner popover.</p></au-popover>
        </au-popover>
      `,
    ),
};

/**
 * One centered trigger and a placement control that lists all eight values in a row. The control
 * sets the popover's `placement`, so each value can be opened from the same trigger.
 */
export const Placements: Story = {
  render: () =>
    stage(
      'popover-placements',
      html`
        <div
          role="radiogroup"
          aria-label="Placement"
          style="display: flex; flex-wrap: wrap; gap: 0.5rem 1rem;"
        >
          ${Object.values(POPOVER_PLACEMENT).map(
            (placement) => html`
              <label>
                <input
                  type="radio"
                  name="placement"
                  value=${placement}
                  ?checked=${placement === POPOVER_PLACEMENT.bottomStart}
                  @change=${(event: Event) => {
                    const popover = document.getElementById('popover');
                    popover?.setAttribute('placement', (event.target as HTMLInputElement).value);
                  }}
                />
                ${placement}
              </label>
            `,
          )}
        </div>
        <au-button id="trigger" popovertarget="popover">Filters</au-button>
        <au-popover id="popover" placement="bottom-start">${FILTERS}</au-popover>
      `,
    ),
};

export const InDialog: Story = {
  name: 'In Dialog',
  render: () =>
    stage(
      'popover-in-dialog',
      html`
        <au-button id="dialog-open" @click=${showDialog('dialog')}>Open dialog</au-button>
        <au-dialog id="dialog" label="Settings">
          <p>A popover used in a modal dialog lives inside the dialog's content.</p>
          <au-button id="trigger" popovertarget="filters">Filters</au-button>
          <au-popover id="filters">${FILTERS}</au-popover>
        </au-dialog>
      `,
    ),
};
