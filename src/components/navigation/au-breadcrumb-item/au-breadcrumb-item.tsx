import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import { NEW_TAB_ICON_PATHS, resolveLinkState } from '../../../shared/navigation';
import { dispatchItemUpdate } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';

@Component({
  tag: 'au-breadcrumb-item',
  styleUrl: 'au-breadcrumb-item.scss',
  shadow: true,
})
export class AuBreadcrumbItem {
  @Element() host!: HTMLElement;

  /** Destination. A blank or missing value renders a text crumb (a level without a page). Not reflected. */
  @Prop() href?: string;

  /** Link target. `_blank` adds `rel` tokens and the new-tab indicator. Not reflected. */
  @Prop() target?: string;

  /** Link `rel` tokens. Merged with `noopener noreferrer` for `_blank`. Not reflected. */
  @Prop() rel?: string;

  /** Visually hidden text that tells a screen reader a link opens a new tab. Localizable. */
  @Prop({ attribute: 'new-tab-label' }) newTabLabel?: string;

  /**
   * Whether this is the current page. Written by `au-breadcrumb` only: `true` on the last item,
   * `false` on the others. A consumer write is reverted at the next sync.
   */
  @Prop({ mutable: true, reflect: true }) current = false;

  // The parent re-syncs on this internal event and puts a consumer write back.
  @Watch('current')
  protected notifyParent(): void {
    dispatchItemUpdate(this.host);
  }

  componentWillLoad(): void {
    const doc = this.host.ownerDocument;
    if (this.host.hasAttribute('aria-current')) {
      warnOncePerDocument(
        doc,
        'au-breadcrumb-item:aria-current',
        'au-breadcrumb-item: aria-current on the host is not supported and was removed. au-breadcrumb marks the last item as the current page.',
      );
    }
    if (this.host.parentElement?.localName !== 'au-breadcrumb') {
      warnOncePerDocument(
        doc,
        'au-breadcrumb-item:no-parent',
        'au-breadcrumb-item: this item is not a child of au-breadcrumb, so it is a list item without a list.',
      );
    }
    this.enforceHostCurrent();
  }

  componentDidRender(): void {
    this.enforceHostCurrent();
  }

  /** Only a current text crumb has `aria-current` on its host (BC6a). */
  private get hostCurrent(): boolean {
    return this.current && !resolveLinkState(this.linkInput()).isLink;
  }

  /**
   * Stencil only removes attributes it rendered, so a consumer's host `aria-current` would
   * survive. The item is its one writer: make the attribute match what it renders.
   */
  private enforceHostCurrent(): void {
    const expected = this.hostCurrent ? 'page' : null;
    if (this.host.getAttribute('aria-current') === expected) return;
    if (expected) this.host.setAttribute('aria-current', expected);
    else this.host.removeAttribute('aria-current');
  }

  private linkInput() {
    return {
      href: this.href,
      target: this.target,
      rel: this.rel,
      newTabLabel: this.newTabLabel,
      unavailable: false,
    };
  }

  render() {
    const link = resolveLinkState(this.linkInput());
    return (
      <Host role="listitem" aria-current={this.hostCurrent ? 'page' : undefined}>
        <span class="separator" part="separator" aria-hidden="true" />
        {link.isLink ? (
          <a
            class="link"
            part="link"
            {...link.attributes}
            aria-current={this.current ? 'page' : undefined}
          >
            <slot />
            {link.opensNewTab ? <span class="link__visually-hidden">{link.newTabText}</span> : null}
            {link.opensNewTab ? (
              <svg
                class="link__new-tab-icon"
                part="new-tab-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                {NEW_TAB_ICON_PATHS.map((d) => (
                  <path d={d} />
                ))}
              </svg>
            ) : null}
          </a>
        ) : (
          <span class="text" part="text">
            <slot />
          </span>
        )}
      </Host>
    );
  }
}
