import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { POPOVER_PLACEMENT } from '../au-popover.constants';
import './au-popover.stories.scss';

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
 * The popover content. Every id is prefixed, because all Usage sections share one document; the
 * Playground uses no prefix, and end-to-end tests resolve its ids.
 */
const filters = (prefix = '') => html`
  <h3>Filters</h3>
  <p>Narrow the list. See the <a id=${`${prefix}inside-link`} href="#x">help</a> page.</p>
  <button id=${`${prefix}inside`} type="button">Apply</button>
`;

const meta = {
  title: 'Overlays/Popover',
  args: { placement: POPOVER_PLACEMENT.bottomStart, open: false },
  argTypes: {
    placement: { control: 'select', options: Object.values(POPOVER_PLACEMENT) },
    open: { control: 'boolean' },
  },
  /**
   * Renders, in DOM order: a native button before, the trigger, the popover, a native button after
   * and an outside button far from the trigger. End-to-end tests resolve these ids.
   */
  render: (args: PopoverStoryArgs) => html`
    <div id="popover-playground" style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-button id="trigger" popovertarget="filters">Filters</au-button>
      <au-popover id="filters" placement=${args.placement} ?open=${args.open}
        >${filters()}</au-popover
      >
      <button id="after" type="button">After</button>
      <button id="outside" type="button" style=${OUTSIDE}>Outside</button>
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

/** One trigger and popover per placement. Auto popovers close each other, so none is pre-opened. */
export const Variants: Story = {
  render: () => html`
    <div class="popover-variants">
      ${Object.values(POPOVER_PLACEMENT).map(
        (placement) => html`
          <article class="popover-variants__item" data-placement=${placement}>
            <au-button
              id=${`variant-${placement}-trigger`}
              popovertarget=${`variant-${placement}-popover`}
              >${placement}</au-button
            >
            <au-popover id=${`variant-${placement}-popover`} placement=${placement}>
              <p>Placed <code>${placement}</code>.</p>
            </au-popover>
            <code>${`placement="${placement}"`}</code>
          </article>
        `,
      )}
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="popover-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="popover-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="popover-usage">
      <header class="popover-usage__intro">
        <p class="popover-usage__eyebrow">OVERLAYS / POPOVER</p>
        <h1>Using popovers</h1>
        <p>
          <code>au-popover</code> is a non-modal surface on the Popover API. You wire it from the
          trigger with <code>popovertarget</code>; the platform provides the top layer, Escape,
          light dismiss and focus return. The popover is anchored to its trigger and flips when
          there is no room. Every demo below is live, so use the buttons.
        </p>
      </header>

      <section class="popover-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Open from an au-button',
          html`Give the trigger <code>popovertarget</code> with the popover's id. Focus stays on the
            trigger; Tab enters the popover and Escape returns to the trigger. Clicking outside
            closes it.`,
        )}
        <div class="popover-usage__grid">
          ${sample(
            'popovertarget="basic-filters"',
            html`
              <div class="popover-usage__stage">
                <button id="basic-before" type="button">Before</button>
                <au-button id="basic-trigger" popovertarget="basic-filters">Filters</au-button>
                <au-popover id="basic-filters">${filters('basic-')}</au-popover>
                <button id="basic-after" type="button">After</button>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="popover-usage__section" data-section="native-trigger">
        ${usageHeading(
          '02 / NATIVE TRIGGER',
          'Open from a native button',
          html`A plain <code>button</code> with <code>popovertarget</code> works the same way.`,
        )}
        <div class="popover-usage__grid">
          ${sample(
            '<button popovertarget>',
            html`
              <button
                id="native-trigger-trigger"
                type="button"
                popovertarget="native-trigger-filters"
              >
                Filters
              </button>
              <au-popover id="native-trigger-filters">${filters('native-trigger-')}</au-popover>
            `,
          )}
        </div>
      </section>

      <section class="popover-usage__section" data-section="autofocus">
        ${usageHeading(
          '03 / AUTOFOCUS',
          'Move focus into the popover',
          html`A slotted control with <code>autofocus</code> receives focus when the popover opens.
            Closing it returns focus to the trigger.`,
        )}
        <div class="popover-usage__grid">
          ${sample(
            '<input autofocus>',
            html`
              <au-button id="autofocus-trigger" popovertarget="autofocus-filters"
                >Filters</au-button
              >
              <au-popover id="autofocus-filters">
                ${filters('autofocus-')}
                <label>Name <input id="autofocus-name" autofocus /></label>
              </au-popover>
            `,
          )}
        </div>
      </section>

      <section class="popover-usage__section" data-section="nested">
        ${usageHeading(
          '04 / NESTED',
          'A popover inside a popover',
          html`The inner popover lives in the outer one. Escape closes only the inner one; a click
          outside closes the outer one.`,
        )}
        <div class="popover-usage__grid">
          ${sample(
            'popover inside popover',
            html`
              <div class="popover-usage__stage popover-usage__stage--column">
                <button id="nested-outside" type="button">Outside</button>
                <au-button id="nested-trigger" popovertarget="nested-outer">Open outer</au-button>
                <au-popover id="nested-outer">
                  <p>The outer popover opens another one.</p>
                  <au-button id="nested-inner-trigger" popovertarget="nested-inner"
                    >Open inner</au-button
                  >
                  <au-popover id="nested-inner" placement="end"
                    ><p>The inner popover.</p></au-popover
                  >
                </au-popover>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="popover-usage__section" data-section="placements">
        ${usageHeading(
          '05 / PLACEMENTS',
          'Choose a side and an alignment',
          html`<code>placement</code> takes <code>top</code>, <code>bottom</code>,
            <code>start</code> or <code>end</code>, plus <code>-start</code> or
            <code>-end</code> alignment on the top and bottom sides. The default is
            <code>bottom-start</code>. Pick a value, then open the popover.`,
        )}
        <div class="popover-usage__stack">
          <div role="radiogroup" aria-label="Placement" class="popover-usage__row">
            ${Object.values(POPOVER_PLACEMENT).map(
              (placement) => html`
                <label>
                  <input
                    type="radio"
                    name="placements-placement"
                    value=${placement}
                    ?checked=${placement === POPOVER_PLACEMENT.bottomStart}
                    @change=${(event: Event) => {
                      document
                        .getElementById('placements-popover')
                        ?.setAttribute('placement', (event.target as HTMLInputElement).value);
                    }}
                  />
                  ${placement}
                </label>
              `,
            )}
          </div>
          <au-button id="placements-trigger" popovertarget="placements-popover">Filters</au-button>
          <au-popover id="placements-popover" placement="bottom-start"
            >${filters('placements-')}</au-popover
          >
          <code>${`placement="bottom-start"`}</code>
        </div>
      </section>

      <section class="popover-usage__section" data-section="in-dialog">
        ${usageHeading(
          '06 / IN A DIALOG',
          'Inside a modal dialog',
          html`Put the trigger and the popover in the dialog's content, so the popover stays usable
          above the inert page. Escape closes the popover first and the dialog second.`,
        )}
        <div class="popover-usage__grid">
          ${sample(
            'popover inside au-dialog',
            html`
              <au-button id="in-dialog-open" @click=${showDialog('in-dialog-dialog')}
                >Open dialog</au-button
              >
              <au-dialog id="in-dialog-dialog" label="Settings">
                <p>A popover used in a modal dialog lives inside the dialog's content.</p>
                <au-button id="in-dialog-trigger" popovertarget="in-dialog-filters"
                  >Filters</au-button
                >
                <au-popover id="in-dialog-filters">${filters('in-dialog-')}</au-popover>
              </au-dialog>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
