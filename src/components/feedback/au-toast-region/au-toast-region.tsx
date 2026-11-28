import { Component, Element, Host, Listen, Method, Prop, State, Watch, h } from '@stencil/core';
import { ANNOUNCE_POLITENESS, announce, cancelAnnouncement } from '../../../shared/live-announcer';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  TOAST_DEFAULT_DISMISS_LABEL,
  TOAST_DISMISS_REASON,
  TOAST_LIVE,
  TOAST_REGION_DEFAULT_LABEL,
  TOAST_REGION_DEFAULT_MAX_VISIBLE,
  TOAST_REGION_DEFAULT_PLACEMENT,
} from '../internal/toast-constants';
import type { ToastDismissReason, ToastRegionPlacement } from '../internal/toast-constants';
import { insertionHost, isInFlatTree, resolveModalDialog } from '../../../shared/modal-target';
import { normalizeToastOptions } from '../internal/toast-options';
import type { NormalizedToast } from '../internal/toast-options';
import { showRegionPopover, supportsPopover } from '../internal/toast-popover';
import { ToastQueue } from '../internal/toast-queue';
import { registerRegion, unregisterRegion } from '../internal/toast-registry';
import { TOAST_REQUEST_EVENT } from '../internal/toast-request';
import type { ToastRequestDetail } from '../internal/toast-request';
import { ToastTimers } from '../internal/toast-timers';
import type {
  AuToastBeforeDismissDetail,
  ToastHandle,
  ToastOptions,
} from '../internal/toast-types';

/** The document announcer's key of a toast: it replaces a pending text of the same toast (AN-D2). */
const announcementKey = (id: string): string => `au-toast:${id}`;

/**
 * How long a key stays in the region's record of announced toasts. A text is written within
 * seconds, so a key older than this has been written and cancelling it would do nothing.
 */
const ANNOUNCED_KEY_TTL_MS = 60_000;

/** What the region keeps per toast. `persistent` is set when a timeout was canceled (R17). */
type ToastEntry = Omit<NormalizedToast, 'valid' | 'warnings'> & { persistent: boolean };

const EXPORT_PARTS = 'toast, icon, content, title, message, action, dismiss';

/**
 * The per-document outlet for transient notifications. It owns the queue, the timers, the
 * visible stack and the keys of its announcements (spec D.4). It announces on the document
 * announcer (`shared/live-announcer`, spec phase5-step8-foundations AN-D2). Consumers use `showToast()`, which is a thin DOM
 * client of `enqueue()` and `dismiss()`.
 */
@Component({
  tag: 'au-toast-region',
  styleUrl: 'au-toast-region.scss',
  shadow: true,
})
export class AuToastRegion {
  @Element() host!: HTMLElement;

  /** Viewport corner or edge of the stack. Unsupported values render as `bottom-end`. */
  @Prop({ reflect: true }) placement: ToastRegionPlacement = TOAST_REGION_DEFAULT_PLACEMENT;

  /** Maximum toasts shown at once. Integers `>= 1` apply; anything else behaves as `3`. */
  @Prop({ reflect: true, attribute: 'max-visible' }) maxVisible: number =
    TOAST_REGION_DEFAULT_MAX_VISIBLE;

  /** Accessible name of the landmark. Trimmed; empty or whitespace falls back to `Notifications`. */
  @Prop() label: string = TOAST_REGION_DEFAULT_LABEL;

  /** Accessible name of every dismiss button. Trimmed; empty or whitespace falls back to `Dismiss`. */
  @Prop({ attribute: 'dismiss-label' }) dismissLabel: string = TOAST_DEFAULT_DISMISS_LABEL;

  /** Bumped on every change of the queue, so that the stack renders again. */
  @State() private version = 0;

  private queue = new ToastQueue<ToastEntry>();
  private readonly timers = new ToastTimers((id) => this.handleTimeout(id));
  /** Keys given to the document announcer, with the time of the call, so `dropState()` can cancel them. */
  private readonly announcedKeys = new Map<string, number>();
  private renderWaiters: Array<() => void> = [];
  /** True while this region is the one registered for its document (R3). */
  private primary = false;
  private pointerOver = false;
  private focusInside = false;
  /** True while the region was removed from its home on purpose (R13): its timers pause. */
  private detached = false;
  /** The element that was deep-focused just before focus entered the region (R19). */
  private returnTarget: Element | undefined;
  /** Where the region lives when no modal dialog holds it (R12). Not updated by its own moves. */
  private home: { parent: Node | null; next: Node | null } | undefined;
  /** The modal dialog the region is visiting, if any (R11). */
  private visiting: HTMLDialogElement | undefined;
  /** Dialogs that failed the flat-tree check (R11). They are not tried again. */
  private rejected = new WeakSet<Element>();
  /** True while the region appends itself somewhere: such a connect is an internal re-sync (R13). */
  private selfMoving = false;

  /** Adds or dedupes a toast under `id` (R7). Resolves once the stack has rendered it. */
  @Method()
  async enqueue(id: string, options: ToastOptions): Promise<void> {
    if (!this.primary) return;
    const normalized = normalizeToastOptions(options);
    if (!normalized.valid) {
      for (const warning of normalized.warnings) console.warn(warning);
      return;
    }
    for (const warning of normalized.warnings) console.warn(warning);

    // A modal may have opened since the last call. The region moves before it announces, so that
    // the settle delay of the announcement counts from the move (R12).
    this.resolveTarget();

    const entry: ToastEntry = {
      variant: normalized.variant,
      title: normalized.title,
      message: normalized.message,
      duration: normalized.duration,
      live: normalized.live,
      announcement: normalized.announcement,
      action: normalized.action,
      persistent: false,
    };
    const result = this.queue.enqueue(id, entry);
    if (result === 'visible' || result === 'updated-visible') {
      this.startTimer(id, entry);
      this.announce(id, entry);
    }
    await this.commit();
  }

  /** Removes a visible or queued toast. Dispatches nothing. Unknown ids do nothing. */
  @Method()
  async dismiss(id: string): Promise<void> {
    if (!this.primary || !this.queue.has(id)) return;
    await this.leave(id);
  }

  @Watch('maxVisible')
  maxVisibleChanged(): void {
    const { promoted } = this.queue.setMaxVisible(this.maxVisible);
    if (promoted.length === 0) return;
    this.handlePromoted(promoted);
    void this.commit();
  }

  @Listen('pointerenter')
  handlePointerEnter(): void {
    this.pointerOver = true;
    this.updatePause();
  }

  @Listen('pointerleave')
  handlePointerLeave(): void {
    this.pointerOver = false;
    this.updatePause();
  }

  @Listen('focusin')
  handleFocusIn(): void {
    this.focusInside = true;
    this.updatePause();
  }

  @Listen('focusout')
  handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && (next === this.host || this.host.contains(next))) return;
    this.focusInside = false;
    this.updatePause();
    // A move that waited for focus to leave the region is due now (R12).
    this.scheduleResolve();
  }

  /** Records where focus was before it entered the region: the return target of R19. */
  @Listen('focusin', { target: 'document', capture: true })
  handleDocumentFocusIn(event: FocusEvent): void {
    const path = event.composedPath();
    if (path.includes(this.host)) return;
    const target = path[0];
    if (target instanceof this.host.ownerDocument.defaultView!.Element) this.returnTarget = target;
    // Deferred to a microtask, so a move never runs inside a dialog's own `showModal()` and focus sequence.
    this.scheduleResolve();
  }

  @Listen('visibilitychange', { target: 'document' })
  handleVisibilityChange(): void {
    this.updatePause();
  }

  connectedCallback(): void {
    const doc = this.host.ownerDocument;
    if (!registerRegion(doc, this.host)) {
      warnOncePerDocument(
        doc,
        'au-toast-region:second',
        '[au-toast-region] A second au-toast-region is connected. Only the first one shows toasts, so this one stays empty.',
      );
      this.dropState();
      return;
    }
    this.primary = true;
    this.detached = false;
    if (!this.selfMoving) {
      // A connect that is not one of the region's own moves: the first connect, or a consumer's move.
      this.leaveDialog();
      this.home = { parent: this.host.parentNode, next: this.host.nextSibling };
      this.scheduleResolve();
    }
    if (supportsPopover(doc)) {
      showRegionPopover(this.host);
    } else {
      warnOncePerDocument(
        doc,
        'au-toast-region:popover-api',
        '[au-toast-region] The Popover API is not available in this browser. The region uses position: fixed with --aurora-toast-region-z-index and cannot rise above a modal dialog.',
      );
    }
    this.updatePause();
  }

  disconnectedCallback(): void {
    // A move disconnects and reconnects in one task. Only a region that is still out after the
    // microtask was removed on purpose (R13).
    queueMicrotask(() => {
      if (this.host.isConnected || !this.primary) return;
      if (this.visiting) {
        // The dialog that held the region was removed (for example a framework unmounted it). The
        // region goes home with its state intact. It never waits for focus (R13).
        this.leaveDialog();
        this.placeHome();
        return;
      }
      this.detached = true;
      this.updatePause();
      unregisterRegion(this.host.ownerDocument, this.host);
      this.primary = false;
      this.flushWaiters();
    });
  }

  componentWillLoad(): void {
    this.queue.setMaxVisible(this.maxVisible);
  }

  componentDidLoad(): void {
    this.host.shadowRoot?.addEventListener(TOAST_REQUEST_EVENT, this.handleRequest);
  }

  componentDidRender(): void {
    this.flushWaiters();
  }

  /** Resolves the topmost modal dialog in a microtask. */
  private scheduleResolve(force = false): void {
    queueMicrotask(() => this.resolveTarget(force));
  }

  /**
   * Moves the region into the topmost modal dialog, or back home when there is none (R11, R12). It
   * moves only when the target changes, and never while focus is inside the region, unless `force`
   * (the visited dialog closed, so focus is already leaving).
   */
  private resolveTarget(force = false): void {
    if (!this.primary || !this.host.isConnected) return;
    if (this.focusInside && !force) return;
    let target = resolveModalDialog(this.host.ownerDocument);
    if (target && this.rejected.has(target)) target = undefined;
    if (target === this.visiting) return;
    if (target) this.enterDialog(target);
    else {
      this.leaveDialog();
      this.placeHome();
    }
  }

  private enterDialog(dialog: HTMLDialogElement): void {
    this.leaveDialog();
    this.moveInto(insertionHost(dialog));
    if (!isInFlatTree(this.host, dialog)) {
      // The dialog's host does not slot light-DOM content into the dialog, so the region would stay inert.
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-toast-region:flat-tree',
        `[au-toast-region] A modal dialog inside <${insertionHost(dialog).tagName.toLowerCase()}> does not slot light-DOM content into the dialog, so toasts cannot be shown while it is open.`,
      );
      this.rejected.add(dialog);
      this.placeHome();
      return;
    }
    this.visiting = dialog;
    dialog.addEventListener('close', this.handleDialogClose);
  }

  private leaveDialog(): void {
    this.visiting?.removeEventListener('close', this.handleDialogClose);
    this.visiting = undefined;
  }

  /** The visited dialog closed. The native focus restore has already run, so the next modal down, or home, is the target. */
  private handleDialogClose = (): void => {
    this.resolveTarget(true);
  };

  /** Appends the region somewhere as an internal move: no home update, and the connect is a re-sync (R13). */
  private moveInto(parent: Node, before: Node | null = null): void {
    this.selfMoving = true;
    try {
      parent.insertBefore(this.host, before);
    } finally {
      this.selfMoving = false;
    }
  }

  private placeHome(): void {
    const doc = this.host.ownerDocument;
    let parent = this.home?.parent ?? null;
    if (!parent?.isConnected) parent = doc.body;
    if (!parent) return;
    const next = this.home?.next ?? null;
    const before = next && next.parentNode === parent ? next : null;
    if (this.host.parentNode === parent && this.host.isConnected) return;
    this.moveInto(parent, before);
  }

  private get safeLabel(): string {
    const label = typeof this.label === 'string' ? this.label.trim() : '';
    return label || TOAST_REGION_DEFAULT_LABEL;
  }

  private get safeDismissLabel(): string {
    const label = typeof this.dismissLabel === 'string' ? this.dismissLabel.trim() : '';
    return label || TOAST_DEFAULT_DISMISS_LABEL;
  }

  /** Re-renders the stack. The promise resolves after that render. */
  private commit(): Promise<void> {
    if (!this.host.isConnected) {
      this.version += 1;
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      this.renderWaiters.push(resolve);
      this.version += 1;
    });
  }

  private flushWaiters(): void {
    for (const resolve of this.renderWaiters.splice(0)) resolve();
  }

  /** The region is paused while the pointer is over it, focus is inside it, the page is hidden, or it was detached. */
  private updatePause(): void {
    const hidden = this.host.ownerDocument.visibilityState === 'hidden';
    this.timers.setPaused(this.pointerOver || this.focusInside || hidden || this.detached);
  }

  private startTimer(id: string, entry: ToastEntry): void {
    this.timers.clear(id);
    if (entry.duration > 0) this.timers.start(id, entry.duration);
  }

  private announce(id: string, entry: ToastEntry): void {
    const doc = this.host.ownerDocument;
    const key = announcementKey(id);
    const now = Date.now();
    for (const [announced, at] of this.announcedKeys) {
      if (now - at > ANNOUNCED_KEY_TTL_MS) this.announcedKeys.delete(announced);
    }
    this.announcedKeys.delete(key);
    this.announcedKeys.set(key, now);
    announce(
      entry.announcement,
      {
        politeness:
          entry.live === TOAST_LIVE.assertive
            ? ANNOUNCE_POLITENESS.assertive
            : ANNOUNCE_POLITENESS.polite,
        key,
      },
      doc,
    );
  }

  /** Starts the timers and the announcements of toasts that just became visible. */
  private handlePromoted(ids: readonly string[]): void {
    for (const id of ids) {
      const entry = this.queue.get(id);
      if (!entry) continue;
      this.startTimer(id, entry);
      this.announce(id, entry);
    }
  }

  /** The one place a toast leaves. Promotion happens now, not after any animation (R7, R22). */
  private removeToast(id: string): void {
    this.timers.clear(id);
    const { promoted } = this.queue.remove(id);
    this.handlePromoted(promoted);
  }

  /**
   * Removes a toast, renders, and keeps focus from being lost when the toast held it (R19): focus
   * goes to the dismiss button of the toast now at the same index, else the previous one, else the
   * return target.
   */
  private async leave(id: string): Promise<void> {
    const index = this.queue.visible.indexOf(id);
    const heldFocus = this.host.shadowRoot?.activeElement === this.toastElement(id);
    this.removeToast(id);
    await this.commit();
    if (heldFocus) await this.restoreFocus(index);
  }

  private async restoreFocus(index: number): Promise<void> {
    const toasts = Array.from(
      this.host.shadowRoot?.querySelectorAll<HTMLElement>('au-toast') ?? [],
    );
    const next = toasts[index] ?? toasts[index - 1];
    if (next) {
      await (
        next as HTMLElement & { componentOnReady?: () => Promise<unknown> }
      ).componentOnReady?.();
      const button = next.shadowRoot?.querySelector<HTMLElement>('[part="dismiss"]');
      if (button) {
        button.focus();
        return;
      }
    }
    this.focusReturnTarget();
  }

  /** Used only while it is still connected and visible, and only when focusing it really moves focus there. */
  private focusReturnTarget(): void {
    const target = this.returnTarget as HTMLElement | undefined;
    if (!target?.isConnected || typeof target.focus !== 'function') return;
    if (typeof target.checkVisibility === 'function' && !target.checkVisibility()) return;
    target.focus();
  }

  private toastElement(id: string): HTMLElement | undefined {
    const toasts = this.host.shadowRoot?.querySelectorAll<HTMLElement>('au-toast') ?? [];
    return Array.from(toasts).find((toast) => toast.getAttribute('data-id') === id);
  }

  private handleFor(id: string): ToastHandle {
    return { id, dismiss: () => void this.dismiss(id) };
  }

  /** Dispatches the cancelable `au-before-dismiss` on the toast element (R17). Returns true when it was canceled. */
  private dispatchBeforeDismiss(id: string, reason: ToastDismissReason): boolean {
    const target = this.toastElement(id) ?? this.host;
    const EventConstructor = this.host.ownerDocument.createEvent('CustomEvent').constructor as {
      new (type: string, init?: CustomEventInit<AuToastBeforeDismissDetail>): CustomEvent;
    };
    const event = new EventConstructor('au-before-dismiss', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { reason, id },
    });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }

  private handleTimeout(id: string): void {
    const entry = this.queue.get(id);
    if (!entry || !this.queue.visible.includes(id)) return;
    if (this.dispatchBeforeDismiss(id, TOAST_DISMISS_REASON.timeout)) {
      entry.persistent = true;
      return;
    }
    void this.leave(id);
  }

  /** The internal `au-toast-request` of a toast's buttons (R17, R18). */
  private handleRequest = (event: Event): void => {
    const toast = (event.target as Element | null)?.closest?.('au-toast');
    const id = toast?.getAttribute('data-id');
    const entry = id ? this.queue.get(id) : undefined;
    if (!id || !entry) return;
    const { reason } = (event as CustomEvent<ToastRequestDetail>).detail;

    if (reason === TOAST_DISMISS_REASON.action) {
      try {
        entry.action?.onAction?.(this.handleFor(id));
      } catch (error) {
        const report = (globalThis as { reportError?: (error: unknown) => void }).reportError;
        if (typeof report === 'function') report(error);
        else
          setTimeout(() => {
            throw error;
          });
      }
    }
    if (this.dispatchBeforeDismiss(id, reason)) return;
    void this.leave(id);
  };

  /** A second region, or one dropped on reconnect, keeps nothing (R3, R13). */
  private dropState(): void {
    this.primary = false;
    this.timers.clearAll();
    // A dropped region keeps nothing (R3, R13): its pending texts are never written.
    const doc = this.host.ownerDocument;
    for (const key of this.announcedKeys.keys()) cancelAnnouncement(key, doc);
    this.announcedKeys.clear();
    this.queue = new ToastQueue<ToastEntry>(this.maxVisible);
    this.version += 1;
  }

  render() {
    const visible = this.queue.visible;
    return (
      <Host>
        <section
          part="stack"
          role="region"
          aria-label={this.safeLabel}
          hidden={visible.length === 0}
        >
          {visible.map((id) => {
            const entry = this.queue.get(id);
            if (!entry) return null;
            return (
              <au-toast
                key={id}
                data-id={id}
                variant={entry.variant}
                dismiss-label={this.safeDismissLabel}
                {...(entry.action ? { 'action-label': entry.action.label } : {})}
                {...{ exportparts: EXPORT_PARTS }}
              >
                {entry.title ? <span slot="title">{entry.title}</span> : null}
                {entry.message}
              </au-toast>
            );
          })}
        </section>
      </Host>
    );
  }
}
