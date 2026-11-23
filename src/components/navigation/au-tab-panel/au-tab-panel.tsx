import { Component, Element, Host, Prop, State, Watch, h } from '@stencil/core';
import { dispatchItemUpdate } from '../../../shared/roving-focus';

@Component({
  tag: 'au-tab-panel',
  styleUrl: 'au-tab-panel.scss',
  shadow: true,
})
export class AuTabPanel {
  @Element() host!: HTMLElement;

  /** Pairs the panel with the `au-tab` of the same value. A panel without a tab is always hidden. */
  @Prop({ reflect: true }) value?: string;

  /** Whether the panel is shown. Owned by `au-tabs`: do not write it, a consumer write is reverted. */
  @Prop({ mutable: true, reflect: true }) active = false;

  /** The active panel gets no `tabindex`. Use it when the panel starts with a focusable control. */
  @Prop({ reflect: true, attribute: 'no-tab-stop' }) noTabStop = false;

  /**
   * Lazy panels (always on): set the first time `active` becomes true and never reset. Until then
   * the shadow root renders no `<slot>`, so the light-DOM children are not rendered.
   */
  @State() private activated = false;

  componentWillLoad(): void {
    if (this.active) this.activate();
  }

  // The parent re-syncs on this internal event; the panel never writes tabindex, aria-labelledby
  // or id itself.
  @Watch('value')
  @Watch('active')
  protected notifyParent(): void {
    if (this.active) this.activate();
    dispatchItemUpdate(this.host);
  }

  private activate(): void {
    if (this.activated) return;
    this.activated = true;
    this.stampTemplate();
  }

  /** Clones the content of a `<template>` that is the first element child into the light DOM, once. */
  private stampTemplate(): void {
    const first = this.host.firstElementChild;
    if (first?.localName !== 'template') return;
    const { content } = first as HTMLTemplateElement;
    first.after(this.host.ownerDocument.importNode(content, true));
  }

  render() {
    return (
      <Host role="tabpanel" hidden={!this.active}>
        {this.activated ? <slot></slot> : null}
      </Host>
    );
  }
}
