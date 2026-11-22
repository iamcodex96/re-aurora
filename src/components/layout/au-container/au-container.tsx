import { Component, Prop, h } from '@stencil/core';
import { MARGIN, PADDING } from '../../../foundations/constants';
import {
  CONTAINER_SIZE,
  isContainerGutter,
  isContainerMargin,
  isContainerSize,
  toContainerSpacingClass,
} from './au-container.constants';
import type { ContainerGutter, ContainerMargin, ContainerSize } from './au-container.types';

@Component({
  tag: 'au-container',
  styleUrl: 'au-container.scss',
  shadow: true,
})
export class AuContainer {
  /** Maximum content width. Unsupported values fall back to `wide`. */
  @Prop({ reflect: true }) size: ContainerSize = CONTAINER_SIZE.wide;

  /** Inline padding around the content. Defaults to the shared medium padding preset. */
  @Prop({ reflect: true }) gutter: ContainerGutter = PADDING.medium;

  /** Block-axis outer spacing. Defaults to no additional margin. */
  @Prop({ reflect: true }) margin: ContainerMargin = MARGIN.none;

  /** Center the maximum-width container within its containing block. */
  @Prop({ reflect: true }) centered = true;

  private get safeSize(): ContainerSize {
    return isContainerSize(this.size) ? this.size : CONTAINER_SIZE.wide;
  }

  private get safeGutter(): ContainerGutter {
    return isContainerGutter(this.gutter) ? this.gutter : PADDING.medium;
  }

  private get safeMargin(): ContainerMargin {
    return isContainerMargin(this.margin) ? this.margin : MARGIN.none;
  }

  render() {
    const gutterClass = toContainerSpacingClass(this.safeGutter);
    const marginClass = toContainerSpacingClass(this.safeMargin);

    return (
      <div
        class={`container container--size-${this.safeSize} container--gutter-${gutterClass} container--margin-${marginClass}${this.centered ? ' container--centered' : ' container--start'}`}
        part="container"
      >
        <slot />
      </div>
    );
  }
}
