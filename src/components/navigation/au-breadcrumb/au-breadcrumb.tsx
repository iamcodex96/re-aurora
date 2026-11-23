import { Component, Element, Listen, Prop, h } from '@stencil/core';
import { ITEM_UPDATE_EVENT } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { BREADCRUMB_DEFAULT_LABEL, BREADCRUMB_ITEM_TAG } from './au-breadcrumb.constants';

type ItemHost = HTMLElement & { current: boolean };

@Component({
  tag: 'au-breadcrumb',
  styleUrl: 'au-breadcrumb.scss',
  shadow: true,
})
export class AuBreadcrumb {
  @Element() host!: HTMLElement;

  /**
   * Accessible name of the `<nav>` landmark. A blank value falls back to `Breadcrumb`. Use this,
   * not a host `aria-label`, which is not forwarded. Not reflected.
   */
  @Prop() label?: string;

  private slotElement: HTMLSlotElement | undefined;
  private items: ItemHost[] = [];
  /** True while the parent writes `current`; `au-item-update` is ignored meanwhile. */
  private syncing = false;
  private loaded = false;

  connectedCallback(): void {
    // A reconnected host re-reads its items.
    if (this.loaded) this.discoverItems();
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.discoverItems();
  }

  /** An item's `current` was written by someone else: put it back. */
  @Listen(ITEM_UPDATE_EVENT)
  protected handleItemUpdate(event: Event): void {
    if (this.syncing || !this.items.includes(event.target as ItemHost)) return;
    this.sync();
  }

  private readonly handleSlotChange = (): void => {
    this.discoverItems();
  };

  /** Reads the assigned items and warns about anything else in the slot. */
  private discoverItems(): void {
    const nodes = this.slotElement?.assignedElements({ flatten: true }) ?? [];
    this.items = nodes.filter((element) => element.localName === BREADCRUMB_ITEM_TAG) as ItemHost[];
    const foreign = nodes.find((element) => element.localName !== BREADCRUMB_ITEM_TAG);
    if (foreign) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-breadcrumb:foreign-child',
        `au-breadcrumb: <${foreign.localName}> is not an ${BREADCRUMB_ITEM_TAG} and is ignored. Only ${BREADCRUMB_ITEM_TAG} belongs in the default slot.`,
      );
    }
    this.sync();
  }

  /** `current` is true on the last item and false on every other one. */
  private sync(): void {
    const last = this.items.length - 1;
    this.syncing = true;
    try {
      this.items.forEach((item, index) => {
        const current = index === last;
        if (item.current !== current) item.current = current;
      });
    } finally {
      this.syncing = false;
    }
  }

  render() {
    const label = this.label?.trim() || BREADCRUMB_DEFAULT_LABEL;
    return (
      <nav part="nav" class="breadcrumb" aria-label={label}>
        <ol part="list" class="breadcrumb__list">
          <slot
            onSlotchange={this.handleSlotChange}
            ref={(element) => {
              this.slotElement = element;
            }}
          />
        </ol>
      </nav>
    );
  }
}
