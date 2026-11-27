import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import { dispatchItemUpdate } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  SEGMENTED_OPTION_MODE,
  isSegmentedOptionMode,
  type SegmentedOptionMode,
} from '../internal/segmented';

@Component({
  tag: 'au-segmented-option',
  styleUrl: 'au-segmented-option.scss',
  shadow: true,
})
export class AuSegmentedOption {
  @Element() host!: HTMLElement;

  /** Value the group takes when this option is selected. */
  @Prop({ reflect: true }) value: string = 'on';

  /** Label text, used when the default slot has no content. */
  @Prop() label?: string;

  /** Excludes the option from selection and navigation. Owned by the consumer; the group never writes it. */
  @Prop({ reflect: true }) disabled = false;

  /** Whether the option is selected. Written by the group; a consumer write selects or clears through the group. */
  @Prop({ mutable: true, reflect: true }) selected = false;

  /** `radio` (single mode) or `toggle` (multiple mode). Parent-owned: the group writes it, consumers do not set it. */
  @Prop() mode: SegmentedOptionMode = SEGMENTED_OPTION_MODE.radio;

  componentDidLoad(): void {
    this.checkName();
  }

  // The group re-syncs on this internal event; the option never writes tabindex or aria-disabled itself.
  @Watch('value')
  @Watch('disabled')
  @Watch('selected')
  @Watch('mode')
  protected notifyGroup(): void {
    dispatchItemUpdate(this.host);
  }

  @Watch('label')
  protected handleLabelChange(): void {
    this.checkName();
  }

  private handleSlotChange = (): void => {
    this.checkName();
  };

  /** True when the default slot holds text or an element that is not assigned to another slot. */
  private hasDefaultContent(): boolean {
    return Array.from(this.host.childNodes).some((node) =>
      node.nodeType === Node.TEXT_NODE
        ? Boolean(node.textContent?.trim())
        : node.nodeType === Node.ELEMENT_NODE && !(node as Element).hasAttribute('slot'),
    );
  }

  /** An option with no content, no label and no aria-label has no accessible name (SG-D11). */
  private checkName(): void {
    if (
      this.hasDefaultContent() ||
      this.label?.trim() ||
      this.host.getAttribute('aria-label')?.trim()
    ) {
      return;
    }
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-segmented-option:missing-label',
      '[au-segmented-option] The option has no accessible name. Give it content, a `label`, or an `aria-label` on the host (an icon-only option needs the `aria-label`).',
    );
  }

  render() {
    const toggle = this.mode === SEGMENTED_OPTION_MODE.toggle && isSegmentedOptionMode(this.mode);
    const state = this.selected ? 'true' : 'false';

    return (
      <Host
        role={toggle ? 'button' : 'radio'}
        aria-checked={toggle ? undefined : state}
        aria-pressed={toggle ? state : undefined}
      >
        <span class="segmented-option__content" part="content">
          <span class="segmented-option__start" part="start">
            <slot name="start"></slot>
          </span>
          <span class="segmented-option__label" part="label">
            <slot onSlotchange={this.handleSlotChange}>{this.label?.trim()}</slot>
          </span>
        </span>
      </Host>
    );
  }
}
