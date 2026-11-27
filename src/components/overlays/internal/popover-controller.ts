import type { AnchorPlacement } from '../../../shared/anchored/anchor-position';
import { JsPositioner } from '../../../shared/anchored/js-positioning';
import { getPopoverSupport, type PopoverSupport } from '../../../shared/anchored/popover-support';

type ToggleState = 'open' | 'closed';

/** The parts of `ToggleEvent` the controller reads. */
interface ToggleLike extends Event {
  newState: ToggleState;
  source?: Element | null;
}

type PopoverHost = HTMLElement & {
  showPopover(options?: { source?: Element }): void;
  hidePopover(): void;
};

/** Reasons a close can report. The platform decides the first three; the component picks the rest. */
export type PopoverControllerReason =
  'escape' | 'light-dismiss' | 'trigger' | 'api' | 'select' | 'tab';

/** Reasons of a close the component did not request, which a before-event can report. */
export type PopoverControllerBeforeCloseReason = 'escape' | 'light-dismiss' | 'trigger';

export interface PopoverControllerOptions {
  /** The host element. A function, because a Stencil `@Element()` is not available at field initialization. */
  getHost(): HTMLElement;
  /** The current value of the component's `open` property. */
  getOpen(): boolean;
  /** Writes the component's `open` property. */
  setOpen(open: boolean): void;
  /** The validated placement, read by the script positioning. */
  getPlacement(): AnchorPlacement;
  /** The custom property that holds the consumer's offset, and its default. */
  offsetProperty: string;
  defaultOffset: string;
  /** Runs at the native `toggle` to open, after the positioning started. */
  onOpened(): void;
  /** Runs at the native `toggle` to closed, with the reason fixed at the closing `beforetoggle`. */
  onClosed(reason: PopoverControllerReason): void;
  /**
   * Runs at a close the component did not request, with `open` still true (C9). Leave it out and no
   * before-event is dispatched (`au-menu`).
   */
  onBeforeClose?(reason: PopoverControllerBeforeCloseReason): void;
  /** Runs once, the first time an open finds no trigger to anchor to. */
  onMissingSource(): void;
}

/**
 * The popover lifecycle shared by `au-popover` and `au-menu` (Step 4 C4, C5, C9 to C11, C13 and the
 * degraded mode): it keeps the native popover state, the `open` property and the after-events in
 * agreement. The component owns the decorators (`@Listen`, `@Event`, `@Watch`) and forwards to it.
 */
export class PopoverController {
  private support: PopoverSupport = { popover: false, hint: false, anchor: false };
  private loaded = false;
  /** What the controller believes the native popover state is. Set by its own calls and by `beforetoggle`. */
  private nativeOpen = false;
  /** A native call that the controller itself requested is running. */
  private requested = false;
  /** The last state reported through an after-event (C11). */
  private reported: ToggleState = 'closed';
  /** Reason of the close in progress, fixed at the closing `beforetoggle`. */
  private closeReason: PopoverControllerReason | undefined;
  /** The reason the component gave for the next close it requests. */
  private requestedReason: PopoverControllerReason | undefined;
  /** The `source` of the last native opening `beforetoggle` (C5 rule 1). */
  private lastInvoker: Element | undefined;
  /** The element the popover is anchored to while open. */
  private anchorSource: Element | undefined;
  private escapePending = false;
  private warnedAnchor = false;
  private positioner: JsPositioner | undefined;

  constructor(private readonly options: PopoverControllerOptions) {}

  private get host(): HTMLElement {
    return this.options.getHost();
  }

  get popoverSupported(): boolean {
    return this.support.popover;
  }

  /** Whether the popover is natively open, as far as the controller knows. */
  get isNativeOpen(): boolean {
    return this.nativeOpen;
  }

  /** `componentWillLoad`: detect the platform and write `popover`. */
  init(): void {
    this.support = getPopoverSupport(this.host.ownerDocument);
    this.writePopoverAttribute();
  }

  /** `componentDidLoad`. */
  didLoad(): void {
    this.loaded = true;
    if (this.options.getOpen()) this.syncNative();
  }

  /** The `open` watcher. */
  openChanged(): void {
    if (this.loaded) this.syncNative();
    this.requestedReason = undefined;
  }

  /** `connectedCallback`: the first connection is handled by `didLoad`; later ones re-show an open popover. */
  connected(): void {
    if (!this.loaded || !this.support.popover) return;
    if (this.options.getOpen()) this.showNative();
    else if (this.nativeOpen) this.forgetNative();
  }

  /** `disconnectedCallback`. */
  disconnected(): void {
    this.detachDocumentListeners();
    this.positioner?.stop();
  }

  /**
   * Names the reason of the next close the component requests by writing `open = false`. A close
   * with no reason reports `api`.
   */
  closeAs(reason: PopoverControllerReason): void {
    this.requestedReason = reason;
  }

  /** The `beforetoggle` listener. */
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
      if (!this.options.getOpen()) this.options.setOpen(true);
      return;
    }

    // A close the component requested knows its reason already and has no before-event.
    if (this.requested || !this.nativeOpen) return;
    const reason: PopoverControllerBeforeCloseReason = toggle.source
      ? 'trigger'
      : this.escapePending
        ? 'escape'
        : 'light-dismiss';
    this.escapePending = false;
    this.closeReason = reason;
    // `open` is still true here, as the contract says.
    this.options.onBeforeClose?.(reason);
    this.forgetNative();
    if (this.options.getOpen()) this.options.setOpen(false);
  }

  /** The `toggle` listener. */
  handleToggle(event: Event): void {
    if (event.target !== this.host) return;
    const { newState } = event as ToggleLike;
    // Only real transitions are reported: a coalesced open and close, or a stale event, is not one.
    if (newState === this.reported) return;
    this.reported = newState;
    if (newState === 'open') {
      this.startPositioning();
      this.options.onOpened();
    } else {
      const reason = this.closeReason ?? 'api';
      this.closeReason = undefined;
      this.options.onClosed(reason);
    }
  }

  /** C5 rule 2: the first `[popovertarget]` element in the host's root that names this host. */
  resolveTrigger(): Element | undefined {
    const { id } = this.host;
    if (!id) return undefined;
    const root = this.host.getRootNode() as ParentNode;
    return Array.from(root.querySelectorAll('[popovertarget]')).find(
      (element) => element.getAttribute('popovertarget') === id,
    );
  }

  /** C5: the last invoker, else the trigger. */
  resolveSource(): Element | undefined {
    if (this.lastInvoker?.isConnected) return this.lastInvoker;
    return this.resolveTrigger();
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

  /** Applies `open` to the native popover. The only place that opens or closes it on request. */
  private syncNative(): void {
    if (!this.support.popover || !this.host.isConnected) return;
    const open = this.options.getOpen();
    if (open && !this.nativeOpen) this.showNative();
    else if (!open && this.nativeOpen) this.hideNative();
  }

  private showNative(): void {
    const source = this.resolveSource();
    this.anchorSource = source;
    if (!source && !this.warnedAnchor) {
      this.warnedAnchor = true;
      this.options.onMissingSource();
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
    this.closeReason = this.requestedReason ?? 'api';
    this.requestedReason = undefined;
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
      placement: () => this.options.getPlacement(),
      offsetProperty: this.options.offsetProperty,
      defaultOffset: this.options.defaultOffset,
    });
    this.positioner.start(this.anchorSource);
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
}
