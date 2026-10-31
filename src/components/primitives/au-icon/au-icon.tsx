import { Component, Host, Prop, State, h } from '@stencil/core';
import type { IconName } from '../../../foundations/icons/icon.constants';
import { getRegisteredIcon, subscribeToIconRegistry } from '../../../foundations/icons/icon-registry';
import type { IconDefinition, IconNode } from '../../../foundations/icons/icon.types';
import { ICON_SIZES, isAuIconSize } from './au-icon.constants';
import type { AuIconSize } from './au-icon.constants';

const svgAttributeAliases: Readonly<Record<string, string>> = {
  fillRule: 'fill-rule',
  clipRule: 'clip-rule',
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  strokeDashoffset: 'stroke-dashoffset',
};

const allowedSvgAttributes = new Set([
  'd', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'x1', 'x2', 'y1', 'y2',
  'rx', 'ry', 'points', 'fill', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width',
  'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset',
  'opacity', 'transform', 'vector-effect',
]);

@Component({
  tag: 'au-icon',
  styleUrl: 'au-icon.scss',
  shadow: true,
})
export class AuIcon {
  /** Stable identifier from ICONS or a registered `custom:` identifier. */
  @Prop({ reflect: true }) name?: IconName;

  /** Rendered icon size. Defaults to `medium`. */
  @Prop({ reflect: true }) size: AuIconSize = ICON_SIZES.medium;

  /** SVG stroke width. Invalid values fall back to 2. */
  @Prop({ attribute: 'stroke-width' }) strokeWidth = 2;

  /** Accessible name for a meaningful standalone icon. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  /** Explicitly hides or exposes the icon. Without this prop, a labelled icon is meaningful. */
  @Prop() decorative?: boolean;

  @State() private registryRevision = 0;

  private unsubscribeFromRegistry: (() => void) | undefined;

  connectedCallback(): void {
    this.unsubscribeFromRegistry?.();
    this.unsubscribeFromRegistry = subscribeToIconRegistry(() => {
      this.registryRevision += 1;
    });
  }

  disconnectedCallback(): void {
    this.unsubscribeFromRegistry?.();
    this.unsubscribeFromRegistry = undefined;
  }

  private get safeSize(): AuIconSize {
    return isAuIconSize(this.size) ? this.size : ICON_SIZES.medium;
  }

  private get safeStrokeWidth(): number {
    return Number.isFinite(this.strokeWidth) && this.strokeWidth > 0 ? this.strokeWidth : 2;
  }

  private get accessibleLabel(): string | undefined {
    const normalized = this.ariaLabel?.trim();
    return normalized || undefined;
  }

  private get isDecorative(): boolean {
    // An icon cannot be meaningful to assistive technology without an accessible name.
    return this.decorative === true || !this.accessibleLabel;
  }

  private renderNode([tagName, rawAttributes, children]: IconNode, index: number): ReturnType<typeof h> {
    const safeAttributes: Record<string, string | number | boolean> = {};

    for (const [attribute, value] of Object.entries(rawAttributes)) {
      const normalizedAttribute = svgAttributeAliases[attribute] ?? attribute.toLowerCase();
      if (!allowedSvgAttributes.has(normalizedAttribute)) continue;
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') continue;
      safeAttributes[normalizedAttribute] = value;
    }

    // The registry recursively validates element names and attributes before registration.
    const renderedChildren: ReturnType<typeof h>[] = children?.map((child, childIndex) => this.renderNode(child, childIndex)) ?? [];
    return h(tagName, { key: index, ...safeAttributes }, renderedChildren);
  }

  private renderDefinition(definition: IconDefinition) {
    const width = definition.width ?? definition.size ?? 24;
    const height = definition.height ?? definition.size ?? 24;
    const decorative = this.isDecorative;
    const hostAccessibilityAttributes = decorative
      ? { 'aria-hidden': 'true' as const }
      : { role: 'img' as const, 'aria-label': this.accessibleLabel as string };

    return (
      <Host {...hostAccessibilityAttributes}>
        <svg
          class={`icon__graphic icon__graphic--${this.safeSize}`}
          part="graphic"
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          stroke-width={this.safeStrokeWidth}
          stroke-linecap="round"
          stroke-linejoin="round"
          focusable="false"
          aria-hidden="true"
        >
          {definition.node.map((node, index) => this.renderNode(node, index))}
        </svg>
      </Host>
    );
  }

  render() {
    // Reading this state makes late icon registration trigger a Stencil rerender.
    void this.registryRevision;

    const definition = this.name ? getRegisteredIcon(this.name) : undefined;
    if (!definition) return <slot />;

    return this.renderDefinition(definition);
  }
}
