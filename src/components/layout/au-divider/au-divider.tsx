import { Component, Element, Host, Prop, State, h } from '@stencil/core';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  DIVIDER_ALIGN,
  DIVIDER_ORIENTATION,
  isDividerAlign,
  isDividerInset,
  isDividerOrientation,
} from './au-divider.constants';
import type { DividerAlign, DividerInset, DividerOrientation } from './au-divider.types';

const LABEL_ID = 'label';

@Component({
  tag: 'au-divider',
  styleUrl: 'au-divider.scss',
  shadow: true,
})
export class AuDivider {
  @Element() host!: HTMLElement;

  /** Direction of the rule. Unsupported values render `horizontal` and warn once. */
  @Prop({ reflect: true }) orientation: DividerOrientation = DIVIDER_ORIENTATION.horizontal;

  /** Removes the separator semantics. Visible label text stays readable. */
  @Prop({ reflect: true }) decorative = false;

  /** Shortens the line at the inline start, end or both. Unsupported values mean none and warn once. */
  @Prop({ reflect: true }) inset?: DividerInset;

  /** Where the label sits between the lines. Unsupported values render `center` and warn once. */
  @Prop({ reflect: true }) align: DividerAlign = DIVIDER_ALIGN.center;

  /** True while the default slot has an element or non-whitespace text (the host's `labelled` attribute). */
  @State() private labelled = false;

  componentWillLoad(): void {
    this.syncLabel();
  }

  componentWillRender(): void {
    this.warnAboutProperties();
  }

  private get safeOrientation(): DividerOrientation {
    return isDividerOrientation(this.orientation)
      ? this.orientation
      : DIVIDER_ORIENTATION.horizontal;
  }

  private warn(key: string, message: string): void {
    warnOncePerDocument(this.host.ownerDocument, `au-divider:${key}`, `[au-divider] ${message}`);
  }

  private warnAboutProperties(): void {
    if (!isDividerOrientation(this.orientation)) {
      this.warn(
        'orientation',
        `Unsupported orientation ${JSON.stringify(this.orientation)}; it renders "horizontal". Use "horizontal" or "vertical".`,
      );
    }
    if (this.inset !== undefined && this.inset !== null && !isDividerInset(this.inset)) {
      this.warn(
        'inset',
        `Unsupported inset ${JSON.stringify(this.inset)}; it is treated as no inset. Use "start", "end" or "both".`,
      );
    }
    if (!isDividerAlign(this.align)) {
      this.warn(
        'align',
        `Unsupported align ${JSON.stringify(this.align)}; it renders "center". Use "start", "center" or "end".`,
      );
    }
  }

  /** Content of the default slot: any element without a `slot` name, or non-whitespace text. */
  private measureLabel(): boolean {
    for (const node of Array.from(this.host.childNodes)) {
      if (node.nodeType === 3 && (node.textContent ?? '').trim() !== '') return true;
      if (node.nodeType === 1) {
        const slot = (node as Element).getAttribute('slot');
        if (slot === null || slot === '') return true;
      }
    }
    return false;
  }

  private syncLabel = (): void => {
    this.labelled = this.measureLabel();
  };

  render() {
    const labelled = this.labelled;
    const separator = !this.decorative;
    const baseAttributes: Record<string, string> = separator
      ? {
          role: 'separator',
          ...(this.safeOrientation === DIVIDER_ORIENTATION.vertical
            ? { 'aria-orientation': 'vertical' }
            : {}),
          ...(labelled ? { 'aria-labelledby': LABEL_ID } : {}),
        }
      : {};

    return (
      <Host {...(labelled ? { labelled: '' } : {})}>
        <div part="base" class="divider" {...baseAttributes}>
          <span part="line line-start" class="line line--start" aria-hidden="true"></span>
          <span part="label" class="label" id={LABEL_ID} hidden={!labelled}>
            <slot onSlotchange={this.syncLabel} />
          </span>
          <span part="line line-end" class="line line--end" aria-hidden="true"></span>
        </div>
      </Host>
    );
  }
}
