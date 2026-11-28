import {
  Component,
  Element,
  Event as StencilEvent,
  Host,
  Listen,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import { observeSize, type Unobserve } from '../../../shared/observers';
import {
  NAVBAR_COLLAPSE,
  NAVBAR_DEFAULT_COLLAPSE,
  NAVBAR_DEFAULT_LABEL,
  NAVBAR_DEFAULT_MENU_LABEL,
  NAVBAR_TOGGLE_REASON,
  isNavbarCollapse,
} from './au-navbar.constants';
import type { NavbarCollapse } from './au-navbar.constants';
import type { AuNavbarToggleDetail, NavbarToggleReason } from './au-navbar.types';
import { isCollapsed } from './internal/collapse';

/** Where focus goes once the render that follows a layout change has updated the DOM (NB7). */
type PendingFocus = 'menu-button' | 'nav';

/** The id of the links panel, referenced by the menu button's `aria-controls` in the same tree scope. */
const LINKS_ID = 'links';

@Component({
  tag: 'au-navbar',
  styleUrl: 'au-navbar.scss',
  shadow: true,
})
export class AuNavbar {
  @Element() host!: HTMLElement;

  /**
   * Accessible name of the `<nav>` landmark. A blank value falls back to `Main`. Use this, not a
   * host `aria-label`, which is not forwarded. Not reflected.
   */
  @Prop() label?: string;

  /**
   * Below which width the links collapse into a menu button: `sm`, `md`, `lg`, `xl`, `xxl`, or
   * `always` or `never`. The bar measures its own inline size. An invalid value behaves as `md`.
   */
  @Prop({ reflect: true }) collapse: NavbarCollapse = NAVBAR_DEFAULT_COLLAPSE;

  /**
   * Whether the collapsed links panel is open. Meaningless while the bar is not collapsed: a `true`
   * value is then reverted to `false` with no event.
   */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Sticks the bar to the top of its scroll container. */
  @Prop({ reflect: true }) sticky = false;

  /** Visually hidden text of the menu button. A blank value falls back to `Menu`. Not reflected. */
  @Prop({ attribute: 'menu-label' }) menuLabel?: string;

  /**
   * Fires after every real open or close, including programmatic ones (`reason: 'api'`), once
   * `open` is set. It is not cancelable.
   */
  @StencilEvent({ eventName: 'au-navbar-toggle', bubbles: true, composed: true, cancelable: false })
  auNavbarToggle!: EventEmitter<AuNavbarToggleDetail>;

  /** Whether the width (or `collapse="always"`) puts the bar in the collapsed layout. */
  @State() private collapsedByWidth = false;

  private inlineSize: number | null = null;
  private stopObserving: Unobserve | undefined;
  private loaded = false;
  private navElement: HTMLElement | undefined;
  private menuButtonElement: HTMLButtonElement | undefined;
  private linksElement: HTMLElement | undefined;

  /** The reason of the next `open` change, set before the change is made. `api` when none. */
  private pendingReason: NavbarToggleReason | null = null;
  /** The last `open` state that was announced; a reverted `open` write is not a transition. */
  private announcedOpen = false;
  private pendingFocus: PendingFocus | null = null;
  /** True while `open` is being reverted by the component itself. */
  private silent = false;
  private linkCloseTimer: ReturnType<typeof setTimeout> | undefined;
  private documentListening = false;

  private get collapseMode(): NavbarCollapse {
    return isNavbarCollapse(this.collapse) ? this.collapse : NAVBAR_DEFAULT_COLLAPSE;
  }

  /** Before the first measurement only `always` collapses (NB3). */
  private collapsedFor(mode: unknown): boolean {
    if (this.inlineSize === null) return mode === NAVBAR_COLLAPSE.always;
    return isCollapsed(this.inlineSize, mode);
  }

  componentWillLoad(): void {
    this.collapsedByWidth = this.collapsedFor(this.collapse);
    this.announcedOpen = this.open && this.collapsedByWidth;
  }

  componentWillRender(): void {
    // `open` means nothing in the expanded layout: revert it, silently (NB5).
    if (this.open && !this.collapsedByWidth) this.silentRevert();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.observe();
    this.syncDocumentListener();
  }

  componentDidRender(): void {
    const focus = this.pendingFocus;
    if (!focus) return;
    this.pendingFocus = null;
    (focus === 'nav' ? this.navElement : this.menuButtonElement)?.focus();
  }

  connectedCallback(): void {
    if (this.loaded) {
      this.observe();
      this.syncDocumentListener();
    }
  }

  disconnectedCallback(): void {
    this.stopObserving?.();
    this.stopObserving = undefined;
    clearTimeout(this.linkCloseTimer);
    this.syncDocumentListener(true);
  }

  @Watch('open')
  protected handleOpenChange(next: boolean): void {
    const reason = this.pendingReason ?? NAVBAR_TOGGLE_REASON.api;
    this.pendingReason = null;
    if (this.silent || next === this.announcedOpen) return;
    // Opening an expanded bar is reverted at the next render and is not a transition.
    if (next && !this.collapsedByWidth) return;
    this.announcedOpen = next;
    this.syncDocumentListener();
    this.auNavbarToggle.emit({ open: next, reason });
  }

  @Watch('collapse')
  protected handleCollapseChange(): void {
    this.applyLayout();
  }

  private silentRevert(): void {
    this.silent = true;
    try {
      this.open = false;
    } finally {
      this.silent = false;
    }
  }

  private setOpen(next: boolean, reason: NavbarToggleReason): void {
    if (this.open === next) return;
    this.pendingReason = reason;
    this.open = next;
  }

  /** Observe the host's border-box inline size: the single source of truth for the collapse. */
  private observe(): void {
    if (this.stopObserving) return;
    this.stopObserving = observeSize(this.host, (entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const size = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      this.inlineSize = size;
      this.applyLayout();
    });
  }

  /** Move to the collapsed or expanded layout, closing the menu and keeping focus (NB6, NB7). */
  private applyLayout(): void {
    const was = this.collapsedByWidth;
    const now = this.collapsedFor(this.collapse);
    if (was === now) return;
    // The element that has focus is about to be hidden: move focus once the DOM has updated.
    if (now && this.focusInsideLinks()) this.pendingFocus = 'menu-button';
    if (!now && this.menuButtonHasFocus()) this.pendingFocus = 'nav';
    this.collapsedByWidth = now;
    if (!now && this.open) this.setOpen(false, NAVBAR_TOGGLE_REASON.resize);
  }

  private focusInsideLinks(): boolean {
    const root = this.host.getRootNode() as Partial<Pick<Document, 'activeElement'>>;
    const active = root.activeElement;
    if (!active) return false;
    const slot = this.linksElement?.querySelector('slot');
    return (slot?.assignedElements({ flatten: true }) ?? []).some(
      (element) => element === active || element.contains(active),
    );
  }

  private menuButtonHasFocus(): boolean {
    return (
      this.menuButtonElement !== undefined &&
      this.host.shadowRoot?.activeElement === this.menuButtonElement
    );
  }

  /** The `outside` listener exists only while the panel is open. */
  private syncDocumentListener(forceOff = false): void {
    const doc = this.host.ownerDocument;
    const wanted = !forceOff && this.announcedOpen && this.host.isConnected;
    if (wanted === this.documentListening) return;
    this.documentListening = wanted;
    if (wanted) doc.addEventListener('pointerdown', this.handleDocumentPointerDown);
    else doc.removeEventListener('pointerdown', this.handleDocumentPointerDown);
  }

  private readonly handleDocumentPointerDown = (event: Event): void => {
    if (!this.collapsedByWidth || !this.open) return;
    if (event.composedPath().includes(this.host)) return;
    this.setOpen(false, NAVBAR_TOGGLE_REASON.outside);
  };

  @Listen('focusout')
  handleFocusOut(event: FocusEvent): void {
    if (!this.collapsedByWidth || !this.open) return;
    const next = event.relatedTarget as Node | null;
    // A null relatedTarget is a window blur or a hidden element: not a reason to close.
    if (!next || this.host.contains(next)) return;
    this.setOpen(false, NAVBAR_TOGGLE_REASON.focusOut);
  }

  @Listen('click')
  handleHostClick(event: MouseEvent): void {
    if (!this.collapsedByWidth || !this.open) return;
    const path = event.composedPath() as Element[];
    const end = path.indexOf(this.host);
    const inside = end === -1 ? path : path.slice(0, end);
    const isElement = (node: Element): boolean => typeof node.getAttribute === 'function';
    const inLinks = inside.some(
      (node) =>
        isElement(node) && node.parentNode === this.host && node.getAttribute('slot') === 'links',
    );
    const onLink = inside.some(
      (node) => isElement(node) && node.tagName === 'A' && node.hasAttribute('href'),
    );
    if (!inLinks || !onLink) return;
    // Close after the click has been handled, whether or not a router canceled it. Focus stays.
    clearTimeout(this.linkCloseTimer);
    this.linkCloseTimer = setTimeout(() => {
      if (this.collapsedByWidth && this.open) this.setOpen(false, NAVBAR_TOGGLE_REASON.link);
    }, 0);
  }

  private readonly handleMenuButtonClick = (): void => {
    this.setOpen(!this.open, NAVBAR_TOGGLE_REASON.menuButton);
  };

  private readonly handleNavKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || !this.collapsedByWidth || !this.open) return;
    const fromPanel = this.focusInsideLinks();
    event.preventDefault();
    if (fromPanel) this.menuButtonElement?.focus();
    this.setOpen(false, NAVBAR_TOGGLE_REASON.escape);
  };

  render() {
    const collapsed = this.collapsedByWidth;
    const expanded = collapsed && this.open;
    const label = this.label?.trim() || NAVBAR_DEFAULT_LABEL;
    const menuLabel = this.menuLabel?.trim() || NAVBAR_DEFAULT_MENU_LABEL;

    return (
      <Host collapsed={collapsed}>
        <div part="base" class="navbar">
          <div part="brand" class="navbar__brand">
            <slot name="brand" />
          </div>
          <nav
            part="nav"
            class="navbar__nav"
            aria-label={label}
            tabindex="-1"
            onKeyDown={this.handleNavKeyDown}
            ref={(element) => {
              this.navElement = element;
            }}
          >
            <button
              part="menu-button"
              class="navbar__menu-button"
              type="button"
              aria-expanded={expanded ? 'true' : 'false'}
              aria-controls={LINKS_ID}
              hidden={!collapsed}
              onClick={this.handleMenuButtonClick}
              ref={(element) => {
                this.menuButtonElement = element;
              }}
            >
              <svg
                part="menu-icon"
                class="navbar__menu-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
              <span class="navbar__visually-hidden">{menuLabel}</span>
            </button>
            <div
              part="links"
              id={LINKS_ID}
              class="navbar__links"
              hidden={collapsed && !this.open}
              ref={(element) => {
                this.linksElement = element;
              }}
            >
              <slot name="links" />
            </div>
          </nav>
          <div part="actions" class="navbar__actions">
            <slot name="actions" />
          </div>
        </div>
      </Host>
    );
  }
}
