import { Component, Element, Prop, State, h } from '@stencil/core';
import { PADDING } from '../../../foundations/constants';
import {
  CARD_VARIANT,
  getCardPaddingClass,
  isCardPadding,
  isCardVariant,
} from './au-card.constants';
import type { CardPadding, CardVariant } from './au-card.types';

@Component({
  tag: 'au-card',
  styleUrl: 'au-card.scss',
  shadow: true,
})
export class AuCard {
  @Element() host!: HTMLElement;

  /** Visual treatment of the card surface. Unknown values fall back to `surface`. */
  @Prop({ reflect: true }) variant: CardVariant = CARD_VARIANT.surface;

  /** Internal spacing for the default, header, and footer slots. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) padding: CardPadding = PADDING.medium;

  @State() private hasHeaderContent = false;
  @State() private hasFooterContent = false;

  componentDidLoad(): void {
    this.refreshSlotPresence();
  }

  private get safeVariant(): CardVariant {
    return isCardVariant(this.variant) ? this.variant : CARD_VARIANT.surface;
  }

  private get safePadding(): CardPadding {
    return isCardPadding(this.padding) ? this.padding : PADDING.medium;
  }

  private hasAssignedContent(slot: HTMLSlotElement): boolean {
    if (slot.assignedElements({ flatten: true }).length > 0) return true;
    return slot
      .assignedNodes({ flatten: true })
      .some((node) => node.nodeType === 3 && Boolean(node.textContent?.trim()));
  }

  private refreshSlotPresence(): void {
    const root = this.host.shadowRoot;
    const header = root?.querySelector<HTMLSlotElement>('slot[name="header"]');
    const footer = root?.querySelector<HTMLSlotElement>('slot[name="footer"]');

    if (header) this.hasHeaderContent = this.hasAssignedContent(header);
    if (footer) this.hasFooterContent = this.hasAssignedContent(footer);
  }

  private handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const hasContent = this.hasAssignedContent(slot);

    if (slot.name === 'header' && this.hasHeaderContent !== hasContent) {
      this.hasHeaderContent = hasContent;
    } else if (slot.name === 'footer' && this.hasFooterContent !== hasContent) {
      this.hasFooterContent = hasContent;
    }
  };

  render() {
    return (
      <div
        class={`card card--${this.safeVariant} card--padding-${getCardPaddingClass(this.safePadding)}`}
        part="container"
      >
        <div class="card__section card__header" part="header" hidden={!this.hasHeaderContent}>
          <slot name="header" onSlotchange={this.handleSlotChange} />
        </div>
        <div class="card__body" part="body">
          <slot />
        </div>
        <div class="card__section card__footer" part="footer" hidden={!this.hasFooterContent}>
          <slot name="footer" onSlotchange={this.handleSlotChange} />
        </div>
      </div>
    );
  }
}
