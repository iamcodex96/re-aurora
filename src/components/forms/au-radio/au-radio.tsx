import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import { RADIO_DEFAULT_VALUE } from './au-radio.constants';
import { dispatchItemUpdate } from '../../../shared/roving-focus';

@Component({
  tag: 'au-radio',
  styleUrl: 'au-radio.scss',
  shadow: true,
})
export class AuRadio {
  @Element() host!: HTMLElement;

  /** Value the group takes when this radio is selected. */
  @Prop({ reflect: true }) value: string = RADIO_DEFAULT_VALUE;

  /** Label text, used when the default slot has no content. */
  @Prop() label?: string;

  /** Excludes the radio from selection and navigation. Owned by the consumer; the group never writes it. */
  @Prop({ reflect: true }) disabled = false;

  /** Whether the radio is selected. Written by the group; a consumer write selects or clears through the group. */
  @Prop({ mutable: true, reflect: true }) checked = false;

  // The group re-syncs on this internal event; the radio never writes tabindex or aria-disabled itself.
  @Watch('value')
  @Watch('disabled')
  @Watch('checked')
  protected notifyGroup(): void {
    dispatchItemUpdate(this.host);
  }

  render() {
    return (
      <Host role="radio" aria-checked={this.checked ? 'true' : 'false'}>
        <span class="radio__indicator" part="indicator" aria-hidden="true"></span>
        <span class="radio__text" part="text">
          <slot>{this.label?.trim()}</slot>
        </span>
      </Host>
    );
  }
}
