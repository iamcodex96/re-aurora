import { Component, Element, Host, Prop, State, Watch, h } from '@stencil/core';
import type { IconName } from '../../../foundations/icons/icon.constants';
import { normalizeIconSlug } from '../../../foundations/icons/icon-slug';
import { warnOncePerDocument } from '../../../shared/warn-once';
import {
  getRegisteredIcon,
  subscribeToIconRegistry,
} from '../../../foundations/icons/icon-registry';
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

let iconLoaderModulePromise: Promise<typeof import('./icon-loader')> | undefined;

const allowedSvgAttributes = new Set([
  'd',
  'cx',
  'cy',
  'r',
  'x',
  'y',
  'width',
  'height',
  'x1',
  'x2',
  'y1',
  'y2',
  'rx',
  'ry',
  'points',
  'fill',
  'fill-rule',
  'clip-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'opacity',
  'transform',
  'vector-effect',
  'fill-opacity',
  'stroke-opacity',
  'stroke-miterlimit',
]);

@Component({
  tag: 'au-icon',
  styleUrl: 'au-icon.scss',
  shadow: true,
})
export class AuIcon {
  /** Preferred Lucide icon slug. It renders once registered, or loaded (core icons, or the autoload opt-in). */
  @Prop({ reflect: true }) icon?: IconName;

  /** @deprecated Use the `icon` property instead. Namespaced `outline:` values remain supported. */
  @Prop({ reflect: true }) name?: IconName;

  /** Optional CSS color value. Defaults to currentColor. */
  @Prop({ reflect: true }) color?: string;

  /** Optional SVG fill override. Lucide does not provide a separate filled icon catalogue. */
  @Prop({ reflect: true }) fill?: string;

  /** Rendered icon size. Defaults to `medium`. */
  @Prop({ reflect: true }) size: AuIconSize = ICON_SIZES.medium;

  /** SVG stroke width. Invalid values fall back to 2. */
  @Prop({ attribute: 'stroke-width' }) strokeWidth = 2;

  /** Accessible name for a meaningful standalone icon. */
  @Prop({ attribute: 'aria-label' }) ariaLabel?: string;

  /** Explicitly hides or exposes the icon. Without this prop, a labelled icon is meaningful. */
  @Prop() decorative?: boolean;

  @Element() private host!: HTMLElement;

  @State() private registryRevision = 0;

  private unsubscribeFromRegistry: (() => void) | undefined;

  private get requestedIcon(): IconName | undefined {
    return this.icon ?? this.name;
  }

  componentWillLoad(): void {
    // Start the import without delaying the component's first render/hydration.
    void this.loadIcon(this.requestedIcon);
  }

  @Watch('icon')
  protected iconChanged(newIcon?: IconName): void {
    void this.loadIcon(newIcon ?? this.name);
  }

  @Watch('name')
  protected nameChanged(newName?: IconName): void {
    if (!this.icon) void this.loadIcon(newName);
  }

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

  private async loadIcon(identifier?: IconName): Promise<void> {
    const name = normalizeIconSlug(identifier);
    if (!name || getRegisteredIcon(name)) return;

    const pendingModule = (iconLoaderModulePromise ??= import('./icon-loader'));
    try {
      const { loadBuiltInIcon } = await pendingModule;
      if ((await loadBuiltInIcon(name)) === undefined && !getRegisteredIcon(name)) {
        warnOncePerDocument(
          this.host.ownerDocument,
          `au-icon:unregistered:${name}`,
          `[au-icon:unregistered] The icon '${name}' is not registered, so the default slot is shown. ` +
            `Register it (registerLucideIcons(...) from '@re-code/aurora/icons', or registerIcons) ` +
            `or opt in to loading by name with enableIconAutoload() from '@re-code/aurora/icons/autoload'.`,
        );
      }
    } catch {
      if (iconLoaderModulePromise === pendingModule) iconLoaderModulePromise = undefined;
      // Keep the default slot available when the loader or an icon chunk cannot be loaded.
    }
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

  private renderNode(
    [tagName, rawAttributes, children]: IconNode,
    index: number,
  ): ReturnType<typeof h> {
    const safeAttributes: Record<string, string | number | boolean> = {};

    for (const [attribute, value] of Object.entries(rawAttributes)) {
      const normalizedAttribute = svgAttributeAliases[attribute] ?? attribute.toLowerCase();
      if (!allowedSvgAttributes.has(normalizedAttribute)) continue;
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean')
        continue;
      safeAttributes[normalizedAttribute] = value;
    }

    const renderedChildren: ReturnType<typeof h>[] =
      children?.map((child, childIndex) => this.renderNode(child, childIndex)) ?? [];
    return h(tagName, { key: index, ...safeAttributes }, renderedChildren);
  }

  private renderDefinition(definition: IconDefinition) {
    const width = definition.width ?? definition.size ?? 24;
    const height = definition.height ?? definition.size ?? 24;
    const decorative = this.isDecorative;
    const variant = definition.variant ?? 'outline';
    const filled = variant === 'filled';
    const hostAccessibilityAttributes = decorative
      ? { 'aria-hidden': 'true' as const }
      : { role: 'img' as const, 'aria-label': this.accessibleLabel as string };
    const hostStyle = this.color !== undefined ? { style: { color: this.color } } : {};

    return (
      <Host {...hostAccessibilityAttributes} {...hostStyle}>
        <svg
          class={`icon__graphic icon__graphic--${this.safeSize} icon__graphic--${variant}`}
          part="graphic"
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          fill={this.fill ?? (filled ? 'currentColor' : 'none')}
          stroke={filled && this.fill === undefined ? 'none' : 'currentColor'}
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

    const definition = this.requestedIcon ? getRegisteredIcon(this.requestedIcon) : undefined;
    if (!definition) return <slot />;

    return this.renderDefinition(definition);
  }
}
