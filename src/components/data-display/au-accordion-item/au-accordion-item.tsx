import { Component, Element, Event, EventEmitter, Host, Prop, Watch, h } from '@stencil/core';
import { dispatchItemUpdate } from '../../../shared/roving-focus';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  normalizeHeadingLevel,
  type AccordionHeadingLevel,
  type AuToggleDetail,
} from '../internal/accordion';

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

@Component({
  tag: 'au-accordion-item',
  styleUrl: 'au-accordion-item.scss',
  shadow: true,
})
export class AuAccordionItem {
  @Element() host!: HTMLElement;

  /**
   * Whether the panel is open. Synced from the native `toggle` of the inner `<details>` and rendered
   * to it. A parent `au-accordion` in `single` mode writes `false` here to close the others.
   */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** The header cannot be toggled by the user. The panel can still open from code or a link. */
  @Prop({ reflect: true }) disabled = false;

  /** The level of the heading inside the summary, 1 to 6. */
  @Prop({ attribute: 'heading-level' }) headingLevel: AccordionHeadingLevel = 3;

  /**
   * After-event: every real transition of `open`, whatever caused it (the user, code, a parent
   * closing its siblings, a link to content inside the panel). The state the markup arrived with is
   * not a transition.
   */
  @Event({ eventName: 'au-toggle', bubbles: true, composed: true, cancelable: false })
  toggled!: EventEmitter<AuToggleDetail>;

  private detailsElement: HTMLElement | undefined;

  componentWillLoad(): void {
    this.checkHeadingLevel();
  }

  @Watch('headingLevel')
  handleHeadingLevelChange(): void {
    this.checkHeadingLevel();
  }

  private checkHeadingLevel(): void {
    if (normalizeHeadingLevel(this.headingLevel).valid) return;
    warnOncePerDocument(
      this.host.ownerDocument,
      'au-accordion-item:heading-level',
      'au-accordion-item: heading-level must be an integer from 1 to 6; rendering a level 3 heading.',
    );
  }

  @Watch('open')
  handleOpenChange(open: boolean): void {
    // A watcher runs only for a real change of the prop, never for the state the markup arrived
    // with, so every run is a transition. It can run before the first render: in the custom
    // elements build the items upgrade after their accordion, which already closed the extra ones.
    this.toggled.emit({ open });
    dispatchItemUpdate(this.host);
  }

  @Watch('disabled')
  handleDisabledChange(): void {
    dispatchItemUpdate(this.host);
  }

  /** The native toggle is the source of truth for user and platform openings: read it at event time. */
  private readonly handleToggle = (): void => {
    const details = this.detailsElement;
    if (!details) return;
    const isOpen = details.hasAttribute('open');
    if (isOpen !== this.open) this.open = isOpen;
  };

  /** Canceling the click blocks the pointer, Enter and Space; the summary stays focusable. */
  private readonly handleSummaryClick = (event: Event): void => {
    if (this.disabled) event.preventDefault();
  };

  render() {
    const { level } = normalizeHeadingLevel(this.headingLevel);
    const Heading = `h${level}` as HeadingTag;

    return (
      <Host>
        <details
          part="details"
          class="item"
          open={this.open}
          onToggle={this.handleToggle}
          ref={(element) => {
            this.detailsElement = element;
          }}
        >
          <summary
            part="summary"
            class="item__summary"
            {...(this.disabled ? { 'aria-disabled': 'true' } : {})}
            onClick={this.handleSummaryClick}
          >
            <Heading part="heading" class="item__heading">
              <slot name="heading" />
            </Heading>
            <svg
              part="chevron"
              class="item__chevron"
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
          <div part="content" class="item__content">
            <slot />
          </div>
        </details>
      </Host>
    );
  }
}
