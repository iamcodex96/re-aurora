import { Component, Element, Prop, Watch, h } from '@stencil/core';
import {
  NEW_TAB_ICON_PATHS,
  normalizeAriaCurrent,
  resolveLinkState,
} from '../../../shared/navigation';
import { dispatchItemUpdate } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';

@Component({
  tag: 'au-nav-link',
  styleUrl: 'au-nav-link.scss',
  shadow: true,
})
export class AuNavLink {
  @Element() host!: HTMLElement;

  /** Destination of the link. A blank value renders an unavailable link and warns once. Not reflected. */
  @Prop() href?: string;

  /** Link target. `_blank` adds `rel` tokens and the new-tab indicator. Not reflected. */
  @Prop() target?: string;

  /** Link `rel` tokens. Merged with `noopener noreferrer` for `_blank`. Not reflected. */
  @Prop() rel?: string;

  /** Visually hidden text that tells a screen reader a link opens a new tab. Localizable. */
  @Prop({ attribute: 'new-tab-label' }) newTabLabel?: string;

  /**
   * The current item of a set: `page`, `step`, `location`, `date`, `time` or `true`. `false` is
   * omitted. Written by the consumer or router, rendered on the inner link only, never reflected.
   */
  @Prop({ attribute: 'aria-current' }) ariaCurrent?: string;

  /** Makes the link unavailable: no `href`, not focusable, and its click is canceled and stopped. */
  @Prop({ reflect: true }) disabled = false;

  // The parent (au-sidebar-nav) re-syncs on this internal event; the navbar ignores it.
  @Watch('ariaCurrent')
  @Watch('href')
  @Watch('disabled')
  protected notifyParent(): void {
    dispatchItemUpdate(this.host);
  }

  componentWillRender(): void {
    this.warnAboutValues();
  }

  /** One warning per document and key for values that are not rendered. */
  private warnAboutValues(): void {
    const doc = this.host.ownerDocument;
    const current = normalizeAriaCurrent(this.ariaCurrent);
    if (current.invalid) {
      warnOncePerDocument(
        doc,
        'au-nav-link:aria-current',
        `au-nav-link: aria-current="${this.ariaCurrent}" is not supported and was not rendered. Use page, step, location, date, time or true.`,
      );
    }
    if (typeof this.href === 'string' && this.href.trim() === '') {
      warnOncePerDocument(
        doc,
        'au-nav-link:blank-href',
        'au-nav-link: href is blank, so the link is unavailable. A navigation item needs a destination.',
      );
    }
  }

  private get isAvailable(): boolean {
    return typeof this.href === 'string' && this.href.trim() !== '' && !this.disabled;
  }

  private readonly handleClick = (event: MouseEvent): void => {
    // An <a> without href still fires click, unlike a disabled <button>: stop it here.
    if (this.isAvailable) return;
    event.preventDefault();
    event.stopPropagation();
  };

  render() {
    const link = resolveLinkState({
      href: this.href,
      target: this.target,
      rel: this.rel,
      newTabLabel: this.newTabLabel,
      unavailable: this.disabled,
    });
    const current = normalizeAriaCurrent(this.ariaCurrent).value;

    return (
      <a
        class="link"
        part="link"
        {...link.attributes}
        aria-current={current ?? undefined}
        onClick={this.handleClick}
      >
        <slot name="start" />
        <span class="link__content" part="content">
          <slot />
        </span>
        <slot name="end" />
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
    );
  }
}
