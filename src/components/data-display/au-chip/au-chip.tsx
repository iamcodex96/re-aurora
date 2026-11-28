import { Component, Element, Event, Host, Prop, h } from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import { ICONS } from '../../../foundations/icons/icon.constants';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  CHIP_DEFAULT_REMOVE_LABEL,
  CHIP_REMOVE_REASON,
  CHIP_SIZE,
  CHIP_VARIANT,
  isChipSize,
  isChipVariant,
} from './au-chip.constants';
import type {
  AuChipBeforeRemoveDetail,
  AuChipChangeDetail,
  ChipRemoveReason,
  ChipSize,
  ChipVariant,
} from './au-chip.types';
import { findNeighborChip } from './internal/neighbor';
import { isRemoveKey } from './internal/remove-key';

@Component({
  tag: 'au-chip',
  styleUrl: 'au-chip.scss',
  shadow: true,
})
export class AuChip {
  @Element() host!: HTMLElement;

  /** Renders the toggle button (`aria-pressed`). */
  @Prop({ reflect: true }) selectable = false;

  /** Pressed state of a selectable chip. Ignored unless `selectable`. */
  @Prop({ reflect: true, mutable: true }) selected = false;

  /** Renders the remove button. */
  @Prop({ reflect: true }) removable = false;

  /** Hides the chip. Set by a user removal (unless canceled) or by the consumer. */
  @Prop({ reflect: true, mutable: true }) removed = false;

  /** Disables both buttons. A static chip only dims. */
  @Prop({ reflect: true }) disabled = false;

  /** The verb of the remove button's name. Trimmed; blank falls back to `Remove`. */
  @Prop({ attribute: 'remove-label' }) removeLabel: string = CHIP_DEFAULT_REMOVE_LABEL;

  /** Preset size. Unsupported values render `medium` and warn once. */
  @Prop({ reflect: true }) size: ChipSize = CHIP_SIZE.medium;

  /** Visual treatment. Unsupported values render `soft` and warn once. */
  @Prop({ reflect: true }) variant: ChipVariant = CHIP_VARIANT.soft;

  /**
   * Fires after a user activation of the toggle button flipped `selected` (already updated when
   * listeners run). Programmatic writes dispatch nothing. Not cancelable.
   */
  @Event({ eventName: 'au-chip-change', bubbles: true, composed: true, cancelable: false })
  chipChange!: EventEmitter<AuChipChangeDetail>;

  componentWillRender(): void {
    this.warnAboutProperties();
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-chip:${key}`, `[au-chip] ${message}`);
  }

  private warnAboutProperties(): void {
    if (!this.hasLabel()) {
      if (this.selectable) {
        this.warn(
          'missing-label',
          'This selectable chip has no label, so its toggle button has no accessible name. Put the label text inside the chip.',
        );
      } else if (this.removable) {
        this.warn(
          'missing-label',
          'This removable chip has no label, so its remove button is named only "Remove". Put the label text inside the chip.',
        );
      }
    }
    if (!isChipSize(this.size)) {
      this.warn(
        'size',
        `Unsupported size ${JSON.stringify(this.size)}; it renders "medium". Use "small" or "medium".`,
      );
    }
    if (!isChipVariant(this.variant)) {
      this.warn(
        'variant',
        `Unsupported variant ${JSON.stringify(this.variant)}; it renders "soft". Use "soft" or "outline".`,
      );
    }
  }

  /** Whether the default slot has content. Whitespace-only text and `slot="start"` children are not a label. */
  private hasLabel(): boolean {
    for (const node of Array.from(this.host.childNodes)) {
      if (node.nodeType === 3 && (node.textContent ?? '').trim() !== '') return true;
      if (node.nodeType === 1) {
        const slot = (node as Element).getAttribute('slot');
        if (slot === null || slot === '') return true;
      }
    }
    return false;
  }

  private get safeRemoveLabel(): string {
    const label = typeof this.removeLabel === 'string' ? this.removeLabel.trim() : '';
    return label || CHIP_DEFAULT_REMOVE_LABEL;
  }

  private handleToggle = (): void => {
    if (this.disabled || this.removed || !this.selectable) return;
    this.selected = !this.selected;
    this.chipChange.emit({ selected: this.selected });
  };

  private handleRemoveClick = (): void => {
    this.startRemoval(CHIP_REMOVE_REASON.removeButton);
  };

  /** Delete or Backspace on either button (CH-D7). */
  private handleKeydown = (event: KeyboardEvent): void => {
    if (!this.removable || this.disabled || this.removed || !isRemoveKey(event)) return;
    event.preventDefault();
    this.startRemoval(CHIP_REMOVE_REASON.keyboard);
  };

  /** The deepest active element of the document, through open shadow roots. */
  private deepActiveElement(): Element | null {
    let element: Element | null = this.host.ownerDocument.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    return element;
  }

  private button(name: 'button' | 'remove-button'): HTMLElement | null {
    return this.host.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`) ?? null;
  }

  /**
   * A user removal (CH-D6, CH-D8). Records where focus is and who the neighbor is **before** the
   * before-event, so a handler that deletes the element at once still gets the focus move; then
   * hides the chip unless the event is canceled.
   */
  private startRemoval(reason: ChipRemoveReason): void {
    if (!this.removable || this.disabled || this.removed) return;

    const active = this.deepActiveElement();
    const triggerRemove = active !== null && active === this.button('remove-button');
    const focusWasInside = triggerRemove || (active !== null && active === this.button('button'));
    const neighbor = focusWasInside ? findNeighborChip(this.host) : null;

    const event = this.dispatchBeforeRemove(reason);
    if (event.defaultPrevented) return;
    this.removed = true;

    if (!neighbor) return;
    const now = this.deepActiveElement();
    const doc = this.host.ownerDocument;
    const stillInside =
      now !== null && (now === this.button('button') || now === this.button('remove-button'));
    const onBody = now === null || now === doc.body || now === doc.documentElement;
    if (!stillInside && !onBody) return;

    const root = neighbor.shadowRoot;
    const preferred = root?.querySelector<HTMLElement>(
      triggerRemove ? '[part="remove-button"]' : '[part="button"]',
    );
    const target =
      preferred && !preferred.hasAttribute('disabled')
        ? preferred
        : root?.querySelector<HTMLElement>('button:not([disabled])');
    target?.focus();
  }

  /** Dispatched by hand: the document-derived `CustomEvent` constructor, like `au-before-close`. */
  private dispatchBeforeRemove(reason: ChipRemoveReason): Event {
    const EventConstructor = this.host.ownerDocument.createEvent('CustomEvent').constructor as {
      new (type: string, init?: CustomEventInit<AuChipBeforeRemoveDetail>): CustomEvent;
    };
    const event = new EventConstructor('au-before-remove', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { reason },
    });
    this.host.dispatchEvent(event);
    return event;
  }

  render() {
    const size = isChipSize(this.size) ? this.size : CHIP_SIZE.medium;
    const variant = isChipVariant(this.variant) ? this.variant : CHIP_VARIANT.soft;
    const selectable = this.selectable;
    const selected = selectable && this.selected;

    const body = [
      selected && (
        <au-icon part="check" class="chip__check" icon={ICONS.outline.check} decorative />
      ),
      <span part="start" class="chip__start">
        <slot name="start" />
      </span>,
      <span part="label" class="chip__label" id="label">
        <slot />
      </span>,
    ];

    const classes = [
      'chip',
      `chip--size-${size}`,
      `chip--variant-${variant}`,
      selected && 'chip--selected',
      this.removable && 'chip--removable',
      this.disabled && 'chip--disabled',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <Host>
        <span part="base" class={classes}>
          {selectable ? (
            <button
              part="button"
              class="chip__button"
              type="button"
              aria-pressed={selected ? 'true' : 'false'}
              disabled={this.disabled}
              onClick={this.handleToggle}
              onKeyDown={this.handleKeydown}
            >
              {body}
            </button>
          ) : (
            <span part="content" class="chip__content">
              {body}
            </span>
          )}
          {this.removable && (
            <button
              part="remove-button"
              class="chip__remove"
              type="button"
              aria-labelledby="remove-text label"
              disabled={this.disabled}
              onClick={this.handleRemoveClick}
              onKeyDown={this.handleKeydown}
            >
              <au-icon icon={ICONS.outline.x} decorative />
            </button>
          )}
          {this.removable && (
            <span id="remove-text" hidden>
              {this.safeRemoveLabel}
            </span>
          )}
        </span>
      </Host>
    );
  }
}
