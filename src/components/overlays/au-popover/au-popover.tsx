import {
  Component,
  Element,
  Event as StencilEvent,
  Host,
  Listen,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import { JsPositioner } from '../internal/js-positioning';
import { getPopoverSupport, type PopoverSupport } from '../internal/popover-support';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  POPOVER_CLOSE_REASON,
  POPOVER_PLACEMENT,
  isPopoverPlacement,
} from './au-popover.constants';
import type {
  AuPopoverBeforeCloseDetail,
  AuPopoverCloseDetail,
  PopoverBeforeCloseReason,
  PopoverCloseReason,
  PopoverPlacement,
} from './au-popover.types';

type ToggleState = 'open' | 'closed';

/** The parts of `ToggleEvent` the component reads. */
interface ToggleLike extends Event {
  newState: ToggleState;
  source?: Element | null;
}

type PopoverHost = HTMLElement & {
  showPopover(options?: { source?: Element }): void;
  hidePopover(): void;
};

@Component({
  tag: 'au-popover',
  styleUrl: 'au-popover.scss',
  shadow: true,
})
export class AuPopover {
  @Element() host!: HTMLElement;

  /** Open state. Mutable: the component syncs it from native toggles. */
  @Prop({ reflect: true, mutable: true }) open = false;

  /** Side and alignment relative to the anchor. An unsupported value renders as `bottom-start`. */
  @Prop({ reflect: true }) placement: PopoverPlacement = POPOVER_PLACEMENT.bottomStart;

  // `au-before-close` is dispatched by hand in `dispatchBeforeClose`, as in `au-dialog` (O9). In v1
  // it is never cancelable: the platform does not let a popover close be vetoed.

  /** Fires at the native `toggle` to open, for every real open (invoker or API). */
  @StencilEvent({ eventName: 'au-open', bubbles: true, composed: true, cancelable: false })
  auOpen!: EventEmitter<void>;

  /** Fires at the native `toggle` to closed, with the reason fixed at the closing `beforetoggle`. */
  @StencilEvent({ eventName: 'au-close', bubbles: true, composed: true, cancelable: false })
  auClose!: EventEmitter<AuPopoverCloseDetail>;

  private support: PopoverSupport = { popover: false, hint: false, anchor: false };
  private loaded = false;
  /** What the component believes the native popover state is. Set by its own calls and by `beforetoggle`. */
  private nativeOpen = false;
  /** A native call that the component itself requested is running. */
  private requested = false;
  /** The last state reported through an after-event (C11). */
  private reported: ToggleState = 'closed';
  /** Reason of the close in progress, fixed at the closing `beforetoggle`. */
  private closeReason: PopoverCloseReason | undefined;
  /** The `source` of the last native opening `beforetoggle` (C5 rule 1). */
  private lastInvoker: Element | undefined;
  /** The element the popover is anchored to while open. */
  private anchorSource: Element | undefined;
  private escapePending = false;
  private warnedAnchor = false;
  private positioner: JsPositioner | undefined;

  /** Sets `open = true`. Does nothing when the popover is already open. */
  @Method()
  async show(): Promise<void> {
    if (this.open) return;
    this.open = true;
  }

  /** Sets `open = false`. Does nothing when the popover is already closed. */
  @Method()
  async hide(): Promise<void> {
    if (!this.open) return;
    this.open = false;
  }

  @Watch('open')
  openChanged(): void {
    if (this.loaded) this.syncNative();
  }

  connectedCallback(): void {
    // The first connection is handled by componentDidLoad. Later ones re-show an open popover.
    if (!this.loaded || !this.support.popover) return;
    if (this.open) this.showNative();
    else if (this.nativeOpen) this.forgetNative();
  }

  disconnectedCallback(): void {
    this.detachDocumentListeners();
    this.positioner?.stop();
  }

  componentWillLoad(): void {
    this.support = getPopoverSupport(this.host.ownerDocument);
    this.writePopoverAttribute();
    if (!this.support.popover) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-popover:popover-api',
        '[au-popover] The Popover API is not available in this browser. The popover content stays visible in normal flow and cannot open, close or be dismissed.',
      );
    }
  }

  componentDidLoad(): void {
    this.loaded = true;
    if (this.open) this.syncNative();
  }

  @Listen('beforetoggle')
  handleBeforeToggle(event: Event): void {
    if (event.target !== this.host) return;
    const toggle = event as ToggleLike;
    if (toggle.newState === 'open') {
      if (toggle.source) {
        this.lastInvoker = toggle.source;
        this.anchorSource = toggle.source;
      }
      this.nativeOpen = true;
      this.attachDocumentListeners();
      if (!this.open) this.open = true;
      return;
    }

    // A close the component requested knows its reason already (`api`) and has no before-event.
    if (this.requested || !this.nativeOpen) return;
    const reason: PopoverBeforeCloseReason = toggle.source
      ? POPOVER_CLOSE_REASON.trigger
      : this.escapePending
        ? POPOVER_CLOSE_REASON.escape
        : POPOVER_CLOSE_REASON.lightDismiss;
    this.escapePending = false;
    this.closeReason = reason;
    // `open` is still true here, as the contract says.
    this.dispatchBeforeClose(reason);
    this.forgetNative();
    if (this.open) this.open = false;
  }

  @Listen('toggle')
  handleToggle(event: Event): void {
    if (event.target !== this.host) return;
    const { newState } = event as ToggleLike;
    // Only real transitions are reported: a coalesced open and close, or a stale event, is not one.
    if (newState === this.reported) return;
    this.reported = newState;
    if (newState === 'open') {
      this.startPositioning();
      this.auOpen.emit();
    } else {
      const reason = this.closeReason ?? POPOVER_CLOSE_REASON.api;
      this.closeReason = undefined;
      this.auClose.emit({ reason });
    }
  }

  /**
   * C1: the component is the only writer of `popover`. It is written imperatively, and again before
   * every native open, so that a value from the markup never survives.
   */
  private writePopoverAttribute(): void {
    if (this.support.popover && this.host.getAttribute('popover') !== 'auto') {
      this.host.setAttribute('popover', 'auto');
    }
  }

  private get safePlacement(): PopoverPlacement {
    return isPopoverPlacement(this.placement) ? this.placement : POPOVER_PLACEMENT.bottomStart;
  }

  /** Applies `open` to the native popover. The only place that opens or closes it on request. */
  private syncNative(): void {
    if (!this.support.popover || !this.host.isConnected) return;
    if (this.open && !this.nativeOpen) this.showNative();
    else if (!this.open && this.nativeOpen) this.hideNative();
  }

  /** C5: the last invoker, else the first `[popovertarget]` element that names this host. */
  private resolveSource(): Element | undefined {
    if (this.lastInvoker?.isConnected) return this.lastInvoker;
    const { id } = this.host;
    if (!id) return undefined;
    const root = this.host.getRootNode() as ParentNode;
    return Array.from(root.querySelectorAll('[popovertarget]')).find(
      (element) => element.getAttribute('popovertarget') === id,
    );
  }

  private showNative(): void {
    const source = this.resolveSource();
    this.anchorSource = source;
    if (!source && !this.warnedAnchor) {
      this.warnedAnchor = true;
      console.warn(
        `[au-popover] No trigger was found for the popover${this.host.id ? ` "${this.host.id}"` : ''}, so it has no anchor and is centered in the viewport. Point a button at it with the "popovertarget" attribute.`,
      );
    }
    this.writePopoverAttribute();
    this.requested = true;
    try {
      (this.host as PopoverHost).showPopover(source ? { source } : undefined);
    } finally {
      this.requested = false;
    }
    this.nativeOpen = true;
    this.attachDocumentListeners();
    this.startPositioning();
  }

  private hideNative(): void {
    this.closeReason = POPOVER_CLOSE_REASON.api;
    this.forgetNative();
    this.requested = true;
    try {
      (this.host as PopoverHost).hidePopover();
    } finally {
      this.requested = false;
    }
  }

  /** The popover is no longer shown natively: drop what only an open popover needs. */
  private forgetNative(): void {
    this.nativeOpen = false;
    this.anchorSource = undefined;
    this.detachDocumentListeners();
    this.positioner?.stop();
  }

  /** C14, and the unanchored centering of C5: positioning by script when CSS cannot do it. */
  private startPositioning(): void {
    if (!this.nativeOpen) return;
    if (this.support.anchor && this.anchorSource) return;
    this.positioner ??= new JsPositioner(this.host, {
      placement: () => this.safePlacement,
      offsetProperty: '--aurora-popover-offset',
      defaultOffset: '0.5rem',
    });
    this.positioner.start(this.anchorSource);
  }

  private dispatchBeforeClose(reason: PopoverBeforeCloseReason): void {
    const EventConstructor = this.host.ownerDocument.createEvent('CustomEvent').constructor as {
      new (type: string, init?: CustomEventInit<AuPopoverBeforeCloseDetail>): CustomEvent;
    };
    this.host.dispatchEvent(
      new EventConstructor('au-before-close', {
        bubbles: true,
        composed: true,
        cancelable: false,
        detail: { reason },
      }),
    );
  }

  /** C9: while open, an Escape key press makes a sourceless close an `escape`. */
  private attachDocumentListeners(): void {
    const doc = this.host.ownerDocument;
    doc.addEventListener('keydown', this.handleDocumentKeydown, true);
    doc.addEventListener('pointerdown', this.handleDocumentPointerdown, true);
  }

  private detachDocumentListeners(): void {
    const doc = this.host.ownerDocument;
    doc.removeEventListener('keydown', this.handleDocumentKeydown, true);
    doc.removeEventListener('pointerdown', this.handleDocumentPointerdown, true);
    this.escapePending = false;
  }

  private handleDocumentKeydown = (event: KeyboardEvent): void => {
    this.escapePending = event.key === 'Escape';
  };

  private handleDocumentPointerdown = (): void => {
    this.escapePending = false;
  };

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
