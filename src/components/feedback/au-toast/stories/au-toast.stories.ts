import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TOAST_LIVE, TOAST_REGION_PLACEMENT, TOAST_VARIANT } from '../au-toast.constants';
import { showToast } from '../au-toast.service';
import type { ToastLive, ToastRegionPlacement, ToastVariant } from '../au-toast.types';

interface ToastStoryArgs {
  message: string;
  title: string;
  variant: ToastVariant;
  duration: number;
  toastKey: string;
  live: ToastLive | '';
  announce: string;
  actionLabel: string;
  placement: ToastRegionPlacement;
  maxVisible: number;
}

type DialogElement = HTMLElement & { show(): Promise<void> };

const STAGE = 'display: grid; gap: 1rem; justify-items: start; padding: 2rem;';
const REGISTRY = Symbol.for('@re-code/aurora/toast-region');

/**
 * Every story renders `#before`, its trigger buttons, `#after` and an `#outside` button. They rely
 * on the region that `showToast()` appends to `body`, unless their description says otherwise.
 * End-to-end tests resolve these ids.
 */
const stage = (stageId: string, content: TemplateResult) => html`
  <div id=${stageId} style=${STAGE}>
    <button id="before" type="button">Before</button>
    ${content}
    <button id="after" type="button">After</button>
    <button id="outside" type="button">Outside</button>
  </div>
`;

const trigger = (id: string, label: string, onClick: () => void) =>
  html`<au-button id=${id} @click=${onClick}>${label}</au-button>`;

const openDialog = (id: string) => () =>
  void (document.getElementById(id) as DialogElement | null)?.show();

const SAVED = {
  variant: TOAST_VARIANT.success,
  title: 'Saved',
  message: 'report.pdf was saved.',
} as const;

const FROM_DIALOG = { title: 'Saved', message: 'From the dialog.', duration: 0 } as const;

const meta = {
  title: 'Feedback/Toast',
  args: {
    message: 'report.pdf was saved.',
    title: 'Saved',
    variant: TOAST_VARIANT.success,
    duration: 6000,
    toastKey: '',
    live: '',
    announce: '',
    actionLabel: '',
    placement: TOAST_REGION_PLACEMENT.bottomEnd,
    maxVisible: 3,
  },
  argTypes: {
    message: { control: 'text' },
    title: { control: 'text' },
    variant: { control: 'inline-radio', options: Object.values(TOAST_VARIANT) },
    duration: { control: 'number' },
    toastKey: { control: 'text' },
    live: { control: 'inline-radio', options: ['', ...Object.values(TOAST_LIVE)] },
    announce: { control: 'text' },
    actionLabel: { control: 'text' },
    placement: { control: 'select', options: Object.values(TOAST_REGION_PLACEMENT) },
    maxVisible: { control: 'number' },
  },
  // Each story leaves nothing behind: the region is removed from its home and unregistered.
  beforeEach: () => () => {
    document.querySelectorAll('au-toast-region').forEach((region) => region.remove());
    Reflect.deleteProperty(document, REGISTRY);
  },
  render: (args: ToastStoryArgs) => html`
    <au-toast-region placement=${args.placement} max-visible=${args.maxVisible}></au-toast-region>
    ${stage(
      'toast-playground',
      trigger('show', 'Show toast', () =>
        showToast({
          message: args.message,
          ...(args.title ? { title: args.title } : {}),
          variant: args.variant,
          duration: args.duration,
          ...(args.toastKey ? { key: args.toastKey } : {}),
          ...(args.live ? { live: args.live } : {}),
          ...(args.announce ? { announce: args.announce } : {}),
          ...(args.actionLabel ? { action: { label: args.actionLabel } } : {}),
        }),
      ),
    )}
  `,
  parameters: {
    docs: {
      description: {
        component:
          'Transient notifications through the `showToast()` service and one `au-toast-region` per document. The region owns the queue, the timers and always-connected live-region announcers, and it moves into the topmost modal dialog so toasts stay usable there. The Playground places a region in markup to choose its placement and maximum.',
      },
    },
  },
} satisfies Meta<ToastStoryArgs>;

export default meta;
type Story = StoryObj<ToastStoryArgs>;

export const Playground: Story = {};

export const Basic: Story = {
  render: () =>
    stage(
      'toast-basic',
      html`
        ${trigger('save', 'Save', () => showToast(SAVED))}
        ${trigger('show-two', 'Show two', () => {
          showToast({ message: 'First persistent toast.', duration: 0 });
          showToast({ message: 'Second persistent toast.', duration: 0 });
        })}
        ${trigger('show-five', 'Show five', () => {
          for (let index = 1; index <= 5; index += 1) {
            showToast({ message: `Toast ${index} of 5.` });
          }
        })}
        ${trigger('show-later', 'Show later', () => {
          setTimeout(() => showToast({ message: 'A toast that appears later.', duration: 0 }), 500);
        })}
        <label>Name <input id="name" /></label>
      `,
    ),
};

export const Variants: Story = {
  render: () => html`
    <au-toast-region max-visible="4"></au-toast-region>
    ${stage('toast-variants', html`<p>One persistent toast per variant. The region is in markup with <code>max-visible="4"</code>.</p>`)}
  `,
  play: () => {
    for (const variant of Object.values(TOAST_VARIANT)) {
      showToast({
        variant,
        message: `A ${variant} message.`,
        ...(variant === TOAST_VARIANT.danger ? {} : { title: `Title ${variant}` }),
        duration: 0,
      });
    }
  },
};

export const WithAction: Story = {
  name: 'With Action',
  render: () =>
    stage(
      'toast-with-action',
      trigger('show-action', 'Delete message', () =>
        showToast({
          message: 'Message deleted.',
          action: { label: 'Undo', onAction: () => undefined },
        }),
      ),
    ),
};

export const ShortDuration: Story = {
  name: 'Short Duration',
  render: () =>
    stage(
      'toast-short-duration',
      trigger('show-short', 'Show short toast', () =>
        showToast({ message: 'This toast lasts two seconds.', duration: 2000 }),
      ),
    ),
};

export const Placements: Story = {
  render: (args: ToastStoryArgs) => html`
    <au-toast-region id="region" placement=${args.placement}></au-toast-region>
    ${stage(
      'toast-placements',
      html`
        ${trigger('show', 'Show toast', () =>
          showToast({ message: 'Placed by the region.', duration: 0 }),
        )}
        ${Object.values(TOAST_REGION_PLACEMENT).map((placement) =>
          trigger(`place-${placement}`, placement, () =>
            document.getElementById('region')?.setAttribute('placement', placement),
          ),
        )}
        <p>
          The region is in markup. The <code>placement</code> control and the buttons set its
          <code>placement</code>.
        </p>
      `,
    )}
  `,
};

export const InDialog: Story = {
  name: 'In Dialog',
  render: () =>
    stage(
      'toast-in-dialog',
      html`
        ${trigger('page-toast', 'Page toast', () =>
          showToast({
            title: 'On the page',
            message: 'Shown before the dialog opens.',
            duration: 0,
          }),
        )}
        ${trigger('dialog-open', 'Open dialog', openDialog('dialog'))}
        <au-dialog id="dialog">
          <h2 slot="title">Toasts in a modal</h2>
          <p>Toasts keep working while this dialog is open.</p>
          <au-button id="dialog-toast" slot="actions" @click=${() => showToast(FROM_DIALOG)}
            >Show toast</au-button
          >
        </au-dialog>
      `,
    ),
};

export const NestedDialogs: Story = {
  name: 'Nested Dialogs',
  render: () =>
    stage(
      'toast-nested-dialogs',
      html`
        ${trigger('outer-open', 'Open outer', openDialog('outer'))}
        <au-dialog id="outer">
          <h2 slot="title">Outer</h2>
          <p>The outer dialog opens another one.</p>
          ${trigger('inner-open', 'Open inner', openDialog('inner'))}
          <au-dialog id="inner">
            <h2 slot="title">Inner</h2>
            <p>The inner dialog stacks above the outer one.</p>
            <au-button
              id="inner-toast"
              @click=${() => showToast({ ...FROM_DIALOG, message: 'From the inner dialog.' })}
              >Show toast</au-button
            >
          </au-dialog>
        </au-dialog>
      `,
    ),
};

export const NativeDialog: Story = {
  name: 'Native Dialog',
  render: () =>
    stage(
      'toast-native-dialog',
      html`
        <button
          id="native-open"
          type="button"
          @click=${() => (document.getElementById('native') as HTMLDialogElement | null)?.showModal()}
        >
          Open native dialog
        </button>
        <dialog id="native" aria-label="Native dialog">
          <p>A light-DOM dialog opened with <code>showModal()</code>.</p>
          <button
            id="native-toast"
            type="button"
            @click=${() => showToast({ ...FROM_DIALOG, message: 'From the native dialog.' })}
          >
            Show toast
          </button>
          <button
            id="native-close"
            type="button"
            @click=${() => (document.getElementById('native') as HTMLDialogElement | null)?.close()}
          >
            Close
          </button>
        </dialog>
      `,
    ),
};

export const NonModalDialog: Story = {
  name: 'Non Modal Dialog',
  render: () =>
    stage(
      'toast-non-modal-dialog',
      html`
        ${trigger('non-modal-open', 'Open dialog', openDialog('non-modal'))}
        <au-dialog id="non-modal" non-modal label="Notes">
          <p>A non-modal dialog does not make the page inert.</p>
          <au-button
            id="non-modal-toast"
            @click=${() => showToast({ ...FROM_DIALOG, message: 'Next to a non-modal dialog.' })}
            >Show toast</au-button
          >
        </au-dialog>
      `,
    ),
};
