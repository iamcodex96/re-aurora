import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import { dispatchItemUpdate } from '../../../shared/roving-focus';

@Component({
  tag: 'au-tab',
  styleUrl: 'au-tab.scss',
  shadow: true,
})
export class AuTab {
  @Element() host!: HTMLElement;

  /** Pairs the tab with the `au-tab-panel` of the same value. A blank or duplicate value is skipped. */
  @Prop({ reflect: true }) value?: string;

  /** Makes the tab unavailable: not focusable and not selectable. Owned by the consumer; the parent never writes it. */
  @Prop({ reflect: true }) disabled = false;

  /** Whether the tab is selected. Written by `au-tabs`; a consumer `true` on an enabled tab selects through it. */
  @Prop({ mutable: true, reflect: true }) selected = false;

  // The parent re-syncs on this internal event; the tab never writes tabindex, aria-disabled,
  // aria-controls or id itself.
  @Watch('value')
  @Watch('disabled')
  @Watch('selected')
  protected notifyParent(): void {
    dispatchItemUpdate(this.host);
  }

  render() {
    return (
      <Host role="tab" aria-selected={this.selected ? 'true' : 'false'}>
        <span part="content">
          <slot></slot>
        </span>
      </Host>
    );
  }
}
