import { Component, Element, Host, Prop, State, Watch, h } from '@stencil/core';
import {
  NEW_TAB_ICON_PATHS,
  normalizeAriaCurrent,
  resolveLinkState,
} from '../../../shared/navigation';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { hasInteractiveContent } from './internal/interactive-content';

const LIST_TAG = 'au-list';

type SlotName = 'default' | 'leading' | 'description' | 'trailing';
const SLOT_NAMES: readonly SlotName[] = ['default', 'leading', 'description', 'trailing'];

/**
 * One row of an `au-list`. The host is the `listitem` (component-owned role). The title is the
 * default slot; `leading`, `description` and `trailing` hold decorative or secondary content.
 * With an `href` the row is one native link: the link wraps the title only and is stretched over
 * the whole row, so the row has one tab stop, one focus ring and the title as its name.
 *
 * @slot - The title, phrasing content.
 * @slot leading - A decorative icon or avatar.
 * @slot description - A subtitle. In link mode it is the link's description.
 * @slot trailing - Short metadata, a badge or a decorative chevron.
 */
@Component({
  tag: 'au-list-item',
  styleUrl: 'au-list-item.scss',
  shadow: { delegatesFocus: true },
})
export class AuListItem {
  @Element() host!: HTMLElement;

  /** Destination. A non-blank value turns the row into a link. Rendered as written. Not reflected. */
  @Prop() href?: string;

  /** Link target. `_blank` adds `rel` tokens and the new-tab indicator. Not reflected. */
  @Prop() target?: string;

  /** Link `rel` tokens. Merged with `noopener noreferrer` for `_blank`. Not reflected. */
  @Prop() rel?: string;

  /** Visually hidden text that tells a screen reader a link opens a new tab. Localizable. */
  @Prop({ attribute: 'new-tab-label' }) newTabLabel?: string;

  /**
   * The current item: `page`, `step`, `location`, `date`, `time` or `true`. `false` is omitted. Set
   * by the consumer or router. On a link it is `aria-current` of the inner link; on a static item
   * it is `aria-current` of the host. Never reflected.
   */
  @Prop() current?: string;

  /** Makes a link row unavailable (not focusable, click canceled). Ignored on a static item. */
  @Prop({ reflect: true }) disabled = false;

  /** True while the slot holds an element or non-blank text. Written to `has-*` host attributes. */
  @State() private hasLeading = false;
  @State() private hasDescription = false;
  @State() private hasTrailing = false;

  private readonly slots: Partial<Record<SlotName, HTMLSlotElement>> = {};

  @Watch('href')
  protected hrefChanged(): void {
    this.inspectInteractiveContent();
  }

  componentWillLoad(): void {
    const doc = this.host.ownerDocument;
    if (this.host.hasAttribute('aria-current')) {
      warnOncePerDocument(
        doc,
        'au-list-item:aria-current',
        'au-list-item: aria-current on the host is not supported and was removed. Use the current attribute: the item writes aria-current on its link, or on itself when it is static.',
      );
    }
    if (this.host.parentElement?.localName !== LIST_TAG) {
      warnOncePerDocument(
        doc,
        'au-list-item:no-parent',
        'au-list-item: this item is not a child of au-list, so it is a listitem without a list.',
      );
    }
    this.measure();
  }

  componentWillRender(): void {
    if (normalizeAriaCurrent(this.current).invalid) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-list-item:current',
        `au-list-item: current="${this.current}" is not supported and was not rendered. Use page, step, location, date, time or true.`,
      );
    }
  }

  componentDidLoad(): void {
    this.inspectInteractiveContent();
  }

  componentDidRender(): void {
    this.enforceHostCurrent();
  }

  private linkInput() {
    return {
      href: this.href,
      target: this.target,
      rel: this.rel,
      newTabLabel: this.newTabLabel,
      unavailable: this.disabled,
    };
  }

  private get isLink(): boolean {
    return resolveLinkState(this.linkInput()).isLink;
  }

  /** Only a static item has `aria-current` on its host (LS-D7). */
  private get hostCurrent(): string | null {
    return this.isLink ? null : normalizeAriaCurrent(this.current).value;
  }

  /**
   * Stencil only removes attributes it rendered, so a consumer's host `aria-current` would
   * survive. The item is its one writer: make the attribute match what it renders.
   */
  private enforceHostCurrent(): void {
    const expected = this.hostCurrent;
    if (this.host.getAttribute('aria-current') === expected) return;
    if (expected) this.host.setAttribute('aria-current', expected);
    else this.host.removeAttribute('aria-current');
  }

  /** The nodes in a slot: the assigned ones once rendered, else the matching light-DOM children. */
  private nodesIn(name: SlotName): Node[] {
    const slot = this.slots[name];
    if (slot) return slot.assignedNodes({ flatten: true });
    return Array.from(this.host.childNodes).filter((node) => {
      if (node.nodeType !== 1) return name === 'default';
      const slotName = (node as Element).getAttribute('slot');
      return name === 'default' ? !slotName : slotName === name;
    });
  }

  private has(name: SlotName): boolean {
    return this.nodesIn(name).some(
      (node) =>
        node.nodeType === 1 || (node.nodeType === 3 && (node.textContent ?? '').trim() !== ''),
    );
  }

  private measure(): void {
    this.hasLeading = this.has('leading');
    this.hasDescription = this.has('description');
    this.hasTrailing = this.has('trailing');
  }

  /** A link row is one tab stop: a control in a slot would sit under the overlay (LS-D6). */
  private inspectInteractiveContent(): void {
    if (!this.isLink) return;
    const elements = SLOT_NAMES.flatMap((name) => this.nodesIn(name)).filter(
      (node): node is Element => node.nodeType === 1,
    );
    if (!hasInteractiveContent(elements)) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-list-item:interactive-content',
      'au-list-item: a link row holds interactive content (a link, button or form control) in a slot. The row is already one link, so it would sit under the link overlay and add a tab stop. Keep the slots to phrasing content, or use a static item.',
    );
  }

  private readonly handleSlotChange = (): void => {
    this.measure();
    this.inspectInteractiveContent();
  };

  private readonly handleClick = (event: MouseEvent): void => {
    // An <a> without href still fires click, unlike a disabled <button>: stop it here.
    if (!this.isLink || !this.disabled) return;
    event.preventDefault();
    event.stopPropagation();
  };

  private slotRef(name: SlotName) {
    return (element: HTMLSlotElement | undefined): void => {
      if (element) this.slots[name] = element;
      else delete this.slots[name];
    };
  }

  private baseClasses(): Record<string, boolean> {
    const link = resolveLinkState(this.linkInput());
    return {
      item: true,
      'item--link': link.isLink && !this.disabled,
      'item--current': normalizeAriaCurrent(this.current).value !== null,
    };
  }

  private renderLink() {
    const link = resolveLinkState(this.linkInput());
    const current = normalizeAriaCurrent(this.current).value;
    return (
      <a
        part="link"
        class="item__link"
        {...link.attributes}
        {...(current ? { 'aria-current': current } : {})}
        {...(this.hasDescription ? { 'aria-describedby': 'description' } : {})}
        onClick={this.handleClick}
      >
        <slot onSlotchange={this.handleSlotChange} ref={this.slotRef('default')} />
        {link.opensNewTab ? <span class="item__visually-hidden">{link.newTabText}</span> : null}
        {link.opensNewTab ? (
          <svg
            class="item__new-tab-icon"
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

  render() {
    const hostCurrent = this.hostCurrent;
    return (
      <Host
        role="listitem"
        {...(hostCurrent ? { 'aria-current': hostCurrent } : {})}
        {...(this.hasLeading ? { 'has-leading': '' } : {})}
        {...(this.hasDescription ? { 'has-description': '' } : {})}
        {...(this.hasTrailing ? { 'has-trailing': '' } : {})}
      >
        <div part="base" class={this.baseClasses()}>
          <span part="leading" class="item__leading">
            <slot
              name="leading"
              onSlotchange={this.handleSlotChange}
              ref={this.slotRef('leading')}
            />
          </span>
          <span part="content" class="item__content">
            {this.isLink ? (
              this.renderLink()
            ) : (
              <span part="label" class="item__label">
                <slot onSlotchange={this.handleSlotChange} ref={this.slotRef('default')} />
              </span>
            )}
            <span part="description" class="item__description" id="description">
              <slot
                name="description"
                onSlotchange={this.handleSlotChange}
                ref={this.slotRef('description')}
              />
            </span>
          </span>
          <span part="trailing" class="item__trailing">
            <slot
              name="trailing"
              onSlotchange={this.handleSlotChange}
              ref={this.slotRef('trailing')}
            />
          </span>
        </div>
      </Host>
    );
  }
}
