import { Component, Element, Event, Prop, State, h } from '@stencil/core';
import type { EventEmitter } from '@stencil/core';
import type { BuiltInIconName } from '../../../foundations/icons/icon.constants';
import {
  ALERT_DEFAULT_DISMISS_LABEL,
  ALERT_LIVE,
  ALERT_VARIANT,
  isAlertLive,
  isAlertVariant,
} from './au-alert.constants';
import type { AlertLive, AlertVariant } from './au-alert.types';

const CLOSE_ICON = 'x' satisfies BuiltInIconName;

type AlertRole = 'status' | 'alert';

const DEFAULT_ICONS = {
  [ALERT_VARIANT.info]: 'info' satisfies BuiltInIconName,
  [ALERT_VARIANT.success]: 'circle-check' satisfies BuiltInIconName,
  [ALERT_VARIANT.warning]: 'triangle-alert' satisfies BuiltInIconName,
  [ALERT_VARIANT.danger]: 'octagon-alert' satisfies BuiltInIconName,
} as const;

@Component({
  tag: 'au-alert',
  styleUrl: 'au-alert.scss',
  shadow: true,
})
export class AuAlert {
  @Element() host!: HTMLElement;

  /** Intent: colors, default icon and default live-region role. Unsupported values render as `info`. */
  @Prop({ reflect: true }) variant: AlertVariant = ALERT_VARIANT.info;

  /** Overrides the live-region role. When unset or unsupported, the variant decides. */
  @Prop({ reflect: true }) live?: AlertLive;

  /** Renders a dismiss button. */
  @Prop({ reflect: true }) dismissible = false;

  /** Accessible name of the dismiss button. Trimmed; empty or whitespace falls back to `Dismiss`. */
  @Prop({ attribute: 'dismiss-label' }) dismissLabel: string = ALERT_DEFAULT_DISMISS_LABEL;

  /** Hides the alert. Set by the dismiss button (unless canceled) or by the consumer. */
  @Prop({ reflect: true, mutable: true }) dismissed = false;

  /**
   * Fires, before the alert hides, when the user activates the dismiss button. Cancel it to keep
   * the alert visible. Setting `dismissed` from code does not fire it.
   */
  @Event({ eventName: 'au-before-dismiss', bubbles: true, composed: true, cancelable: true })
  beforeDismiss!: EventEmitter<void>;

  /** True while neither the title slot nor the default slot has content. */
  @State() private empty = false;

  /** True while the title slot has an assigned element. */
  @State() private hasTitle = false;

  componentWillLoad(): void {
    this.syncContent();
  }

  private get safeVariant(): AlertVariant {
    return isAlertVariant(this.variant) ? this.variant : ALERT_VARIANT.info;
  }

  /** `undefined` means the body is not a live region (`live="off"`). */
  private get safeRole(): AlertRole | undefined {
    if (isAlertLive(this.live)) {
      if (this.live === ALERT_LIVE.off) return undefined;
      return this.live === ALERT_LIVE.assertive ? 'alert' : 'status';
    }
    return this.safeVariant === ALERT_VARIANT.danger ? 'alert' : 'status';
  }

  /**
   * What is assigned to the title and default slots. Whitespace-only text is not content, and
   * children for other slots (such as `icon`) are not content either.
   */
  private measureContent(): { title: boolean; message: boolean } {
    let title = false;
    let message = false;
    for (const node of Array.from(this.host.childNodes)) {
      if (node.nodeType === 3) {
        message ||= (node.textContent ?? '').trim() !== '';
      } else if (node.nodeType === 1) {
        const slot = (node as Element).getAttribute('slot');
        if (slot === 'title') title = true;
        else if (slot === null || slot === '') message = true;
      }
    }
    return { title, message };
  }

  private get safeDismissLabel(): string {
    const label = typeof this.dismissLabel === 'string' ? this.dismissLabel.trim() : '';
    return label || ALERT_DEFAULT_DISMISS_LABEL;
  }

  private handleDismiss = (): void => {
    const event = this.beforeDismiss.emit();
    if (!event.defaultPrevented) this.dismissed = true;
  };

  private syncContent = (): void => {
    const { title, message } = this.measureContent();
    this.hasTitle = title;
    this.empty = !title && !message;
  };

  render() {
    const variant = this.safeVariant;
    const role = this.safeRole;
    const liveAttributes = role ? { role, 'aria-atomic': 'true' } : {};

    return (
      <div
        class={`alert alert--${variant}${this.empty ? ' alert--empty' : ''}${this.hasTitle ? '' : ' alert--no-title'}`}
        part="alert"
      >
        <div class="alert__body" part="body" {...liveAttributes}>
          <span class="alert__icon" part="icon">
            <slot name="icon">
              <au-icon icon={DEFAULT_ICONS[variant]} decorative />
            </slot>
          </span>
          <div class="alert__content" part="content">
            <div class="alert__title" part="title">
              <slot name="title" onSlotchange={this.syncContent} />
            </div>
            <div class="alert__message" part="message">
              <slot onSlotchange={this.syncContent} />
            </div>
          </div>
        </div>
        {this.dismissible && (
          <button
            class="alert__dismiss"
            part="dismiss"
            type="button"
            aria-label={this.safeDismissLabel}
            onClick={this.handleDismiss}
          >
            <au-icon icon={CLOSE_ICON} decorative />
          </button>
        )}
      </div>
    );
  }
}
