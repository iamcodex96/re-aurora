import { Component, Element, Host, Prop, h } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';

/** The label's id inside a non-collapsible group's shadow root, referenced by `aria-labelledby`. */
const LABEL_ID = 'label';

@Component({
  tag: 'au-nav-group',
  styleUrl: 'au-nav-group.scss',
  shadow: true,
})
export class AuNavGroup {
  @Element() host!: HTMLElement;

  /**
   * Whether the group is expanded. Synced from the native `toggle` event of the `<details>` and
   * rendered to it. Ignored when `non-collapsible`. The parent `au-sidebar-nav` only ever writes
   * `true`, and only while it reveals the current link.
   */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Renders an always visible, named `role="group"` section instead of a disclosure. */
  @Prop({ attribute: 'non-collapsible', reflect: true }) nonCollapsible = false;

  componentDidLoad(): void {
    const labelled = Array.from(this.host.children).some(
      (child) => child.getAttribute('slot') === 'label',
    );
    if (labelled) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-nav-group:missing-label',
      'au-nav-group: the "label" slot is empty, so the group has no accessible name. Add an element with slot="label".',
    );
  }

  private detailsElement: HTMLElement | undefined;

  /** The native toggle is the source of truth for user interaction: read the state at event time. */
  private readonly handleToggle = (): void => {
    const details = this.detailsElement;
    if (!details) return;
    const isOpen = details.hasAttribute('open');
    if (isOpen !== this.open) this.open = isOpen;
  };

  render() {
    if (this.nonCollapsible) {
      return (
        <Host>
          <div part="group" class="group group--static" role="group" aria-labelledby={LABEL_ID}>
            <div part="label" class="group__label group__label--static" id={LABEL_ID}>
              <slot name="label" />
            </div>
            <div part="items" class="group__items">
              <slot />
            </div>
          </div>
        </Host>
      );
    }

    return (
      <Host>
        <details
          part="group"
          class="group"
          open={this.open}
          onToggle={this.handleToggle}
          ref={(element) => {
            this.detailsElement = element;
          }}
        >
          <summary part="summary" class="group__summary">
            <span part="label" class="group__label">
              <slot name="label" />
            </span>
            <svg
              part="chevron"
              class="group__chevron"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </summary>
          <div part="items" class="group__items">
            <slot />
          </div>
        </details>
      </Host>
    );
  }
}
