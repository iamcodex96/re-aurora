import { Component, Prop, h } from '@stencil/core';
import { isLabelSize, LABEL_SIZES } from './au-label.constants';

type LabelSize = (typeof LABEL_SIZES)[keyof typeof LABEL_SIZES];

@Component({
  tag: 'au-label',
  styleUrl: 'au-label.scss',
  scoped: true,
})
export class AuLabel {
  /** Native label association. Only resolves controls in the same DOM tree scope. */
  @Prop({ attribute: 'for', reflect: true }) htmlFor?: string;

  /** Adds a decorative required marker. The control itself must expose its required state. */
  @Prop({ reflect: true }) required = false;

  /** Typography scale for the label. Unknown values fall back to `medium`. */
  @Prop({ reflect: true }) size: LabelSize = LABEL_SIZES.medium;

  private get safeSize(): LabelSize {
    return isLabelSize(this.size) ? this.size : LABEL_SIZES.medium;
  }

  private renderContent() {
    return [
      <slot />,
      this.required ? (
        <span class="label__required-indicator" aria-hidden="true">
          *
        </span>
      ) : null,
    ];
  }

  render() {
    const className = `label label--${this.safeSize}`;
    const normalizedFor = this.htmlFor?.trim();

    if (normalizedFor) {
      return (
        <label class={className} htmlFor={normalizedFor}>
          {this.renderContent()}
        </label>
      );
    }

    return <span class={className}>{this.renderContent()}</span>;
  }
}
