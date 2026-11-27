import {
  Component,
  Element,
  Event as StencilEvent,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import { ITEM_UPDATE_EVENT, rovingTargetIndex } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  MENU_CLOSE_REASON,
  MENU_ITEM_TYPE,
  MENU_PLACEMENT,
  isMenuPlacement,
  type MenuCloseReason,
  type MenuPlacement,
} from '../internal/menu';
import { PopoverController } from '../internal/popover-controller';
import { typeaheadIndex } from '../internal/typeahead';
import type { AuMenuCloseDetail, AuMenuSelectDetail } from './au-menu.types';

const ITEM_TAG = 'au-menu-item';
/** The typed characters are forgotten this long after the last key (MN-D6). */
const TYPEAHEAD_RESET_MS = 500;

/** The parts of `au-menu-item` the menu reads and writes. */
type MenuItem = HTMLElement & {
  type: string;
  value?: string;
  checked: boolean;
  group: string;
  disabled: boolean;
};

type WarningKind = 'missing-label' | 'haspopup' | 'trigger';

@Component({
  tag: 'au-menu',
  styleUrl: 'au-menu.scss',
  shadow: true,
})
export class AuMenu {
  @Element() host!: HTMLElement;

  /** Open state. Mutable: the component syncs it from native toggles. */
  @Prop({ reflect: true, mutable: true }) open = false;

  /** Side and alignment relative to the trigger. An unsupported value renders as `bottom-start`. */
  @Prop({ reflect: true }) placement: MenuPlacement = MENU_PLACEMENT.bottomStart;

  /** Whether the menu has items; with none, the host itself is the focus target (MN-D5). */
  @State() itemCount = 0;

  /** Fires at the native `toggle` to open, for every real open (invoker, trigger key or API). */
  @StencilEvent({ eventName: 'au-open', bubbles: true, composed: true, cancelable: false })
  auOpen!: EventEmitter<void>;

  /** Fires at the native `toggle` to closed, with the reason fixed at the closing `beforetoggle`. */
  @StencilEvent({ eventName: 'au-close', bubbles: true, composed: true, cancelable: false })
  auClose!: EventEmitter<AuMenuCloseDetail>;

  /** Fires once per user activation of an enabled item, before the menu closes. */
  @StencilEvent({ eventName: 'au-menu-select', bubbles: true, composed: true, cancelable: false })
  auMenuSelect!: EventEmitter<AuMenuSelectDetail>;

  private readonly controller = new PopoverController({
    getHost: () => this.host,
    getOpen: () => this.open,
    setOpen: (open) => {
      this.open = open;
    },
    getPlacement: () => this.safePlacement,
    offsetProperty: '--aurora-menu-offset',
    defaultOffset: '0.25rem',
    onOpened: () => {
      this.focusOnOpen();
      this.auOpen.emit();
    },
    onClosed: (reason) => {
      this.pendingFocus = 'first';
      this.auClose.emit({ reason: reason as MenuCloseReason });
    },
    onMissingSource: () => {
      this.warn(
        'trigger',
        `[au-menu:trigger] No trigger was found for the menu${this.host.id ? ` "${this.host.id}"` : ''}, so it has no anchor and is centered in the viewport. Point a button at it with the "popovertarget" attribute.`,
      );
    },
  });

  private slotElement: HTMLSlotElement | undefined;
  private items: MenuItem[] = [];
  private loaded = false;
  private trigger: Element | undefined;
  private observer: MutationObserver | undefined;
  private warned = new Set<WarningKind>();
  /** Which item the next open focuses: the last one after ArrowUp on the trigger (MN-D4). */
  private pendingFocus: 'first' | 'last' = 'first';
  /** Space on a checkable item toggles it and keeps the menu open (MN-D8). */
  private keepOpen = false;
  private typeBuffer = '';
  private lastTypeAt = 0;

  /** Sets `open = true`. Does nothing when the menu is already open. */
  @Method()
  async show(): Promise<void> {
    if (this.open) return;
    this.open = true;
  }

  /** Sets `open = false`. Does nothing when the menu is already closed. */
  @Method()
  async hide(): Promise<void> {
    if (!this.open) return;
    this.open = false;
  }

  @Watch('open')
  openChanged(): void {
    if (this.open && this.loaded) this.bindTrigger();
    this.controller.openChanged();
  }

  connectedCallback(): void {
    if (this.loaded) {
      this.bindTrigger();
      this.observe();
    }
    this.controller.connected();
  }

  disconnectedCallback(): void {
    this.controller.disconnected();
    this.observer?.disconnect();
    this.unbindTrigger();
  }

  componentWillLoad(): void {
    this.controller.init();
    if (!this.controller.popoverSupported) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-menu:popover-api',
        '[au-menu] The Popover API is not available in this browser. The menu content stays visible in normal flow and cannot open, close or be dismissed.',
      );
    }
  }

  componentDidLoad(): void {
    this.loaded = true;
    this.discoverItems();
    this.bindTrigger();
    this.observe();
    this.controller.didLoad();
  }

  @Listen('beforetoggle')
  handleBeforeToggle(event: Event): void {
    this.controller.handleBeforeToggle(event);
  }

  @Listen('toggle')
  handleToggle(event: Event): void {
    this.controller.handleToggle(event);
  }

  @Listen(ITEM_UPDATE_EVENT)
  protected handleItemUpdate(): void {
    this.syncItems();
  }

  @Listen('keydown')
  protected handleKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    // MN-D7: Tab closes the menu in this handler and is not prevented, so the default action moves
    // on from the trigger that `hidePopover()` returns focus to.
    if (event.key === 'Tab') {
      if (this.open) this.closeWith(MENU_CLOSE_REASON.tab);
      return;
    }

    const item = this.itemOf(event.target);
    if (!item) return;
    const index = this.items.indexOf(item);

    if (event.key === 'Enter' || event.key === ' ') {
      // Both always stop the page from scrolling or the focused trigger from re-activating.
      event.preventDefault();
      if (item.disabled) return;
      this.keepOpen =
        event.key === ' ' &&
        (item.type === MENU_ITEM_TYPE.checkbox || item.type === MENU_ITEM_TYPE.radio);
      try {
        item.click();
      } finally {
        this.keepOpen = false;
      }
      return;
    }

    const target = rovingTargetIndex({
      key: event.key,
      current: index,
      count: this.items.length,
      orientation: 'vertical',
      rtl: false,
      loop: true,
      homeEnd: true,
      // MN-D9: a disabled item stays focusable.
      isSkipped: () => false,
    });
    if (target !== null) {
      event.preventDefault();
      this.items[target]?.focus();
      return;
    }

    if (event.key.length === 1) this.typeahead(event, index);
  }

  @Listen('click')
  protected handleClick(event: MouseEvent): void {
    if (!this.open) return;
    const item = this.itemOf(event.target);
    if (!item || item.disabled) return;

    // MN-D8: the state change comes first, so the event reports the state after the activation.
    let checked: boolean | null = null;
    if (item.type === MENU_ITEM_TYPE.checkbox) {
      item.checked = !item.checked;
      checked = item.checked;
    } else if (item.type === MENU_ITEM_TYPE.radio) {
      item.checked = true;
      for (const other of this.items) {
        if (other !== item && other.type === MENU_ITEM_TYPE.radio && other.group === item.group) {
          other.checked = false;
        }
      }
      checked = true;
    }

    this.auMenuSelect.emit({ value: this.itemValue(item), item, checked });
    if (!this.keepOpen) this.closeWith(MENU_CLOSE_REASON.select);
  }

  private handleSlotChange = (): void => {
    this.discoverItems();
  };

  private handleTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey || this.open) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.pendingFocus = event.key === 'ArrowUp' ? 'last' : 'first';
    this.open = true;
  };

  private get safePlacement(): MenuPlacement {
    return isMenuPlacement(this.placement) ? this.placement : MENU_PLACEMENT.bottomStart;
  }

  private closeWith(reason: MenuCloseReason): void {
    this.controller.closeAs(reason);
    this.open = false;
  }

  /** The `au-menu-item` that holds `target` and belongs to this menu, so a nested menu stays independent. */
  private itemOf(target: EventTarget | null): MenuItem | undefined {
    const item = (target as Element | null)?.closest?.(ITEM_TAG) as MenuItem | null | undefined;
    return item && this.items.includes(item) ? item : undefined;
  }

  /** The text of the item's default slot, without a decorative `start` or `end` slot. */
  private textOf(item: HTMLElement): string {
    return Array.from(item.childNodes)
      .filter(
        (node) => node.nodeType === Node.TEXT_NODE || !(node as Element).hasAttribute?.('slot'),
      )
      .map((node) => node.textContent ?? '')
      .join('')
      .trim();
  }

  private itemValue(item: MenuItem): string {
    return item.value ?? this.textOf(item);
  }

  private typeahead(event: KeyboardEvent, current: number): void {
    const now = Date.now();
    this.typeBuffer =
      now - this.lastTypeAt > TYPEAHEAD_RESET_MS ? event.key : this.typeBuffer + event.key;
    this.lastTypeAt = now;
    const index = typeaheadIndex({
      labels: this.items.map((item) => this.textOf(item)),
      current,
      buffer: this.typeBuffer,
    });
    if (index === null) return;
    event.preventDefault();
    this.items[index]?.focus();
  }

  private discoverItems(): void {
    const assigned = this.slotElement?.assignedElements({ flatten: true }) ?? [];
    this.items = assigned.filter((element) => element.localName === ITEM_TAG) as MenuItem[];
    this.itemCount = this.items.length;
    this.syncItems();
  }

  /** Writes the parent-owned attributes: `tabindex` and `aria-disabled` (MN-D5, MN-D9). */
  private syncItems(): void {
    for (const item of this.items) {
      item.setAttribute('tabindex', '-1');
      if (item.disabled) item.setAttribute('aria-disabled', 'true');
      else item.removeAttribute('aria-disabled');
    }
  }

  /** MN-D5: focus the first (or last) item, or the host when the menu has none. */
  private focusOnOpen(): void {
    const target = this.pendingFocus === 'last' ? this.items.at(-1) : this.items[0];
    this.pendingFocus = 'first';
    (target ?? this.host).focus();
  }

  private observe(): void {
    this.observer ??= new MutationObserver(() => this.bindTrigger());
    this.observer.observe(this.host, {
      attributes: true,
      attributeFilter: ['id', 'aria-label', 'aria-labelledby'],
    });
  }

  /** MN-D3, MN-D4 and MN-D11: resolve the trigger, listen for its arrow keys and check the wiring. */
  private bindTrigger(): void {
    const next = this.controller.resolveTrigger();
    if (next !== this.trigger) {
      this.unbindTrigger();
      this.trigger = next;
      next?.addEventListener('keydown', this.handleTriggerKeydown as EventListener);
    }

    if (!this.hasName()) {
      this.warn(
        'missing-label',
        '[au-menu:missing-label] The menu has no accessible name. Set aria-labelledby to the id of its trigger, or an aria-label.',
      );
    }
    if (!next) {
      // Reported when the open finds no anchor (`onMissingSource`) and here at connect time.
      this.warn(
        'trigger',
        `[au-menu:trigger] No trigger was found for the menu${this.host.id ? ` "${this.host.id}"` : ''}. Point a button at it with the "popovertarget" attribute.`,
      );
    } else if (next.getAttribute('aria-haspopup')?.trim().toLowerCase() !== 'menu') {
      this.warn(
        'haspopup',
        '[au-menu:haspopup] The trigger of the menu lacks aria-haspopup="menu". Add it to the trigger so assistive technology announces a menu button.',
      );
    }
  }

  private unbindTrigger(): void {
    this.trigger?.removeEventListener('keydown', this.handleTriggerKeydown as EventListener);
    this.trigger = undefined;
  }

  private hasName(): boolean {
    return Boolean(
      this.host.getAttribute('aria-labelledby')?.trim() ||
      this.host.getAttribute('aria-label')?.trim(),
    );
  }

  private warn(kind: WarningKind, message: string): void {
    if (this.warned.has(kind)) return;
    this.warned.add(kind);
    console.warn(message);
  }

  render() {
    return (
      <Host role="menu" tabindex={this.itemCount === 0 ? '-1' : undefined}>
        <slot
          ref={(element) => {
            this.slotElement = element;
          }}
          onSlotchange={this.handleSlotChange}
        />
      </Host>
    );
  }
}
