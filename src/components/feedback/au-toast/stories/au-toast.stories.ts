import { html } from 'lit';
import type { TemplateResult } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { TOAST_LIVE, TOAST_REGION_PLACEMENT, TOAST_VARIANT } from '../au-toast.constants';
import { showToast } from '../au-toast.service';
import type { ToastLive, ToastRegionPlacement, ToastVariant } from '../au-toast.types';
import './au-toast.stories.scss';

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
 * The Playground and Variants stories render `#before`, their trigger, `#after` and an `#outside`
 * button. They rely on the region that `showToast()` appends to `body`, unless their description
 * says otherwise. End-to-end tests resolve these ids.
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
          'Transient notifications through the `showToast()` service and one `au-toast-region` per document. The region owns the queue and the timers, announces each toast through the document live-region announcer, and moves into the topmost modal dialog so toasts stay usable there. The Playground places a region in markup to choose its placement and maximum.',
      },
    },
  },
} satisfies Meta<ToastStoryArgs>;

export default meta;
type Story = StoryObj<ToastStoryArgs>;

export const Playground: Story = {};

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

const usageHeading = (index: string, title: string, description: unknown) => html`
  <header class="toast-usage__heading">
    <span>${index}</span>
    <h2>${title}</h2>
    <p>${description}</p>
  </header>
`;

const sample = (label: string, content: unknown) => html`
  <article class="toast-usage__sample">
    ${content}
    <code>${label}</code>
  </article>
`;

/** Placement buttons use the region that exists, or create the one `showToast()` would create. */
const setPlacement = (placement: ToastRegionPlacement) => {
  let region = document.querySelector('au-toast-region');
  if (!region) {
    region = document.createElement('au-toast-region');
    document.body.append(region);
  }
  region.setAttribute('placement', placement);
};

export const Usage: Story = {
  parameters: { controls: { disable: true } },
  render: () => html`
    <main class="toast-usage">
      <header class="toast-usage__intro">
        <p class="toast-usage__eyebrow">FEEDBACK / TOAST</p>
        <h1>Using toasts</h1>
        <p>
          A toast is a transient notification shown with the <code>showToast()</code> service. One
          <code>au-toast-region</code> per document owns the queue and the timers and announces each
          toast through the document live-region announcer; it is created in <code>body</code> on
          the first call. Every demo below is live, so use the buttons.
        </p>
      </header>

      <section class="toast-usage__section" data-section="basic">
        ${usageHeading(
          '01 / BASIC',
          'Show a toast',
          html`Call <code>showToast({ message })</code>. At most three toasts are visible; the rest
            wait in the queue. A toast never takes focus, so typing in a field is not interrupted.`,
        )}
        <div class="toast-usage__grid">
          ${sample(
            'showToast({ variant, title, message })',
            trigger('save', 'Save', () => showToast(SAVED)),
          )}
          ${sample(
            'five calls, three visible',
            trigger('show-five', 'Show five', () => {
              for (let index = 1; index <= 5; index += 1) {
                showToast({ message: `Toast ${index} of 5.` });
              }
            }),
          )}
          ${sample(
            'called later, focus stays',
            html`
              ${trigger('show-later', 'Show later', () => {
                setTimeout(
                  () => showToast({ message: 'A toast that appears later.', duration: 0 }),
                  500,
                );
              })}
              <label>Name <input id="name" /></label>
            `,
          )}
        </div>
      </section>

      <section class="toast-usage__section" data-section="action">
        ${usageHeading(
          '02 / ACTION',
          'Offer an action',
          html`Pass <code>action</code> with a label and a handler for a single follow-up such as
            Undo. Activating it dismisses the toast.`,
        )}
        <div class="toast-usage__grid">
          ${sample(
            'action: { label, onAction }',
            trigger('show-action', 'Delete message', () =>
              showToast({
                message: 'Message deleted.',
                action: { label: 'Undo', onAction: () => undefined },
              }),
            ),
          )}
        </div>
      </section>

      <section class="toast-usage__section" data-section="duration">
        ${usageHeading(
          '03 / DURATION',
          'Choose how long it stays',
          html`<code>duration</code> is in milliseconds; <code>0</code> keeps the toast until it is
            dismissed. The timer pauses while the pointer rests on the toast or focus is in it.`,
        )}
        <div class="toast-usage__grid">
          ${sample(
            'duration: 2000',
            trigger('show-short', 'Show short toast', () =>
              showToast({ message: 'This toast lasts two seconds.', duration: 2000 }),
            ),
          )}
        </div>
      </section>

      <section class="toast-usage__section" data-section="placement">
        ${usageHeading(
          '04 / PLACEMENT',
          'Place the region',
          html`The region sets where toasts appear with <code>placement</code>. The default is
            <code>bottom-end</code>. Show a toast first, then pick a placement.`,
        )}
        <div class="toast-usage__stack">
          ${trigger('show', 'Show toast', () =>
            showToast({ message: 'Placed by the region.', duration: 0 }),
          )}
          <div class="toast-usage__row">
            ${Object.values(TOAST_REGION_PLACEMENT).map((placement) =>
              trigger(`place-${placement}`, placement, () => setPlacement(placement)),
            )}
          </div>
          <code>${`<au-toast-region placement="bottom-end">`}</code>
        </div>
      </section>

      <section class="toast-usage__section" data-section="in-dialog">
        ${usageHeading(
          '05 / IN A DIALOG',
          'Toasts under a modal dialog',
          html`While a modal <code>au-dialog</code> is open the region moves into it, so toasts stay
            visible, announced and clickable. It returns to <code>body</code> when the dialog
            closes.`,
        )}
        <div class="toast-usage__stack">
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
        </div>
      </section>

      <section class="toast-usage__section" data-section="nested-dialogs">
        ${usageHeading(
          '06 / NESTED DIALOGS',
          'The topmost modal wins',
          html`With dialogs stacked, the region follows the topmost modal and moves back one level
          at each close.`,
        )}
        <div class="toast-usage__stack">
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
        </div>
      </section>

      <section class="toast-usage__section" data-section="native-dialog">
        ${usageHeading(
          '07 / NATIVE DIALOG',
          'A light-DOM dialog element',
          html`A native <code>dialog</code> opened with <code>showModal()</code> gets the same
            treatment as <code>au-dialog</code>.`,
        )}
        <div class="toast-usage__stack">
          <button
            id="native-open"
            type="button"
            @click=${() =>
              (document.getElementById('native') as HTMLDialogElement | null)?.showModal()}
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
        </div>
      </section>

      <section class="toast-usage__section" data-section="non-modal-dialog">
        ${usageHeading(
          '08 / NON-MODAL DIALOG',
          'The region stays in the page',
          html`A <code>non-modal</code> dialog does not make the page inert, so the region does not
            move.`,
        )}
        <div class="toast-usage__stack">
          ${trigger('non-modal-open', 'Open dialog', openDialog('non-modal'))}
          <au-dialog id="non-modal" non-modal label="Notes">
            <p>A non-modal dialog does not make the page inert.</p>
            <au-button
              id="non-modal-toast"
              @click=${() => showToast({ ...FROM_DIALOG, message: 'Next to a non-modal dialog.' })}
              >Show toast</au-button
            >
          </au-dialog>
        </div>
      </section>

      <section class="toast-usage__section" data-section="focus">
        ${usageHeading(
          '09 / FOCUS',
          'Where focus goes when toasts leave',
          html`Tab reaches the toasts after the last control on the page. Dismissing the last one
          returns focus to the control that was focused before the region was entered.`,
        )}
        <div class="toast-usage__stack">
          ${trigger('show-two', 'Show two', () => {
            showToast({ message: 'First persistent toast.', duration: 0 });
            showToast({ message: 'Second persistent toast.', duration: 0 });
          })}
          <button id="outside" type="button">Outside</button>
        </div>
      </section>
    </main>
  `,
};
