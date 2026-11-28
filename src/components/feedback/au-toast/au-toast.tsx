import { Component, Element, Prop, State, h } from '@stencil/core';
import type { BuiltInIconName } from '../../../foundations/icons/icon.constants';
import {
  TOAST_DEFAULT_DISMISS_LABEL,
  TOAST_VARIANT,
  isToastVariant,
} from '../internal/toast-constants';
import type { ToastVariant } from '../internal/toast-constants';
import { TOAST_REQUEST_EVENT } from '../internal/toast-request';
import type { ToastRequestReason } from '../internal/toast-request';

const CLOSE_ICON = 'x' satisfies BuiltInIconName;

const DEFAULT_ICONS = {
  [TOAST_VARIANT.info]: 'info' satisfies BuiltInIconName,
  [TOAST_VARIANT.success]: 'circle-check' satisfies BuiltInIconName,
  [TOAST_VARIANT.warning]: 'triangle-alert' satisfies BuiltInIconName,
  [TOAST_VARIANT.danger]: 'octagon-alert' satisfies BuiltInIconName,
} as const;

/**
 * One rendered notification. It is rendered only by `au-toast-region`, which announces it and
 * owns its timer. It has no live role and no public event: its buttons dispatch the internal
 * `au-toast-request`, which the region turns into the public `au-before-dismiss`.
 */
@Component({
  tag: 'au-toast',
  styleUrl: 'au-toast.scss',
  shadow: true,
})
export class AuToast {
  @Element() host!: HTMLElement;

  /** Colors and the default icon. Unsupported values render as `info`. */
  @Prop({ reflect: true }) variant: ToastVariant = TOAST_VARIANT.info;

  /** Accessible name of the dismiss button. Trimmed; empty or whitespace falls back to `Dismiss`. */
  @Prop({ attribute: 'dismiss-label' }) dismissLabel: string = TOAST_DEFAULT_DISMISS_LABEL;

  /** Text of the action button. Trimmed. No action button when it is empty or unset. */
  @Prop({ attribute: 'action-label' }) actionLabel?: string;

  /** True while the title slot has an assigned element. */
  @State() private hasTitle = false;

  componentWillLoad(): void {
    this.syncContent();
  }

  private get safeVariant(): ToastVariant {
    return isToastVariant(this.variant) ? this.variant : TOAST_VARIANT.info;
  }

  private get safeDismissLabel(): string {
    const label = typeof this.dismissLabel === 'string' ? this.dismissLabel.trim() : '';
    return label || TOAST_DEFAULT_DISMISS_LABEL;
  }

  private get safeActionLabel(): string {
    return typeof this.actionLabel === 'string' ? this.actionLabel.trim() : '';
  }

  private syncContent = (): void => {
    this.hasTitle = Array.from(this.host.children).some(
      (child) => child.getAttribute('slot') === 'title',
    );
  };

  /** The internal request event. Document-derived constructor, as `docs/TESTING.md` requires. */
  private request(reason: ToastRequestReason): void {
    const EventConstructor = this.host.ownerDocument.createEvent('CustomEvent').constructor as {
      new (type: string, init?: CustomEventInit): CustomEvent;
    };
    this.host.dispatchEvent(
      new EventConstructor(TOAST_REQUEST_EVENT, {
        bubbles: true,
        composed: false,
        cancelable: false,
        detail: { reason },
      }),
    );
  }

  render() {
    const variant = this.safeVariant;
    const actionLabel = this.safeActionLabel;

    return (
      <div class={`toast toast--${variant}${this.hasTitle ? '' : ' toast--no-title'}`} part="toast">
        <span class="toast__icon" part="icon">
          <au-icon icon={DEFAULT_ICONS[variant]} decorative />
        </span>
        <div class="toast__content" part="content">
          <div class="toast__title" part="title">
            <slot name="title" onSlotchange={this.syncContent} />
          </div>
          <div class="toast__message" part="message">
            <slot />
          </div>
        </div>
        {actionLabel && (
          <button
            class="toast__action"
            part="action"
            type="button"
            onClick={() => this.request('action')}
          >
            {actionLabel}
          </button>
        )}
        <button
          class="toast__dismiss"
          part="dismiss"
          type="button"
          aria-label={this.safeDismissLabel}
          onClick={() => this.request('dismiss-button')}
        >
          <au-icon icon={CLOSE_ICON} decorative />
        </button>
      </div>
    );
  }
}
