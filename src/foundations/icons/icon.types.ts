import type { BuiltInIconName, CustomIconName, IconName } from './icon.constants.js';

/** Primitive values accepted for SVG attributes at runtime. */
export type IconAttributeValue = string | number | boolean | undefined;

/** Framework-neutral, recursively nestable SVG node shape. */
export type IconNode =
  | readonly [tagName: string, attributes: object]
  | readonly [tagName: string, attributes: object, children: readonly IconNode[]];

/** Optional treatment retained for consumer-provided icon definitions. */
export type IconVariant = 'outline' | 'filled';

/** Structural SVG definition consumed by Aurora's native renderer. */
export interface IconDefinition {
  readonly variant?: IconVariant;
  readonly name?: string;
  readonly node: readonly IconNode[];
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
}

export interface IconRegistration {
  readonly name: BuiltInIconName | CustomIconName | IconName;
  readonly data: IconDefinition;
}

export type { IconName };
