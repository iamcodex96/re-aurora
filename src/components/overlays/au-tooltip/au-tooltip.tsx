import { Component, Element, Host, Listen, Method, Prop, Watch, h } from '@stencil/core';
import { JsPositioner } from '../../../shared/anchored/js-positioning';
import { getPopoverSupport, type PopoverSupport } from '../../../shared/anchored/popover-support';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { TOOLTIP_PLACEMENT, isTooltipPlacement } from './au-tooltip.constants';
import type { TooltipPlacement } from './au-tooltip.constants';

/** Hover must last this long before the tooltip shows. Internal in v1. */
const TOOLTIP_SHOW_DELAY = 500;
/** After the pointer leaves the trigger and the tooltip, it stays this long, so it is hoverable. */
const TOOLTIP_HIDE_GRACE = 150;

type ToggleState = 'open' | 'closed';

/** The parts of `ToggleEvent` the component reads. */
interface ToggleLike extends Event {
  newState: ToggleState;
}

type PopoverHost = HTMLElement & {
  showPopover(options?: { source?: Element }): void;
  hidePopover(): void;
};

type WarningKind = 'for' | 'id' | 'describedby';

@Component({
  tag: 'au-tooltip',
  styleUrl: 'au-tooltip.scss',
  shadow: true,
})
export class AuTooltip {
  @Element() host!: HTMLElement;

  /** The `id` of the trigger, resolved in the tooltip's root node. The tooltip only binds listeners. */
  @Prop({ attribute: 'for', reflect: true }) htmlFor?: string;

  /** Open state. Mutable: hover, focus and Escape change it. */
  @Prop({ reflect: true, mutable: true }) open = false;

  /** Side and alignment relative to the trigger. An unsupported value renders as `top`. */
  @Prop({ reflect: true }) placement: TooltipPlacement = TOOLTIP_PLACEMENT.top;

  private support: PopoverSupport = { popover: false, hint: false, anchor: false };
  private loaded = false;
  private trigger: HTMLElement | undefined;
  private observer: MutationObserver | undefined;
  private positioner: JsPositioner | undefined;
  private warned = new Set<WarningKind>();

  // T-rules flags (spec C.4).
  private hovered = false;
  /** Hover has lasted the show delay. */
  private hoverReady = false;
  private focused = false;
  private dismissed = false;
  /** The current open came from `show()` or `open = true`, so only the API or Escape closes it. */
  private apiOpen = false;
  private showTimer: ReturnType<typeof setTimeout> | undefined;
  private leaveTimer: ReturnType<typeof setTimeout> | undefined;

  /** What the component believes the native popover state is. */
  private nativeOpen = false;
  /** A native call the component itself requested is running. */
  private requested = false;
  /** The component is writing `open` itself (an interaction), not the consumer. */
  private internalWrite = false;

  /** Opens the tooltip regardless of hover and focus. */
  @Method()
  async show(): Promise<void> {
    if (this.open) return;
    this.open = true;
  }

  /** Closes the tooltip. */
  @Method()
  async hide(): Promise<void> {
    if (!this.open) return;
    this.open = false;
  }

  @Watch('open')
  openChanged(): void {
    if (!this.internalWrite) {
      // A consumer write: an open from the API sticks. A close from the API also keeps an
      // interaction that is still going from reopening it at once.
      this.apiOpen = this.open;
      if (!this.open && (this.hovered || this.focused)) this.dismissed = true;
    }
    if (this.loaded) this.syncNative();
  }

  @Watch('htmlFor')
  forChanged(): void {
    if (this.loaded) this.bind();
  }

  connectedCallback(): void {
    // The first connection is handled by componentDidLoad. Later ones bind again.
    if (!this.loaded) return;
    this.bind();
    this.observeId();
    if (this.open && this.support.popover) this.showNative();
  }

  disconnectedCallback(): void {
    this.unbind();
    this.observer?.disconnect();
    this.observer = undefined;
    this.positioner?.stop();
    // An open from an interaction ends with the interaction. An open from the API stays, and is
    // shown again when the host reconnects.
    if (this.open && !this.apiOpen) this.writeOpen(false);
    this.nativeOpen = false;
    this.detachEscape();
  }

  componentWillLoad(): void {
    this.support = getPopoverSupport(this.host.ownerDocument);
    this.writeAttributes();
    if (!this.support.popover) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-tooltip:popover-api',
        '[au-tooltip] The Popover API is not available in this browser. The tooltip text stays visible in normal flow and cannot open, close or be dismissed.',
      );
    }
  }

  componentDidLoad(): void {
    this.loaded = true;
    if (this.open) this.apiOpen = true;
    this.bind();
    this.observeId();
    if (this.open) this.syncNative();
  }

  @Listen('beforetoggle')
  handleBeforeToggle(event: Event): void {
    if (event.target !== this.host) return;
    if ((event as ToggleLike).newState === 'open') {
      this.nativeOpen = true;
      this.attachEscape();
      if (!this.open) this.writeOpen(true);
      return;
    }
    // A close the component requested is expected. Anything else is the platform dismissing the
    // tooltip (Escape in hint mode, light dismiss): it stays dismissed until hover and focus end.
    if (this.requested || !this.nativeOpen) return;
    this.nativeOpen = false;
    this.detachEscape();
    this.positioner?.stop();
    this.apiOpen = false;
    this.dismissed = true;
    if (this.open) this.writeOpen(false);
  }

  @Listen('toggle')
  handleToggle(event: Event): void {
    if (event.target !== this.host) return;
    if ((event as ToggleLike).newState === 'open') this.startPositioning();
  }

  @Listen('pointerenter')
  handleHostPointerEnter(event: Event): void {
    this.handlePointerEnter(event);
  }

  @Listen('pointerleave')
  handleHostPointerLeave(event: Event): void {
    this.handlePointerLeave(event);
  }

  private get safePlacement(): TooltipPlacement {
    return isTooltipPlacement(this.placement) ? this.placement : TOOLTIP_PLACEMENT.top;
  }

  /**
   * The component is the only writer of `popover` and `role`. They are written imperatively, so a
   * value from the markup never survives. `hint` is used where supported, `manual` otherwise.
   */
  private writeAttributes(): void {
    if (this.host.getAttribute('role') !== 'tooltip') this.host.setAttribute('role', 'tooltip');
    if (!this.support.popover) return;
    const popover = this.support.hint ? 'hint' : 'manual';
    if (this.host.getAttribute('popover') !== popover) this.host.setAttribute('popover', popover);
  }

  private warnOnce(kind: WarningKind, message: string): void {
    if (this.warned.has(kind)) return;
    this.warned.add(kind);
    console.warn(`[au-tooltip] ${message}`);
  }

  /** Bind to the trigger named by `for`, and run the setup checks (C7). */
  private bind(): void {
    this.unbind();
    const id = this.host.id;
    if (!id) {
      this.warnOnce(
        'id',
        'The tooltip has no "id". Give it one and reference it from the trigger with aria-describedby.',
      );
    }
    const root = this.host.getRootNode() as Partial<Pick<Document, 'getElementById'>>;
    const name = this.htmlFor?.trim();
    const trigger =
      name && typeof root.getElementById === 'function' ? root.getElementById(name) : null;
    if (!trigger) {
      this.warnOnce(
        'for',
        `The "for" attribute ${name ? `"${name}" does not match an element in the same root` : 'is not set'}, so the tooltip has no trigger and is not anchored.`,
      );
      return;
    }
    this.trigger = trigger;
    trigger.addEventListener('pointerenter', this.handlePointerEnter);
    trigger.addEventListener('pointerleave', this.handlePointerLeave);
    trigger.addEventListener('focusin', this.handleFocusIn);
    trigger.addEventListener('focusout', this.handleFocusOut);
    trigger.addEventListener('click', this.handleClick);
    if (id && !(trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).includes(id)) {
      this.warnOnce(
        'describedby',
        `The trigger "${name}" does not list "${id}" in aria-describedby, so it has no description. Add aria-describedby="${id}" to the trigger.`,
      );
    }
  }

  /** Remove every listener from the trigger, clear pending timers and drop the interaction state. */
  private unbind(): void {
    const trigger = this.trigger;
    if (trigger) {
      trigger.removeEventListener('pointerenter', this.handlePointerEnter);
      trigger.removeEventListener('pointerleave', this.handlePointerLeave);
      trigger.removeEventListener('focusin', this.handleFocusIn);
      trigger.removeEventListener('focusout', this.handleFocusOut);
      trigger.removeEventListener('click', this.handleClick);
    }
    this.trigger = undefined;
    clearTimeout(this.showTimer);
    clearTimeout(this.leaveTimer);
    this.showTimer = undefined;
    this.leaveTimer = undefined;
    this.hovered = false;
    this.hoverReady = false;
    this.focused = false;
    this.dismissed = false;
  }

  /** A change of the tooltip's own `id` re-runs the setup checks (C7). */
  private observeId(): void {
    if (this.observer || typeof MutationObserver === 'undefined') return;
    this.observer = new MutationObserver(() => {
      if (this.loaded) this.bind();
    });
    this.observer.observe(this.host, { attributes: true, attributeFilter: ['id'] });
  }

  private readonly handlePointerEnter = (event: Event): void => {
    if ((event as PointerEvent).pointerType === 'touch') return;
    clearTimeout(this.leaveTimer);
    this.leaveTimer = undefined;
    if (this.hovered) return;
    this.hovered = true;
    this.showTimer = setTimeout(() => {
      this.showTimer = undefined;
      this.hoverReady = true;
      this.update();
    }, TOOLTIP_SHOW_DELAY);
  };

  private readonly handlePointerLeave = (event: Event): void => {
    if ((event as PointerEvent).pointerType === 'touch' || !this.hovered) return;
    clearTimeout(this.leaveTimer);
    this.leaveTimer = setTimeout(() => {
      this.leaveTimer = undefined;
      clearTimeout(this.showTimer);
      this.showTimer = undefined;
      this.hovered = false;
      this.hoverReady = false;
      this.settleDismissed();
      this.update();
    }, TOOLTIP_HIDE_GRACE);
  };

  private readonly handleFocusIn = (event: Event): void => {
    const target = event.composedPath()[0] as Element | undefined;
    let visible = false;
    try {
      visible = Boolean(target?.matches(':focus-visible'));
    } catch {
      visible = false;
    }
    if (!visible) return;
    this.focused = true;
    this.update();
  };

  private readonly handleFocusOut = (event: Event): void => {
    const next = (event as FocusEvent).relatedTarget as Node | null;
    if (next && this.trigger?.contains(next)) return;
    this.focused = false;
    this.settleDismissed();
    this.update();
  };

  /** Activation hides the tooltip, so it does not cover what the trigger opens. */
  private readonly handleClick = (): void => {
    this.dismissed = true;
    this.update();
  };

  /** `dismissed` is cleared only when hover and focus are both gone. */
  private settleDismissed(): void {
    if (!this.hovered && !this.focused) this.dismissed = false;
  }

  /** Rule 3: shown when (hovered long enough || focused) && !dismissed. */
  private update(): void {
    const shouldShow = (this.hoverReady || this.focused) && !this.dismissed;
    if (shouldShow && !this.open) this.writeOpen(true);
    else if (!shouldShow && this.open && !this.apiOpen) this.writeOpen(false);
  }

  /** Writes `open` for an interaction, so the watcher does not take it for an API call. */
  private writeOpen(value: boolean): void {
    this.internalWrite = true;
    try {
      this.open = value;
    } finally {
      this.internalWrite = false;
    }
  }

  private syncNative(): void {
    if (!this.support.popover || !this.host.isConnected) return;
    if (this.open && !this.nativeOpen) this.showNative();
    else if (!this.open && this.nativeOpen) this.hideNative();
  }

  private showNative(): void {
    this.writeAttributes();
    const source = this.trigger;
    this.requested = true;
    try {
      (this.host as PopoverHost).showPopover(source ? { source } : undefined);
    } finally {
      this.requested = false;
    }
    this.nativeOpen = true;
    this.attachEscape();
    this.startPositioning();
  }

  private hideNative(): void {
    this.nativeOpen = false;
    this.detachEscape();
    this.positioner?.stop();
    this.requested = true;
    try {
      (this.host as PopoverHost).hidePopover();
    } finally {
      this.requested = false;
    }
  }

  /** C14, and the unanchored centering of C5: positioning by script when CSS cannot do it. */
  private startPositioning(): void {
    if (!this.nativeOpen) return;
    if (this.support.anchor && this.trigger) return;
    this.positioner ??= new JsPositioner(this.host, {
      placement: () => this.safePlacement,
      offsetProperty: '--aurora-tooltip-offset',
      defaultOffset: '0.5rem',
    });
    this.positioner.start(this.trigger);
  }

  /** In manual mode the component closes on Escape. In hint mode the platform does. */
  private attachEscape(): void {
    if (this.support.hint) return;
    this.host.ownerDocument.addEventListener('keydown', this.handleKeydown, true);
  }

  private detachEscape(): void {
    this.host.ownerDocument.removeEventListener('keydown', this.handleKeydown, true);
  }

  private readonly handleKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.open) return;
    this.dismissed = true;
    this.apiOpen = false;
    this.writeOpen(false);
    // The same Escape must not also close an enclosing dialog or popover.
    event.preventDefault();
  };

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
