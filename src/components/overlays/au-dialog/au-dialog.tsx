import {
  Component,
  Element,
  Event as StencilEvent,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import type { BuiltInIconName } from '../../../foundations/icons/icon.constants';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  DIALOG_CLOSE_REASON,
  DIALOG_DEFAULT_CLOSE_LABEL,
  DIALOG_PLACEMENT,
  DIALOG_SIZE,
  isDialogPlacement,
  isDialogSize,
} from './au-dialog.constants';
import type {
  AuDialogBeforeCloseDetail,
  AuDialogCloseDetail,
  DialogBeforeCloseReason,
  DialogCloseReason,
  DialogPlacement,
  DialogSize,
} from './au-dialog.types';

const CLOSE_ICON = 'x' satisfies BuiltInIconName;

let instanceCounter = 0;

/** What the component knows about the close it is about to complete (or has just completed). */
interface CloseInfo {
  reason: DialogCloseReason;
  returnValue: string;
}

@Component({
  tag: 'au-dialog',
  styleUrl: 'au-dialog.scss',
  shadow: true,
})
export class AuDialog {
  @Element() host!: HTMLElement;

  /** Open state and its single source of truth. The component sets it to `false` when it closes itself. */
  @Prop({ reflect: true, mutable: true }) open = false;

  /** Opens with `show()` instead of `showModal()`. Read when the dialog opens. */
  @Prop({ reflect: true, attribute: 'non-modal' }) nonModal = false;

  /** Accessible name. Trimmed. When non-empty it overrides the title slot. */
  @Prop() label?: string;

  /** Accessible name of the close button. Trimmed; empty or whitespace falls back to `Close`. */
  @Prop({ attribute: 'close-label' }) closeLabel: string = DIALOG_DEFAULT_CLOSE_LABEL;

  /** Hides the built-in close button. Escape still closes. */
  @Prop({ reflect: true, attribute: 'no-close-button' }) noCloseButton = false;

  /** A click on the backdrop closes a modal dialog. Ignored when `non-modal` is set. */
  @Prop({ reflect: true, attribute: 'light-dismiss' }) lightDismiss = false;

  /** Maximum inline size. Unsupported values render as `medium`. */
  @Prop({ reflect: true }) size: DialogSize = DIALOG_SIZE.medium;

  /**
   * Where the box sits: the center (a dialog), or attached to an edge (a drawer). `start` and `end`
   * mirror under RTL. Pure presentation: it applies live, calls no native method and fires nothing.
   * Unsupported values render as `center`.
   */
  @Prop({ reflect: true }) placement: DialogPlacement = DIALOG_PLACEMENT.center;

  // `au-before-close` is dispatched by hand in `dispatchBeforeClose`, not through an emitter: its
  // `cancelable` flag varies per event (a platform-forced Escape is not cancelable), and Stencil
  // fixes `cancelable` per emitter. It fires before a close the dialog starts (Escape, the close
  // button or a backdrop click) and never for `open = false` or `hide()`.

  /** Fires after every real open, once initial focus is placed. */
  @StencilEvent({ eventName: 'au-open', bubbles: true, composed: true, cancelable: false })
  auOpen!: EventEmitter<void>;

  /** Fires after every real close, when the native `close` event arrives. */
  @StencilEvent({ eventName: 'au-close', bubbles: true, composed: true, cancelable: false })
  auClose!: EventEmitter<AuDialogCloseDetail>;

  /** True while the title slot has an assigned element. */
  @State() private hasTitle = false;

  /** True while the actions slot has an assigned element. */
  @State() private hasActions = false;

  /** True while the body overflows its box. It then becomes a keyboard-focusable scroll region. */
  @State() private bodyScrollable = false;

  private readonly titleId = `au-dialog-title-${++instanceCounter}`;
  private warnedNoName = false;
  private dialogElement: HTMLDialogElement | undefined;
  private closeButtonElement: HTMLButtonElement | undefined;
  private bodyElement: HTMLElement | undefined;
  private bodyObserver: ResizeObserver | undefined;
  private loaded = false;
  /** True while the component believes the native dialog is shown. It is the single bookkeeping flag. */
  private shown = false;
  /** The mode captured when the dialog last opened (D2). Only the next open changes it. */
  private openedNonModal = false;
  /** Reason and return value of a close the component has started and not yet reported. */
  private closeInfo: CloseInfo | undefined;
  /** Reason of a close that the platform performs after a `cancel` it did not let the page stop. */
  private platformReason: DialogBeforeCloseReason | undefined;
  /** A component-started close is waiting for its microtask commit. */
  private closePending = false;
  /** An internal close/show cycle (reconnect) is running: its `close` event is not a transition. */
  private resyncing = false;
  private pointerDownOnBackdrop = false;

  /** Sets `open = true`. Does nothing when the dialog is already open. */
  @Method()
  async show(): Promise<void> {
    if (this.open) return;
    this.open = true;
  }

  /** Sets `open = false` and closes with `returnValue`. Does nothing when the dialog is already closed. */
  @Method()
  async hide(returnValue?: string): Promise<void> {
    if (!this.open) return;
    this.closeInfo = { reason: DIALOG_CLOSE_REASON.api, returnValue: returnValue ?? '' };
    this.open = false;
  }

  @Watch('placement')
  placementChanged(): void {
    this.checkPlacement();
  }

  @Watch('open')
  openChanged(): void {
    if (this.loaded) this.syncNative();
  }

  connectedCallback(): void {
    // The first connection is handled by componentDidLoad. Later ones re-show an open dialog.
    if (!this.loaded) return;
    this.observeBody();
    if (!this.open) return;
    if (this.shown) this.reshow();
    else this.syncNative();
  }

  disconnectedCallback(): void {
    this.bodyObserver?.disconnect();
    this.bodyObserver = undefined;
  }

  componentWillLoad(): void {
    this.syncContent();
    this.checkPlacement();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.observeBody();
    if (this.open) this.syncNative();
  }

  componentDidRender(): void {
    if (this.accessibleLabel || this.hasTitle || this.warnedNoName) return;
    this.warnedNoName = true;
    console.warn(
      '[au-dialog] The dialog has no accessible name. Set the "label" attribute or provide content in the "title" slot.',
    );
  }

  private get safeSize(): DialogSize {
    return isDialogSize(this.size) ? this.size : DIALOG_SIZE.medium;
  }

  private get safePlacement(): DialogPlacement {
    return isDialogPlacement(this.placement) ? this.placement : DIALOG_PLACEMENT.center;
  }

  private checkPlacement(): void {
    if (isDialogPlacement(this.placement)) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-dialog:placement',
      `[au-dialog] The placement "${String(this.placement)}" is not supported. Use "center", "start", "end", "top" or "bottom". It renders as "center".`,
    );
  }

  private get accessibleLabel(): string {
    return typeof this.label === 'string' ? this.label.trim() : '';
  }

  private get safeCloseLabel(): string {
    const label = typeof this.closeLabel === 'string' ? this.closeLabel.trim() : '';
    return label || DIALOG_DEFAULT_CLOSE_LABEL;
  }

  /** What is assigned to the title and actions slots. Only elements count, as in au-alert. */
  private syncContent = (): void => {
    let title = false;
    let actions = false;
    for (const node of Array.from(this.host.childNodes)) {
      if (node.nodeType !== 1) continue;
      const slot = (node as Element).getAttribute('slot');
      if (slot === 'title') title = true;
      else if (slot === 'actions') actions = true;
    }
    this.hasTitle = title;
    this.hasActions = actions;
  };

  /** Tracks whether the body overflows, so that a scrollable body can be reached with the keyboard. */
  private observeBody(): void {
    if (this.bodyObserver || !this.bodyElement || typeof ResizeObserver === 'undefined') return;
    this.bodyObserver = new ResizeObserver(this.measureBody);
    this.bodyObserver.observe(this.bodyElement);
  }

  private measureBody = (): void => {
    const body = this.bodyElement;
    this.bodyScrollable =
      Boolean(body) && (body as HTMLElement).scrollHeight > (body as HTMLElement).clientHeight;
  };

  /** Applies `open` to the native dialog. The only place that opens or closes it. */
  private syncNative(): void {
    const dialog = this.dialogElement;
    if (!dialog || !this.host.isConnected) return;

    if (this.open && !this.shown) {
      this.closeInfo = undefined;
      this.platformReason = undefined;
      this.openedNonModal = this.nonModal;
      this.showNative(dialog);
      this.shown = true;
      this.focusInitial(dialog);
      this.auOpen.emit();
    } else if (!this.open && this.shown) {
      const info = this.closeInfo ?? { reason: DIALOG_CLOSE_REASON.api, returnValue: '' };
      this.closeInfo = info;
      this.shown = false;
      dialog.close(info.returnValue);
    }
  }

  private showNative(dialog: HTMLDialogElement): void {
    // Set synchronously: the render that follows cannot be waited for, and the layout must not jump.
    dialog.classList.toggle('dialog--non-modal', this.openedNonModal);
    if (this.openedNonModal) dialog.show();
    else dialog.showModal();
  }

  /** Re-show after the host was moved in the DOM. It is not a transition: no events. */
  private reshow(): void {
    const dialog = this.dialogElement;
    if (!dialog) return;
    this.resyncing = true;
    try {
      if (dialog.open) dialog.close();
    } finally {
      this.resyncing = false;
    }
    this.showNative(dialog);
  }

  /** D6: the first light-DOM `autofocus` descendant, else the close button, else the dialog itself. */
  private focusInitial(dialog: HTMLDialogElement): void {
    const candidate = Array.from(this.host.querySelectorAll<HTMLElement>('[autofocus]')).find(
      (element) => element.closest('au-dialog') === this.host,
    );
    if (candidate) {
      candidate.focus();
      const root = candidate.getRootNode() as Document | ShadowRoot;
      if (root.activeElement === candidate) return;
    }
    (this.closeButtonElement ?? dialog).focus();
  }

  /**
   * Dispatches `au-before-close`, then closes unless the listener canceled it. The state change is
   * committed in a microtask so that `hide()` called from a listener (an async Stencil method) wins.
   * Returns false when the close did not go ahead.
   */
  private requestClose(reason: DialogBeforeCloseReason, nativeCancelable: boolean): boolean {
    if (!this.open || this.closePending) return false;
    const event = this.dispatchBeforeClose(reason, nativeCancelable);
    if (event.defaultPrevented) return false;
    if (!nativeCancelable) {
      this.platformReason = reason;
      return true;
    }
    this.closePending = true;
    queueMicrotask(() => {
      this.closePending = false;
      if (!this.open) return;
      this.closeInfo = { reason, returnValue: '' };
      this.open = false;
    });
    return true;
  }

  private dispatchBeforeClose(reason: DialogBeforeCloseReason, cancelable: boolean): Event {
    const EventConstructor = this.host.ownerDocument.createEvent('CustomEvent').constructor as {
      new (type: string, init?: CustomEventInit<AuDialogBeforeCloseDetail>): CustomEvent;
    };
    const event = new EventConstructor('au-before-close', {
      bubbles: true,
      composed: true,
      cancelable,
      detail: { reason },
    });
    this.host.dispatchEvent(event);
    return event;
  }

  /** Native Escape on a modal dialog (D3). */
  private handleCancel = (event: Event): void => {
    if (!this.open) return;
    const proceeded = this.requestClose(DIALOG_CLOSE_REASON.escape, event.cancelable);
    // Only a consumer cancel prevents the native cancel. Otherwise the native path stays intact.
    if (!proceeded && event.cancelable && this.open && !this.closePending) event.preventDefault();
  };

  /** Escape inside a non-modal dialog (D4). A modal dialog is handled by `cancel`. */
  private handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || !this.nonModal || !this.open) return;
    if (this.requestClose(DIALOG_CLOSE_REASON.escape, true)) event.preventDefault();
  };

  private handleCloseButtonClick = (): void => {
    this.requestClose(DIALOG_CLOSE_REASON.closeButton, true);
  };

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownOnBackdrop = event.target === this.dialogElement && this.isOutside(event);
  };

  /** D5: light dismiss needs the press and the click to both land on the backdrop. */
  private handleClick = (event: MouseEvent): void => {
    const startedOnBackdrop = this.pointerDownOnBackdrop;
    this.pointerDownOnBackdrop = false;
    if (!this.lightDismiss || this.nonModal) return;
    if (!startedOnBackdrop || event.target !== this.dialogElement || !this.isOutside(event)) return;
    this.requestClose(DIALOG_CLOSE_REASON.backdrop, true);
  };

  /** True when the pointer is outside the dialog's border box, that is, on `::backdrop`. */
  private isOutside(event: MouseEvent): boolean {
    const rect = this.dialogElement?.getBoundingClientRect();
    if (!rect) return false;
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  /** The native `close` event: the one place that reports a real close. */
  private handleClose = (): void => {
    const dialog = this.dialogElement;
    // An internal re-sync, or a close event that arrives after the dialog was shown again.
    if (this.resyncing || !dialog || dialog.open) return;

    let info = this.closeInfo;
    if (!info) {
      // A close the component did not start: the platform closed it (after a cancel) or a consumer
      // called the native method. Anything else is a stale event.
      if (!this.shown) return;
      info = { reason: this.platformReason ?? DIALOG_CLOSE_REASON.api, returnValue: '' };
    }
    this.closeInfo = undefined;
    this.platformReason = undefined;
    this.shown = false;
    if (this.open) this.open = false;
    this.auClose.emit({ reason: info.reason, returnValue: info.returnValue });
  };

  render() {
    const label = this.accessibleLabel;
    const nameAttributes = label
      ? { 'aria-label': label }
      : this.hasTitle
        ? { 'aria-labelledby': this.titleId }
        : {};
    const noHeader = !this.hasTitle && this.noCloseButton;

    return (
      <dialog
        class={`dialog dialog--${this.safeSize} dialog--placement-${this.safePlacement}${this.openedNonModal ? ' dialog--non-modal' : ''}${noHeader ? ' dialog--no-header' : ''}${this.hasActions ? '' : ' dialog--no-footer'}`}
        part="dialog"
        tabindex="-1"
        {...nameAttributes}
        ref={(element) => {
          this.dialogElement = element;
        }}
        onCancel={this.handleCancel}
        onClose={this.handleClose}
        onKeyDown={this.handleKeydown}
        onPointerDown={this.handlePointerDown}
        onClick={this.handleClick}
      >
        <div class="dialog__header" part="header">
          <div class="dialog__title" part="title" id={this.titleId}>
            <slot name="title" onSlotchange={this.syncContent} />
          </div>
          {!this.noCloseButton && (
            <button
              class="dialog__close"
              part="close-button"
              type="button"
              aria-label={this.safeCloseLabel}
              ref={(element) => {
                this.closeButtonElement = element;
              }}
              onClick={this.handleCloseButtonClick}
            >
              <au-icon icon={CLOSE_ICON} decorative />
            </button>
          )}
        </div>
        <div
          class="dialog__body"
          part="body"
          {...(this.bodyScrollable ? { tabindex: '0' } : {})}
          ref={(element) => {
            this.bodyElement = element;
          }}
        >
          <slot onSlotchange={this.measureBody} />
        </div>
        <div class="dialog__footer" part="footer">
          <slot name="actions" onSlotchange={this.syncContent} />
        </div>
      </dialog>
    );
  }
}
