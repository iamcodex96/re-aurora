import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { MENU_PLACEMENT } from '../au-menu.constants';
import './au-menu.stories.scss';

interface MenuStoryArgs {
  placement: (typeof MENU_PLACEMENT)[keyof typeof MENU_PLACEMENT];
  open: boolean;
}

type DialogElement = HTMLElement & { show(): Promise<void> };

const STAGE = 'display: grid; gap: 1rem; justify-items: start; padding: 2rem;';
/** Far from the trigger, so an outside click is a real light dismiss. */
const OUTSIDE = 'margin-block-start: 8rem;';

const showDialog = (id: string) => () =>
  void (document.getElementById(id) as DialogElement | null)?.show();

/** Shows the last `au-menu-select` of a menu in the paragraph that follows it. */
const reportSelect = (resultId: string) => (event: Event) => {
  const { value, checked } = (event as CustomEvent<{ value: string; checked: boolean | null }>)
    .detail;
  const target = document.getElementById(resultId);
  if (target)
    target.textContent = `au-menu-select: ${value}${checked === null ? '' : ` (checked: ${checked})`}`;
};

/**
 * The F3 items of the spec. Every id is prefixed, because all Usage sections share one document;
 * the Playground uses no prefix, and end-to-end tests resolve its ids.
 */
const actions = () => html`
  <au-menu-item value="rename">Rename</au-menu-item>
  <au-menu-item value="duplicate">Duplicate</au-menu-item>
  <hr />
  <au-menu-item type="checkbox" value="pin" checked>Pinned</au-menu-item>
  <au-menu-item value="delete" disabled>Delete</au-menu-item>
`;

/** A trigger and its menu, wired as the README says: `popovertarget`, `aria-haspopup` and `aria-labelledby`. */
const menuButton = (prefix: string, items = actions()) => html`
  <au-button id=${`${prefix}trigger`} popovertarget=${`${prefix}menu`} aria-haspopup="menu"
    >Actions</au-button
  >
  <au-menu id=${`${prefix}menu`} aria-labelledby=${`${prefix}trigger`}>${items}</au-menu>
`;

const meta = {
  title: 'Overlays/Menu',
  args: { placement: MENU_PLACEMENT.bottomStart, open: false },
  argTypes: {
    placement: { control: 'select', options: Object.values(MENU_PLACEMENT) },
    open: { control: 'boolean' },
  },
  /**
   * Renders, in DOM order: a native button before, the trigger, the menu, a native button after and
   * an outside button far from the trigger. End-to-end tests resolve these ids.
   */
  render: (args: MenuStoryArgs) => html`
    <div id="menu-playground" style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-button id="trigger" popovertarget="row-actions" aria-haspopup="menu">Actions</au-button>
      <au-menu
        id="row-actions"
        aria-labelledby="trigger"
        placement=${args.placement}
        ?open=${args.open}
        >${actions()}</au-menu
      >
      <button id="after" type="button">After</button>
      <button id="outside" type="button" style=${OUTSIDE}>Outside</button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'The APG menu button on the Popover API. Wire it from the trigger side with `popovertarget` and `aria-haspopup="menu"`, and name it with `aria-labelledby`. Focus moves into the menu on open; arrows, Home, End and typeahead move between items.',
      },
    },
  },
} satisfies Meta<MenuStoryArgs>;

export default meta;
type Story = StoryObj<MenuStoryArgs>;

export const Playground: Story = {};

const variant = (name: string, title: string, items: unknown) => html`
  <article class="menu-variants__item" data-variant=${name}>
    <au-button
      id=${`variant-${name}-trigger`}
      popovertarget=${`variant-${name}-menu`}
      aria-haspopup="menu"
      >${title}</au-button
    >
    <au-menu id=${`variant-${name}-menu`} aria-labelledby=${`variant-${name}-trigger`}
      >${items}</au-menu
    >
    <code>${name}</code>
  </article>
`;

/** One trigger and menu per treatment. Auto popovers close each other, so none is pre-opened. */
export const Variants: Story = {
  render: () => html`
    <div class="menu-variants">
      ${variant(
        'items',
        'Items',
        html`
          <au-menu-item value="rename"
            ><au-icon slot="start" icon="pencil" decorative></au-icon>Rename</au-menu-item
          >
          <au-menu-item value="copy"
            ><au-icon slot="start" icon="copy" decorative></au-icon>Copy<span slot="end"
              >Ctrl+C</span
            ></au-menu-item
          >
          <hr />
          <au-menu-item value="share">Share</au-menu-item>
        `,
      )}
      ${variant(
        'checkable',
        'Checkbox items',
        html`
          <au-menu-item type="checkbox" value="grid" checked>Grid</au-menu-item>
          <au-menu-item type="checkbox" value="list">List</au-menu-item>
          <au-menu-item type="checkbox" value="board" checked>Board</au-menu-item>
        `,
      )}
      ${variant(
        'radio',
        'Radio items',
        html`
          <au-menu-item type="radio" group="sort" value="asc" checked>Ascending</au-menu-item>
          <au-menu-item type="radio" group="sort" value="desc">Descending</au-menu-item>
          <hr />
          <au-menu-item type="radio" group="size" value="small">Small</au-menu-item>
          <au-menu-item type="radio" group="size" value="large" checked>Large</au-menu-item>
        `,
      )}
      ${variant(
        'disabled',
        'Disabled item',
        html`
          <au-menu-item value="open">Open</au-menu-item>
          <au-menu-item value="archive" disabled>Archive</au-menu-item>
          <au-menu-item type="checkbox" value="lock" disabled checked>Locked</au-menu-item>
        `,
      )}
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="menu-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="menu-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="menu-usage">
      <header class="menu-usage__intro">
        <p class="menu-usage__eyebrow">OVERLAYS / MENU</p>
        <h1>Using menus</h1>
        <p>
          <code>au-menu</code> is the menu button pattern on the Popover API. You wire it from the
          trigger with <code>popovertarget</code> and <code>aria-haspopup="menu"</code>, and you
          name it with <code>aria-labelledby</code>. Focus moves into the menu when it opens, arrows
          and typeahead move between the items, and activating an item runs
          <code>au-menu-select</code> and closes the menu. Every demo below is live.
        </p>
      </header>

      <section class="menu-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Commands in a menu',
          html`Enter, Space, a click or ArrowDown on the trigger opens the menu with focus on the
          first item (ArrowUp focuses the last one). Enter or a click on an item selects it and
          closes the menu. Escape returns to the trigger, and Tab moves on and closes it.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'au-menu-select',
            html`
              <div class="menu-usage__stage" @au-menu-select=${reportSelect('basic-result')}>
                ${menuButton('basic-')}
              </div>
              <p id="basic-result" class="menu-usage__result" aria-live="off">No selection yet.</p>
            `,
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="checkable">
        ${usageHeading(
          '02 / CHECKABLE',
          'Checkbox items',
          html`<code>type="checkbox"</code> flips <code>checked</code> on activation and dispatches
            <code>au-menu-select</code> with the new state. Space toggles it and keeps the menu
            open; Enter and a click close it.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'type="checkbox"',
            menuButton(
              'checkable-',
              html`
                <au-menu-item type="checkbox" value="grid" checked>Show grid</au-menu-item>
                <au-menu-item type="checkbox" value="rulers">Show rulers</au-menu-item>
                <au-menu-item type="checkbox" value="guides" checked>Show guides</au-menu-item>
              `,
            ),
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="radio">
        ${usageHeading(
          '03 / RADIO',
          'Radio items',
          html`<code>type="radio"</code> items with the same <code>group</code> are exclusive inside
            one menu. Items with another <code>group</code> are unaffected.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'type="radio" group="sort"',
            menuButton(
              'radio-',
              html`
                <au-menu-item type="radio" group="sort" value="asc" checked>Ascending</au-menu-item>
                <au-menu-item type="radio" group="sort" value="desc">Descending</au-menu-item>
                <hr />
                <au-menu-item type="radio" group="size" value="small">Small</au-menu-item>
                <au-menu-item type="radio" group="size" value="large" checked>Large</au-menu-item>
              `,
            ),
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="disabled">
        ${usageHeading(
          '04 / DISABLED',
          'Disabled items stay focusable',
          html`A disabled item is announced as unavailable, takes part in arrows and typeahead, and
            cannot be activated (APG). The menu writes <code>aria-disabled</code> from
            <code>disabled</code>.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'disabled',
            menuButton(
              'disabled-',
              html`
                <au-menu-item value="open">Open</au-menu-item>
                <au-menu-item value="archive" disabled>Archive</au-menu-item>
                <au-menu-item value="delete" disabled>Delete</au-menu-item>
              `,
            ),
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="separators">
        ${usageHeading(
          '05 / SEPARATORS',
          'Group items with a separator',
          html`An <code>hr</code>, an <code>au-divider</code> or any element with
            <code>role="separator"</code> is a valid child. Sections with
            <code>role="group"</code> are not supported.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            '<hr />',
            menuButton(
              'separators-',
              html`
                <au-menu-item value="undo">Undo</au-menu-item>
                <au-menu-item value="redo">Redo</au-menu-item>
                <hr />
                <au-menu-item value="cut">Cut</au-menu-item>
                <au-menu-item value="copy">Copy</au-menu-item>
                <au-menu-item value="paste">Paste</au-menu-item>
                <div role="separator"></div>
                <au-menu-item value="select-all">Select all</au-menu-item>
              `,
            ),
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="placements">
        ${usageHeading(
          '06 / PLACEMENTS',
          'Choose a side and an alignment',
          html`<code>placement</code> takes the same eight values as <code>au-popover</code>. The
            default is <code>bottom-start</code>, and the menu flips when there is no room.`,
        )}
        <div class="menu-usage__stack">
          <div role="radiogroup" aria-label="Placement" class="menu-usage__row">
            ${Object.values(MENU_PLACEMENT).map(
              (placement) => html`
                <label>
                  <input
                    type="radio"
                    name="placements-placement"
                    value=${placement}
                    ?checked=${placement === MENU_PLACEMENT.bottomStart}
                    @change=${(event: Event) => {
                      document
                        .getElementById('placements-menu')
                        ?.setAttribute('placement', (event.target as HTMLInputElement).value);
                    }}
                  />
                  ${placement}
                </label>
              `,
            )}
          </div>
          ${menuButton('placements-')}
          <code>${`placement="bottom-start"`}</code>
        </div>
      </section>

      <section class="menu-usage__section" data-section="labelled">
        ${usageHeading(
          '07 / LABELLED',
          'Name the menu',
          html`The menu is named by its trigger with <code>aria-labelledby</code> (the default), or
            by an <code>aria-label</code> when the trigger's text is not a good name. The menu never
            writes a name, and logs one warning when it has neither.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'aria-label="Row actions"',
            html`
              <au-button
                id="labelled-trigger"
                popovertarget="labelled-menu"
                aria-haspopup="menu"
                aria-label="More"
                >...</au-button
              >
              <au-menu id="labelled-menu" aria-label="Row actions">${actions()}</au-menu>
            `,
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="in-dialog">
        ${usageHeading(
          '08 / IN A DIALOG',
          'Inside a modal dialog',
          html`Put the trigger and the menu in the dialog's content, so the menu stays usable above
          the inert page. Escape closes the menu first and the dialog second.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'menu inside au-dialog',
            html`
              <au-button id="in-dialog-open" @click=${showDialog('in-dialog-dialog')}
                >Open dialog</au-button
              >
              <au-dialog id="in-dialog-dialog" label="Settings">
                <p>A menu used in a modal dialog lives inside the dialog's content.</p>
                ${menuButton('in-dialog-')}
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="rtl">
        ${usageHeading(
          '09 / RTL',
          'Right to left',
          html`Placements are logical, so <code>bottom-start</code> aligns to the right edge of the
            trigger under <code>dir="rtl"</code>, and the <code>start</code> and
            <code>end</code> slots of an item mirror.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            'dir="rtl"',
            html`
              <div dir="rtl" class="menu-usage__stage menu-usage__stage--rtl">
                ${menuButton(
                  'rtl-',
                  html`
                    <au-menu-item value="rename"
                      ><au-icon slot="start" icon="pencil" decorative></au-icon>Rename<span
                        slot="end"
                        >F2</span
                      ></au-menu-item
                    >
                    <au-menu-item type="checkbox" value="pin" checked>Pinned</au-menu-item>
                    <au-menu-item value="delete" disabled>Delete</au-menu-item>
                  `,
                )}
              </div>
            `,
          )}
        </div>
      </section>

      <section class="menu-usage__section" data-section="theming">
        ${usageHeading(
          '10 / THEMING',
          'Tokens and custom properties',
          html`The menu surface is opaque in every theme. Override
            <code>--aurora-menu-background</code>, <code>--aurora-menu-radius</code> or the
            <code>--aurora-menu-item-*</code> properties on the host.`,
        )}
        <div class="menu-usage__grid">
          ${sample(
            '--aurora-menu-radius: 0; --aurora-menu-item-focus-background',
            html`
              <au-button id="theming-trigger" popovertarget="theming-menu" aria-haspopup="menu"
                >Actions</au-button
              >
              <au-menu
                id="theming-menu"
                aria-labelledby="theming-trigger"
                style="--aurora-menu-radius: 0; --aurora-menu-item-focus-background: #fde68a; --aurora-menu-item-color: #1f2937;"
                >${actions()}</au-menu
              >
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
