import type { BuiltInIconName, CustomIconName, IconName } from './icon.constants.js';

/** Primitive values accepted for SVG attributes at runtime. */
export type IconAttributeValue = string | number | boolean | undefined;

/**
 * Framework-neutral SVG node shape.
 *
 * Lucide nodes can contain nested children as a third tuple item, for example
 * `['g', attributes, [['path', pathAttributes]]]`. Attributes are kept as
 * `object` so SVG prop interfaces from icon providers remain structurally
 * compatible; the registry validates every attribute value before storage.
 */
export type IconNode =
  | readonly [tagName: string, attributes: object]
  | readonly [tagName: string, attributes: object, children: readonly IconNode[]];

/** Structural subset of Lucide icon data consumed by Aurora's renderer. */
export interface IconDefinition {
  /** Optional metadata supplied by some icon sets; registration identity lives in IconRegistration.name. */
  readonly name?: string;
  readonly node: readonly IconNode[];
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
}

export interface IconRegistration {
  readonly name: BuiltInIconName | CustomIconName;
  readonly data: IconDefinition;
}

export type { IconName };
