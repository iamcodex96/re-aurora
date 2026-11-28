import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { LIST_SIZE, isListSize } from './au-list.constants';
import type { ListSize } from './au-list.types';

const ITEM_TAG = 'au-list-item';
/** Elements that render nothing and so never count as a foreign child. */
const IGNORED_TAGS = new Set(['template', 'script', 'style']);

/**
 * A list of rows. The host is the `list` (component-owned role), and its items are
 * `au-list-item` children. The consumer names the list on the host (`aria-label` or
 * `aria-labelledby`); the component writes no name. `size` and `dividers` reach the items through
 * private inherited custom properties, so the parent writes nothing on its children.
 *
 * @slot - `au-list-item` elements only.
 */
@Component({
  tag: 'au-list',
  styleUrl: 'au-list.scss',
  shadow: true,
})
export class AuList {
  @Element() host!: HTMLElement;

  /** Row density: `small` or `medium`. Unsupported values render `medium` and warn once. */
  @Prop({ mutable: true, reflect: true }) size: ListSize = LIST_SIZE.medium;

  /** Draws a divider between rows (a border above every item but the first). */
  @Prop({ reflect: true }) dividers = false;

  private slotElement: HTMLSlotElement | undefined;

  @Watch('size')
  protected sizeChanged(): void {
    this.normalizeSize();
  }

  componentWillLoad(): void {
    this.normalizeSize();
  }

  componentDidLoad(): void {
    this.warnAboutChildren();
  }

  componentDidRender(): void {
    this.enforceRole();
  }

  /** The component is the one writer of `role`: a consumer value (`log`, `menu`) is put back. */
  private enforceRole(): void {
    if (this.host.getAttribute('role') !== 'list') this.host.setAttribute('role', 'list');
  }

  /** An unsupported size renders `medium` (also on the reflected attribute) and warns once. */
  private normalizeSize(): void {
    if (isListSize(this.size)) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-list:size',
      `au-list: size=${JSON.stringify(this.size)} is not supported and renders "medium". Use "small" or "medium".`,
    );
    this.size = LIST_SIZE.medium;
  }

  private readonly handleSlotChange = (): void => {
    this.warnAboutChildren();
  };

  /** Discovery is only used to warn: the list writes nothing on its items. */
  private warnAboutChildren(): void {
    const nodes = this.slotElement?.assignedElements({ flatten: true }) ?? [];
    const foreign = nodes.find(
      (element) => element.localName !== ITEM_TAG && !IGNORED_TAGS.has(element.localName),
    );
    if (!foreign) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-list:foreign-child',
      `au-list: <${foreign.localName}> is not an ${ITEM_TAG}. It would be a child of the list that is not a listitem. Only ${ITEM_TAG} belongs in the default slot.`,
    );
  }

  render() {
    return (
      <Host role="list">
        <div part="base" class="list">
          <slot
            onSlotchange={this.handleSlotChange}
            ref={(element) => {
              this.slotElement = element;
            }}
          />
        </div>
      </Host>
    );
  }
}
