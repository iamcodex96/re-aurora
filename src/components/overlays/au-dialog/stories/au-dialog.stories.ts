import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { DIALOG_PLACEMENT, DIALOG_SIZE } from '../au-dialog.constants';
import './au-dialog.stories.scss';

interface DialogStoryArgs {
  open: boolean;
  nonModal: boolean;
  label: string;
  closeLabel: string;
  noCloseButton: boolean;
  lightDismiss: boolean;
  size: (typeof DIALOG_SIZE)[keyof typeof DIALOG_SIZE];
  placement: (typeof DIALOG_PLACEMENT)[keyof typeof DIALOG_PLACEMENT];
  title: string;
  message: string;
}

type DialogElement = HTMLElement & {
  show(): Promise<void>;
  hide(returnValue?: string): Promise<void>;
};

const STAGE = 'display: grid; gap: 1rem; justify-items: start; padding: 2rem;';

/** Resolve a dialog by id at click time, so the handler never captures a stale element. */
const dialogById = (id: string): DialogElement | null =>
  document.getElementById(id) as DialogElement | null;
const showDialog = (id: string) => () => void dialogById(id)?.show();
const hideDialog = (id: string, value: string) => () => void dialogById(id)?.hide(value);

const BODY = html`<p>
  This is the dialog body. Read the <a href="#help">help</a> page for more about this action.
</p>`;

/** Every id in a section is prefixed with the section, because all sections share one document. */
const deleteActions = (id = 'dialog') => html`
  <au-button slot="actions" @click=${hideDialog(id, 'cancel')}>Cancel</au-button>
  <au-button slot="actions" @click=${hideDialog(id, 'delete')}>Delete</au-button>
`;

const meta = {
  title: 'Overlays/Dialog',
  args: {
    open: false,
    nonModal: false,
    label: '',
    closeLabel: 'Close',
    noCloseButton: false,
    lightDismiss: false,
    size: DIALOG_SIZE.medium,
    placement: DIALOG_PLACEMENT.center,
    title: 'Delete file',
    message: 'This cannot be undone.',
  },
  argTypes: {
    open: { control: 'boolean' },
    nonModal: { control: 'boolean' },
    label: { control: 'text' },
    closeLabel: { control: 'text' },
    noCloseButton: { control: 'boolean' },
    lightDismiss: { control: 'boolean' },
    size: { control: 'inline-radio', options: Object.values(DIALOG_SIZE) },
    placement: { control: 'inline-radio', options: Object.values(DIALOG_PLACEMENT) },
    title: { control: 'text' },
    message: { control: 'text' },
  },
  render: (args: DialogStoryArgs) => html`
    <div id="dialog-playground" style=${STAGE}>
      <button id="before" type="button">Before</button>
      <au-button id="trigger" @click=${showDialog('dialog')}>Open dialog</au-button>
      <au-dialog
        id="dialog"
        ?open=${args.open}
        ?non-modal=${args.nonModal}
        label=${args.label || nothing}
        close-label=${args.closeLabel || nothing}
        ?no-close-button=${args.noCloseButton}
        ?light-dismiss=${args.lightDismiss}
        size=${args.size}
        placement=${args.placement}
      >
        ${args.title ? html`<h2 slot="title">${args.title}</h2>` : nothing} ${args.message}
        ${deleteActions()}
      </au-dialog>
      <button id="after" type="button">After</button>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A dialog on the native `<dialog>` element. Modal by default, with the native top layer, inert background, Escape and focus restore. `placement` attaches it to an edge as a drawer. It adds a deterministic initial focus and typed `au-before-close`, `au-open` and `au-close` events. The Playground renders a native button before and after the trigger so focus and the inert background can be seen.',
      },
    },
  },
} satisfies Meta<DialogStoryArgs>;

export default meta;
type Story = StoryObj<DialogStoryArgs>;

export const Playground: Story = {};

const sizeLabel = (size: string) => `${size[0]?.toUpperCase()}${size.slice(1)}`;

/** The edge placements: a dialog with `placement="center"` is the default and has no drawer variant. */
const DRAWER_PLACEMENTS = [
  DIALOG_PLACEMENT.start,
  DIALOG_PLACEMENT.end,
  DIALOG_PLACEMENT.top,
  DIALOG_PLACEMENT.bottom,
] as const;

/** Modal and non-modal presentations and each size: one trigger per dialog, none pre-opened. */
const variantItem = (key: string, label: string, code: string, dialog: unknown) => html`
  <article class="dialog-variants__item" data-variant=${key}>
    <au-button id=${`variant-${key}-trigger`} @click=${showDialog(`variant-${key}-dialog`)}
      >${label}</au-button
    >
    ${dialog}
    <code>${code}</code>
  </article>
`;

export const Variants: Story = {
  render: () => html`
    <div class="dialog-variants">
      ${variantItem(
        'modal',
        'Open modal',
        '<au-dialog>',
        html`
          <au-dialog id="variant-modal-dialog">
            <h2 slot="title">Modal dialog</h2>
            <p>The page behind is inert until the dialog closes.</p>
          </au-dialog>
        `,
      )}
      ${variantItem(
        'non-modal',
        'Open non-modal',
        '<au-dialog non-modal>',
        html`
          <au-dialog id="variant-non-modal-dialog" non-modal>
            <h2 slot="title">Non-modal dialog</h2>
            <p>The page behind stays interactive while this is open.</p>
          </au-dialog>
        `,
      )}
      ${Object.values(DIALOG_SIZE).map((size) =>
        variantItem(
          size,
          `Open ${size}`,
          `<au-dialog size="${size}">`,
          html`
            <au-dialog id=${`variant-${size}-dialog`} size=${size}>
              <h2 slot="title">${sizeLabel(size)} dialog</h2>
              <p>The maximum inline size follows the size property.</p>
            </au-dialog>
          `,
        ),
      )}
      ${DRAWER_PLACEMENTS.map((placement) =>
        variantItem(
          `placement-${placement}`,
          `Open ${placement}`,
          `<au-dialog placement="${placement}">`,
          html`
            <au-dialog id=${`variant-placement-${placement}-dialog`} placement=${placement}>
              <h2 slot="title">${sizeLabel(placement)} drawer</h2>
              <p>The box is attached to the ${placement} edge of the viewport.</p>
            </au-dialog>
          `,
        ),
      )}
    </div>
  `,
};

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="dialog-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="dialog-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

const opener = (
  section: string,
  label = 'Open dialog',
  id = `${section}-trigger`,
  dialog = `${section}-dialog`,
) => html`<au-button id=${id} @click=${showDialog(dialog)}>${label}</au-button>`;

/** The README recipe: close the drawer when a link inside it is activated. */
const closeOnLink = (id: string) => (event: Event) => {
  const activated = event
    .composedPath()
    .some((node) => node instanceof HTMLAnchorElement && node.hasAttribute('href'));
  if (activated) void dialogById(id)?.hide();
};

/** The desktop copy of the sidebar. Its ids and its label differ from the drawer copy. */
const pageSidebar = () => html`
  <au-sidebar-nav id="drawer-navigation-page-sidebar" label="Sidebar">
    <au-nav-link href="#drawer-navigation-page-start">Start</au-nav-link>
    <au-nav-link href="#drawer-navigation-page-api">API</au-nav-link>
  </au-sidebar-nav>
`;

const topicLinks = (from: number, to: number) =>
  Array.from(
    { length: to - from + 1 },
    (_, index) =>
      html`<au-nav-link href=${`#drawer-navigation-drawer-topic-${from + index}`}
        >Topic ${from + index}</au-nav-link
      >`,
  );

/** The drawer copy: every group is closed and the current link is far down the `Chapters` group. */
const drawerSidebar = () => html`
  <au-sidebar-nav id="drawer-navigation-drawer-sidebar" label="Drawer navigation">
    <au-nav-group id="drawer-navigation-drawer-intro-group">
      <span slot="label">Introduction</span>
      <au-nav-link href="#drawer-navigation-drawer-welcome">Welcome</au-nav-link>
      <au-nav-link href="#drawer-navigation-drawer-goals">Goals</au-nav-link>
    </au-nav-group>
    <au-nav-group id="drawer-navigation-drawer-chapters-group">
      <span slot="label">Chapters</span>
      ${topicLinks(1, 44)}
      <au-nav-link
        id="drawer-navigation-drawer-current-link"
        href="#drawer-navigation-drawer-topic-45"
        aria-current="page"
        >Topic 45</au-nav-link
      >
      ${topicLinks(46, 50)}
    </au-nav-group>
  </au-sidebar-nav>
`;

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="dialog-usage">
      <header class="dialog-usage__intro">
        <p class="dialog-usage__eyebrow">OVERLAYS / DIALOG</p>
        <h1>Using dialogs</h1>
        <p>
          <code>au-dialog</code> wraps the native <code>dialog</code> element. It is modal by
          default: it opens in the top layer, makes the page inert, closes on Escape and returns
          focus to what opened it. Open it with <code>show()</code> from a click handler and close
          it with <code>hide(returnValue)</code>. Every demo below is live, so use the buttons.
        </p>
      </header>

      <section class="dialog-usage__section" data-section="modal">
        ${usageHeading(
          '01 / MODAL',
          'A modal dialog',
          html`Put a heading in <code>slot="title"</code>, the body in the default slot and buttons
            in <code>slot="actions"</code>. Initial focus lands on the close button.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'show() / hide(returnValue)',
            html`
              ${opener('modal')}
              <au-dialog id="modal-dialog">
                <h2 slot="title">Delete file</h2>
                ${BODY} ${deleteActions('modal-dialog')}
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="sizes">
        ${usageHeading(
          '02 / SIZES',
          'Choose a size',
          html`<code>size</code> sets the maximum inline size: <code>small</code>,
            <code>medium</code> (the default) or <code>large</code>. The dialog never exceeds the
            viewport.`,
        )}
        <div class="dialog-usage__grid">
          ${Object.values(DIALOG_SIZE).map((size) =>
            sample(
              `size="${size}"`,
              html`
                ${opener('sizes', `Open ${size}`, `sizes-trigger-${size}`, `sizes-dialog-${size}`)}
                <au-dialog id=${`sizes-dialog-${size}`} size=${size}>
                  <h2 slot="title">${size} dialog</h2>
                  <p>The maximum inline size follows the size property.</p>
                </au-dialog>
              `,
            ),
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="non-modal">
        ${usageHeading(
          '03 / NON-MODAL',
          'Keep the page interactive',
          html`<code>non-modal</code> opens the dialog without making the page inert, so the buttons
            around it keep working. Escape closes it only while focus is inside.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'non-modal',
            html`
              <div class="dialog-usage__stage">
                <button id="non-modal-before" type="button">Before</button>
                ${opener('non-modal')}
                <au-dialog id="non-modal-dialog" non-modal>
                  <h2 slot="title">Notes</h2>
                  <p>Keep this open while you work on the page.</p>
                </au-dialog>
                <button id="non-modal-after" type="button">After</button>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="light-dismiss">
        ${usageHeading(
          '04 / LIGHT DISMISS',
          'Close by clicking outside',
          html`<code>light-dismiss</code> closes a modal dialog when the backdrop is clicked. A
            press that starts inside the dialog and ends on the backdrop does not close it.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'light-dismiss',
            html`
              ${opener('light-dismiss')}
              <au-dialog id="light-dismiss-dialog" light-dismiss>
                <h2 slot="title">Filters</h2>
                <p id="light-dismiss-text">Click outside this dialog to close it.</p>
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="autofocus">
        ${usageHeading(
          '05 / AUTOFOCUS',
          'Choose where focus lands',
          html`A slotted control with <code>autofocus</code> receives focus when the dialog opens.
            <code>au-button</code> and <code>au-input</code> delegate focus, so
            <code>autofocus</code> on them focuses their inner control. Without any
            <code>autofocus</code>, focus lands on the close button.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            '<input autofocus>',
            html`
              ${opener('autofocus')}
              <au-dialog id="autofocus-dialog">
                <h2 slot="title">Delete file</h2>
                ${BODY}
                <label>Name <input id="autofocus-name" autofocus /></label>
                ${deleteActions('autofocus-dialog')}
              </au-dialog>
            `,
          )}
          ${sample(
            '<au-input autofocus>',
            html`
              ${opener(
                'autofocus',
                'Open Aurora autofocus dialog',
                'autofocus-trigger-aurora',
                'autofocus-dialog-aurora',
              )}
              <au-dialog id="autofocus-dialog-aurora">
                <h2 slot="title">Aurora Autofocus</h2>
                <au-input autofocus label="Name"></au-input>
                ${deleteActions('autofocus-dialog-aurora')}
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="label">
        ${usageHeading(
          '06 / LABEL',
          'Name a dialog without a title',
          html`Without a <code>slot="title"</code> heading, set <code>label</code> so the dialog has
            an accessible name.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'label="Session settings"',
            html`
              ${opener('label')}
              <au-dialog id="label-dialog" label="Session settings">
                <p>Your session ends after 30 minutes of inactivity.</p>
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="without-close-button">
        ${usageHeading(
          '07 / WITHOUT CLOSE BUTTON',
          'Force a choice',
          html`<code>no-close-button</code> hides the corner button, so only the actions you provide
            close the dialog. Initial focus lands on the dialog itself. Escape still closes it.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'no-close-button',
            html`
              ${opener('without-close-button')}
              <au-dialog id="without-close-button-dialog" no-close-button label="Confirm deletion">
                ${deleteActions('without-close-button-dialog')}
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="long-content">
        ${usageHeading(
          '08 / LONG CONTENT',
          'Scroll the body, not the dialog',
          html`The header and the actions stay visible while the body scrolls. A scrolling body is a
          keyboard-focusable region.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'the body scrolls',
            html`
              ${opener('long-content')}
              <au-dialog id="long-content-dialog">
                <h2 slot="title">Terms</h2>
                ${Array.from(
                  { length: 60 },
                  (_, index) =>
                    html`<p>
                      Paragraph ${index + 1}. The quick brown fox jumps over the lazy dog, and the
                      body scrolls while the header and the footer stay visible.
                    </p>`,
                )}
                ${deleteActions('long-content-dialog')}
              </au-dialog>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="nested">
        ${usageHeading(
          '09 / NESTED',
          'A dialog that opens a dialog',
          html`Place the inner dialog inside the outer one. Escape closes only the topmost, and
          focus returns to the control that opened it.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'dialog inside dialog',
            html`
              ${opener('nested', 'Open dialog', 'nested-trigger', 'nested-outer')}
              <au-dialog id="nested-outer">
                <h2 slot="title">Outer</h2>
                <p>The outer dialog opens another one.</p>
                <au-button id="nested-inner-trigger" @click=${showDialog('nested-inner')}
                  >Open inner</au-button
                >
                <au-dialog id="nested-inner">
                  <h2 slot="title">Inner</h2>
                  <p>The inner dialog stacks above the outer one.</p>
                </au-dialog>
              </au-dialog>
            `,
          )}
        </div>
      </section>
      <section class="dialog-usage__section" data-section="drawer">
        ${usageHeading(
          '10 / DRAWER',
          'Attach the dialog to an edge',
          html`<code>placement</code> is <code>start</code>, <code>end</code>, <code>top</code> or
            <code>bottom</code>. The box spans the whole cross axis and slides in from its edge.
            <code>start</code> and <code>end</code> follow the text direction and use
            <code>size</code>; <code>top</code> and <code>bottom</code> ignore it and take their
            height from <code>--aurora-dialog-drawer-block-size</code>. Focus, Escape, light dismiss
            and the events are those of the dialog. The page behind does not scroll while a modal
            drawer is open: add the scroll-lock rule from the README.`,
        )}
        <div class="dialog-usage__grid">
          ${DRAWER_PLACEMENTS.map((placement) =>
            sample(
              `placement="${placement}"`,
              html`
                ${opener(
                  'drawer',
                  `Open ${placement}`,
                  `drawer-trigger-${placement}`,
                  `drawer-dialog-${placement}`,
                )}
                <au-dialog id=${`drawer-dialog-${placement}`} placement=${placement} light-dismiss>
                  <h2 slot="title">${sizeLabel(placement)} drawer</h2>
                  ${
                    placement === DIALOG_PLACEMENT.start
                      ? Array.from(
                          { length: 40 },
                          (_, index) =>
                            html`<p>
                              Paragraph ${index + 1}. The body of a drawer scrolls on its own, and
                              it does not hand the scroll to the page behind it.
                            </p>`,
                        )
                      : html`<p>Attached to the ${placement} edge. Click outside to close it.</p>`
                  }
                  ${deleteActions(`drawer-dialog-${placement}`)}
                </au-dialog>
              `,
            ),
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="drawer-non-modal">
        ${usageHeading(
          '11 / NON-MODAL DRAWER',
          'A side panel next to the page',
          html`<code>non-modal placement="end"</code> fixes the panel to the inline-end edge at the
            full height of the viewport, with no backdrop. The page stays interactive and Escape
            closes the panel while focus is inside it.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'non-modal placement="end"',
            html`
              <div class="dialog-usage__stage">
                <button id="drawer-non-modal-before" type="button">Before</button>
                ${opener('drawer-non-modal', 'Open panel')}
                <au-dialog id="drawer-non-modal-dialog" non-modal placement="end">
                  <h2 slot="title">Telemetry</h2>
                  <p>Keep this panel open while you work on the page.</p>
                </au-dialog>
                <button id="drawer-non-modal-after" type="button">After</button>
              </div>
            `,
          )}
        </div>
      </section>

      <section class="dialog-usage__section" data-section="drawer-navigation">
        ${usageHeading(
          '12 / NAVIGATION DRAWER',
          'The docs sidebar in a drawer',
          html`Put <code>au-sidebar-nav</code> in <code>au-dialog placement="start"</code> on small
            screens. Keep the desktop sidebar and the drawer copy apart with distinct
            <code>label</code>s and ids. The current link is revealed inside the drawer when it
            opens, and a <code>click</code> listener closes the drawer when a link is activated.`,
        )}
        <div class="dialog-usage__grid">
          ${sample(
            'au-sidebar-nav inside placement="start"',
            html`
              <aside>${pageSidebar()}</aside>
              ${opener('drawer-navigation', 'Open navigation', 'drawer-navigation-open', 'drawer-navigation-dialog')}
              <au-dialog
                id="drawer-navigation-dialog"
                placement="start"
                label="Navigation"
                @click=${closeOnLink('drawer-navigation-dialog')}
              >
                ${drawerSidebar()}
              </au-dialog>
            `,
          )}
        </div>
      </section>
    </main>
  `,
};
