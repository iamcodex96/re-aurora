import {
  Component,
  Element,
  Event as StencilEvent,
  Host,
  Listen,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import { PopoverController } from '../internal/popover-controller';
import { warnOncePerDocument } from '../../../shared/warn-once';
import { POPOVER_PLACEMENT, isPopoverPlacement } from './au-popover.constants';
import type {
  AuPopoverBeforeCloseDetail,
  AuPopoverCloseDetail,
  PopoverBeforeCloseReason,
  PopoverCloseReason,
  PopoverPlacement,
} from './au-popover.types';

@Component({
  tag: 'au-popover',
  styleUrl: 'au-popover.scss',
  shadow: true,
})
export class AuPopover {
  @Element() host!: HTMLElement;

  /** Open state. Mutable: the component syncs it from native toggles. */
  @Prop({ reflect: true, mutable: true }) open = false;

  /** Side and alignment relative to the anchor. An unsupported value renders as `bottom-start`. */
  @Prop({ reflect: true }) placement: PopoverPlacement = POPOVER_PLACEMENT.bottomStart;

  // `au-before-close` is dispatched by hand in `dispatchBeforeClose`, as in `au-dialog` (O9). In v1
  // it is never cancelable: the platform does not let a popover close be vetoed.

  /** Fires at the native `toggle` to open, for every real open (invoker or API). */
  @StencilEvent({ eventName: 'au-open', bubbles: true, composed: true, cancelable: false })
  auOpen!: EventEmitter<void>;

  /** Fires at the native `toggle` to closed, with the reason fixed at the closing `beforetoggle`. */
  @StencilEvent({ eventName: 'au-close', bubbles: true, composed: true, cancelable: false })
  auClose!: EventEmitter<AuPopoverCloseDetail>;

  private readonly controller = new PopoverController({
    getHost: () => this.host,
    getOpen: () => this.open,
    setOpen: (open) => {
      this.open = open;
    },
    getPlacement: () => this.safePlacement,
    offsetProperty: '--aurora-popover-offset',
    defaultOffset: '0.5rem',
    onOpened: () => {
      this.auOpen.emit();
    },
    onClosed: (reason) => {
      this.auClose.emit({ reason: reason as PopoverCloseReason });
    },
    onBeforeClose: (reason) => {
      this.dispatchBeforeClose(reason);
    },
    onMissingSource: () => {
      console.warn(
        `[au-popover] No trigger was found for the popover${this.host.id ? ` "${this.host.id}"` : ''}, so it has no anchor and is centered in the viewport. Point a button at it with the "popovertarget" attribute.`,
      );
    },
  });

  /** Sets `open = true`. Does nothing when the popover is already open. */
  @Method()
  async show(): Promise<void> {
    if (this.open) return;
    this.open = true;
  }

  /** Sets `open = false`. Does nothing when the popover is already closed. */
  @Method()
  async hide(): Promise<void> {
    if (!this.open) return;
    this.open = false;
  }

  @Watch('open')
  openChanged(): void {
    this.controller.openChanged();
  }

  connectedCallback(): void {
    this.controller.connected();
  }

  disconnectedCallback(): void {
    this.controller.disconnected();
  }

  componentWillLoad(): void {
    this.controller.init();
    if (!this.controller.popoverSupported) {
      warnOncePerDocument(
        this.host.ownerDocument,
        'au-popover:popover-api',
        '[au-popover] The Popover API is not available in this browser. The popover content stays visible in normal flow and cannot open, close or be dismissed.',
      );
    }
  }

  componentDidLoad(): void {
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

  private get safePlacement(): PopoverPlacement {
    return isPopoverPlacement(this.placement) ? this.placement : POPOVER_PLACEMENT.bottomStart;
  }

  private dispatchBeforeClose(reason: PopoverBeforeCloseReason): void {
    const EventConstructor = this.host.ownerDocument.createEvent('CustomEvent').constructor as {
      new (type: string, init?: CustomEventInit<AuPopoverBeforeCloseDetail>): CustomEvent;
    };
    this.host.dispatchEvent(
      new EventConstructor('au-before-close', {
        bubbles: true,
        composed: true,
        cancelable: false,
        detail: { reason },
      }),
    );
  }

  render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
