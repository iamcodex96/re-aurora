import { Component, Element, Listen, Method, Prop, h } from '@stencil/core';
import { normalizeAriaCurrent } from '../../../shared/navigation';
import { revealInScrollContainer } from '../internal/reveal';
import { SIDEBAR_NAV_DEFAULT_LABEL } from './au-sidebar-nav.constants';

/** How many frames the scroll waits for the revealed groups to be rendered before it gives up. */
const MAX_RENDER_FRAMES = 10;

type GroupHost = HTMLElement & { open?: boolean; nonCollapsible?: boolean };

@Component({
  tag: 'au-sidebar-nav',
  styleUrl: 'au-sidebar-nav.scss',
  shadow: true,
})
export class AuSidebarNav {
  @Element() host!: HTMLElement;

  /**
   * Accessible name of the `<nav>` landmark. A blank value falls back to `Sidebar`. Use this, not
   * a host `aria-label`, which is not forwarded. Not reflected.
   */
  @Prop() label?: string;

  /** Turns off the automatic reveal of the current link. `revealCurrent()` still works. */
  @Prop({ attribute: 'no-auto-reveal', reflect: true }) noAutoReveal = false;

  /**
   * Opens the collapsed groups that hold the current link and scrolls it into view inside its
   * nearest scroll container (never the page). Works even with `no-auto-reveal`. It resolves once
   * the groups are open and the first scroll attempt has run; a scroll deferred because the sidebar
   * has no size yet is not awaited.
   */
  @Method()
  async revealCurrent(): Promise<void> {
    const current = this.findCurrentLink();
    this.currentLink = current;
    if (!current) return;
    this.openGroupsAround(current);
    await this.scheduleScroll(current);
  }

  private loaded = false;
  /** The link the last sync saw as current: the reveal runs when its identity changes. */
  private currentLink: Element | null = null;
  private mutationObserver: MutationObserver | undefined;
  private sizeObserver: ResizeObserver | undefined;
  /** Identifies the latest scheduled scroll, so a newer reveal supersedes an older one. */
  private scrollToken: object | null = null;

  componentDidLoad(): void {
    this.loaded = true;
    this.observe();
    this.sync();
  }

  connectedCallback(): void {
    if (!this.loaded) return;
    this.observe();
    this.sync();
  }

  disconnectedCallback(): void {
    this.mutationObserver?.disconnect();
    this.mutationObserver = undefined;
    this.sizeObserver?.disconnect();
    this.sizeObserver = undefined;
    this.scrollToken = null;
  }

  /** A link changed `aria-current`, `href` or `disabled`. Nested sidebars' events are filtered in sync. */
  @Listen('au-item-update')
  handleItemUpdate(): void {
    this.sync();
  }

  /** Observe the light DOM: nested slots do not notify this element through `slotchange`. */
  private observe(): void {
    if (typeof MutationObserver === 'undefined' || this.mutationObserver) return;
    this.mutationObserver = new MutationObserver(() => this.sync());
    this.mutationObserver.observe(this.host, { childList: true, subtree: true });
  }

  /** The links of this sidebar only, in DOM order: links of a nested sidebar belong to it. */
  private ownLinks(): Element[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('au-nav-link')).filter(
      (link) => link.closest('au-sidebar-nav') === this.host,
    );
  }

  /** The first own link whose `aria-current` is a supported token. */
  private findCurrentLink(): Element | null {
    return (
      this.ownLinks().find((link) => {
        // The prop when the link is upgraded, else the attribute (an un-upgraded link has none).
        const raw =
          (link as Element & { ariaCurrent?: string | null }).ariaCurrent ??
          link.getAttribute('aria-current');
        return normalizeAriaCurrent(raw).value !== null;
      }) ?? null
    );
  }

  /** Reveal when the identity of the current link changes. Same link again: nothing. */
  private sync(): void {
    const current = this.findCurrentLink();
    if (current === this.currentLink) return;
    this.currentLink = current;
    if (!current || this.noAutoReveal) return;
    this.openGroupsAround(current);
    void this.scheduleScroll(current);
  }

  /** The only parent write on a group: `open = true`, never `false`, on the groups holding `link`. */
  private openGroupsAround(link: Element): void {
    for (let node = link.parentElement; node && node !== this.host; node = node.parentElement) {
      if (node.tagName !== 'AU-NAV-GROUP') continue;
      const group = node as GroupHost;
      if (!group.nonCollapsible && !group.open) group.open = true;
    }
  }

  private afterFrame(callback: () => void): void {
    const view = this.host.ownerDocument.defaultView;
    if (view && typeof view.requestAnimationFrame === 'function') {
      view.requestAnimationFrame(() => callback());
    } else {
      setTimeout(callback, 16);
    }
  }

  private isHostEmpty(): boolean {
    if (typeof this.host.getBoundingClientRect !== 'function') return false;
    const { width, height } = this.host.getBoundingClientRect();
    return width === 0 && height === 0;
  }

  /**
   * After the next frame (the opened groups have rendered), scroll the nearest scroll container.
   * Resolves after that first attempt, whether it scrolled or was deferred.
   */
  private scheduleScroll(link: Element): Promise<void> {
    this.sizeObserver?.disconnect();
    this.sizeObserver = undefined;
    const token = {};
    this.scrollToken = token;
    return new Promise<void>((resolve) => {
      this.afterFrame(() => {
        this.attemptScroll(link, token, 0);
        resolve();
      });
    });
  }

  private attemptScroll(link: Element, token: object, frame: number): void {
    if (this.scrollToken !== token || !this.host.isConnected || !link.isConnected) return;
    // No size yet (for example inside a closed dialog): wait for the first non-zero size.
    if (this.isHostEmpty()) {
      this.deferUntilSized(link, token);
      return;
    }
    const target = link.shadowRoot?.querySelector('a') ?? link;
    // The group that holds the link may not have rendered its content yet.
    const rendered =
      typeof target.getClientRects !== 'function' || target.getClientRects().length > 0;
    if (!rendered && frame < MAX_RENDER_FRAMES) {
      this.afterFrame(() => this.attemptScroll(link, token, frame + 1));
      return;
    }
    revealInScrollContainer(target);
  }

  private deferUntilSized(link: Element, token: object): void {
    if (typeof ResizeObserver === 'undefined' || this.sizeObserver) return;
    this.sizeObserver = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry || (entry.contentRect.width === 0 && entry.contentRect.height === 0)) return;
      this.sizeObserver?.disconnect();
      this.sizeObserver = undefined;
      this.attemptScroll(link, token, 0);
    });
    this.sizeObserver.observe(this.host);
  }

  render() {
    const label = this.label?.trim() || SIDEBAR_NAV_DEFAULT_LABEL;
    return (
      <nav part="nav" class="sidebar" aria-label={label}>
        <div part="items" class="sidebar__items">
          <slot />
        </div>
      </nav>
    );
  }
}
