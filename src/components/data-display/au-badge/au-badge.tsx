import { Component, Prop, h } from '@stencil/core';
import { resolveSize } from '../../../foundations/constants';
import {
  BADGE_COLOR,
  BADGE_SIZE,
  BADGE_VARIANT,
  isBadgeColor,
  isBadgeVariant,
} from './au-badge.constants';
import type { BadgeColor, BadgeSize, BadgeVariant } from './au-badge.types';

@Component({
  tag: 'au-badge',
  styleUrl: 'au-badge.scss',
  shadow: true,
})
export class AuBadge {
  /** Visual treatment. Unsupported values fall back to `soft`. */
  @Prop({ reflect: true }) variant: BadgeVariant = BADGE_VARIANT.soft;

  /** Semantic color intent. Unsupported values fall back to `neutral`. */
  @Prop({ reflect: true }) color: BadgeColor = BADGE_COLOR.neutral;

  /** Compact or regular badge sizing. Unsupported values fall back to `small`. */
  @Prop({ reflect: true }) size: BadgeSize = BADGE_SIZE.small;

  /** Use a fully rounded shape for compact labels. */
  @Prop({ reflect: true }) pill = false;

  private get safeVariant(): BadgeVariant {
    return isBadgeVariant(this.variant) ? this.variant : BADGE_VARIANT.soft;
  }

  private get safeColor(): BadgeColor {
    return isBadgeColor(this.color) ? this.color : BADGE_COLOR.neutral;
  }

  private get safeSize(): BadgeSize {
    return resolveSize(this.size, Object.values(BADGE_SIZE), BADGE_SIZE.small);
  }

  render() {
    return (
      <span
        class={`badge badge--${this.safeVariant} badge--color-${this.safeColor} badge--size-${this.safeSize}${this.pill ? ' badge--pill' : ''}`}
        part="badge"
      >
        <slot />
      </span>
    );
  }
}
