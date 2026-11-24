import { Component, Element, Host, Listen, Prop, Watch, h } from '@stencil/core';
import { ITEM_UPDATE_EVENT } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { ACCORDION_MODE, isAccordionMode, type AccordionMode } from '../internal/accordion';

const ITEM_TAG = 'au-accordion-item';

/** The parts of an item the parent reads and writes (it owns `open` in single mode, `false` only). */
type AccordionItemHost = HTMLElement & { open: boolean };

@Component({
  tag: 'au-accordion',
  styleUrl: 'au-accordion.scss',
  shadow: true,
})
export class AuAccordion {
  @Element() host!: HTMLElement;

  /**
   * `multiple` lets any number of items be open. `single` copies the rules of the native
   * `<details name>` group: opening an item closes the others, and all may be closed.
   */
  @Prop({ reflect: true }) mode: AccordionMode = ACCORDION_MODE.multiple;

  private slotElement: HTMLSlotElement | undefined;
  private items: AccordionItemHost[] = [];
  /** The last `open` state the parent saw for each item, to tell a transition from a re-sync. */
  private readonly seenOpen = new WeakMap<AccordionItemHost, boolean>();
  /** The last item the parent saw transition to open, in either mode. */
  private current: AccordionItemHost | null = null;

  componentWillLoad(): void {
    this.checkMode();
  }

  componentDidLoad(): void {
    this.discoverItems();
  }

  @Watch('mode')
  protected handleModeChange(): void {
    this.checkMode();
    this.enforceSingle();
  }

  @Listen(ITEM_UPDATE_EVENT)
  protected handleItemUpdate(event: Event): void {
    const item = event.target as AccordionItemHost;
    // Items of a nested accordion bubble through this host too: they are not in this list.
    if (!this.items.includes(item)) return;
    const wasOpen = this.seenOpen.get(item) ?? false;
    const isOpen = item.open === true;
    this.seenOpen.set(item, isOpen);
    if (!isOpen || wasOpen) return;
    this.current = item;
    if (this.safeMode === ACCORDION_MODE.single) this.closeOthers(item);
  }

  private get safeMode(): AccordionMode {
    return isAccordionMode(this.mode) ? this.mode : ACCORDION_MODE.multiple;
  }

  private checkMode(): void {
    if (isAccordionMode(this.mode)) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-accordion:mode',
      `au-accordion: mode "${String(this.mode)}" is not supported. Use "multiple" or "single"; behaving as "multiple".`,
    );
  }

  /** The assigned `au-accordion-item` elements, in DOM order; nested accordions are not included. */
  private readonly discoverItems = (): void => {
    const assigned = this.slotElement?.assignedElements({ flatten: true }) ?? [];
    this.items = assigned.filter(
      (element) => element.localName === ITEM_TAG,
    ) as AccordionItemHost[];
    // The state found now is not a transition: it is how the markup arrived.
    for (const item of this.items) {
      if (!this.seenOpen.has(item)) this.seenOpen.set(item, item.open === true);
    }
    if (this.current && !this.items.includes(this.current)) this.current = null;
    this.enforceSingle();
  };

  private closeOthers(keeper: AccordionItemHost): void {
    for (const item of this.items) {
      if (item !== keeper && item.open === true) item.open = false;
    }
  }

  /** Several open items in single mode: keep the current one if it is still open, else the first. */
  private enforceSingle(): void {
    if (this.safeMode !== ACCORDION_MODE.single) return;
    const open = this.items.filter((item) => item.open === true);
    if (open.length < 2) return;
    const keeper =
      this.current && open.includes(this.current) ? this.current : (open[0] as AccordionItemHost);
    this.closeOthers(keeper);
  }

  render() {
    return (
      <Host>
        <div part="base" class="accordion">
          <slot
            onSlotchange={this.discoverItems}
            ref={(element) => {
              this.slotElement = element;
            }}
          />
        </div>
      </Host>
    );
  }
}
