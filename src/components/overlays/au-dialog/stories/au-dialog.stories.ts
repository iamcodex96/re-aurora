import { html, nothing } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { DIALOG_SIZE } from '../au-dialog.constants';

interface DialogStoryArgs {
  open: boolean;
  nonModal: boolean;
  label: string;
  closeLabel: string;
  noCloseButton: boolean;
  lightDismiss: boolean;
  size: (typeof DIALOG_SIZE)[keyof typeof DIALOG_SIZE];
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

/**
 * Every story except `Playground` renders: a native button before, the trigger, the dialog(s) and
 * a native button after. End-to-end tests resolve these ids.
 */
const stage = (stageId: string, dialogs: TemplateResult, trigger?: TemplateResult) => html`
  <div id=${stageId} style=${STAGE}>
    <button id="before" type="button">Before</button>
    ${
      trigger ??
      html`<au-button id="trigger" @click=${showDialog('dialog')}>Open dialog</au-button>`
    }
    ${dialogs}
    <button id="after" type="button">After</button>
  </div>
`;

const BODY = html`<p>
  This is the dialog body. Read the <a href="#help">help</a> page for more about this action.
</p>`;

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
    title: { control: 'text' },
    message: { control: 'text' },
  },
  render: (args: DialogStoryArgs) => html`
    <div id="dialog-playground" style=${STAGE}>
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
      >
        ${args.title ? html`<h2 slot="title">${args.title}</h2>` : nothing} ${args.message}
        ${deleteActions()}
      </au-dialog>
    </div>
  `,
  parameters: {
    docs: {
      description: {
        component:
          'A dialog on the native `<dialog>` element. Modal by default, with the native top layer, inert background, Escape and focus restore. It adds a deterministic initial focus and typed `au-before-close`, `au-open` and `au-close` events.',
      },
    },
  },
} satisfies Meta<DialogStoryArgs>;

export default meta;
type Story = StoryObj<DialogStoryArgs>;

export const Playground: Story = {};

export const Modal: Story = {
  render: () =>
    stage(
      'dialog-modal',
      html`
        <au-dialog id="dialog">
          <h2 slot="title">Delete file</h2>
          ${BODY} ${deleteActions()}
        </au-dialog>
      `,
    ),
};

export const Autofocus: Story = {
  render: () =>
    stage(
      'dialog-autofocus',
      html`
        <au-dialog id="dialog">
          <h2 slot="title">Delete file</h2>
          ${BODY}
          <label>Name <input id="name" autofocus /></label>
          ${deleteActions()}
        </au-dialog>
        <au-button id="trigger-aurora" @click=${showDialog('dialog-aurora')}
          >Open Aurora autofocus dialog</au-button
        >
        <au-dialog id="dialog-aurora">
          <h2 slot="title">Aurora Autofocus</h2>
          <au-input autofocus label="Name"></au-input>
          ${deleteActions('dialog-aurora')}
        </au-dialog>
      `,
    ),
};

export const WithoutCloseButton: Story = {
  name: 'Without Close Button',
  render: () =>
    stage(
      'dialog-without-close-button',
      html`
        <au-dialog id="dialog" no-close-button label="Confirm deletion">
          ${deleteActions()}
        </au-dialog>
      `,
    ),
};

export const Label: Story = {
  render: () =>
    stage(
      'dialog-label',
      html`
        <au-dialog id="dialog" label="Session settings">
          <p>Your session ends after 30 minutes of inactivity.</p>
        </au-dialog>
      `,
    ),
};

export const NonModal: Story = {
  name: 'Non Modal',
  render: () =>
    stage(
      'dialog-non-modal',
      html`
        <au-dialog id="dialog" non-modal>
          <h2 slot="title">Notes</h2>
          <p>Keep this open while you work on the page.</p>
        </au-dialog>
      `,
    ),
};

export const LightDismiss: Story = {
  name: 'Light Dismiss',
  render: () =>
    stage(
      'dialog-light-dismiss',
      html`
        <au-dialog id="dialog" light-dismiss>
          <h2 slot="title">Filters</h2>
          <p id="light-dismiss-text">Click outside this dialog to close it.</p>
        </au-dialog>
      `,
    ),
};

export const LongContent: Story = {
  name: 'Long Content',
  render: () =>
    stage(
      'dialog-long-content',
      html`
        <au-dialog id="dialog">
          <h2 slot="title">Terms</h2>
          ${Array.from(
            { length: 60 },
            (_, index) =>
              html`<p>
                Paragraph ${index + 1}. The quick brown fox jumps over the lazy dog, and the body
                scrolls while the header and the footer stay visible.
              </p>`,
          )}
          ${deleteActions()}
        </au-dialog>
      `,
    ),
};

export const Nested: Story = {
  render: () =>
    stage(
      'dialog-nested',
      html`
        <au-dialog id="outer">
          <h2 slot="title">Outer</h2>
          <p>The outer dialog opens another one.</p>
          <au-button id="inner-trigger" @click=${showDialog('inner')}>Open inner</au-button>
          <au-dialog id="inner">
            <h2 slot="title">Inner</h2>
            <p>The inner dialog stacks above the outer one.</p>
          </au-dialog>
        </au-dialog>
      `,
      html`<au-button id="trigger" @click=${showDialog('outer')}>Open dialog</au-button>`,
    ),
};

export const Sizes: Story = {
  render: () =>
    stage(
      'dialog-sizes',
      html`
        ${Object.values(DIALOG_SIZE).map(
          (size) => html`
            <au-button id=${`trigger-${size}`} @click=${showDialog(`dialog-${size}`)}
              >Open ${size}</au-button
            >
            <au-dialog id=${`dialog-${size}`} size=${size}>
              <h2 slot="title">${size} dialog</h2>
              <p>The maximum inline size follows the size property.</p>
            </au-dialog>
          `,
        )}
      `,
      html``,
    ),
};
