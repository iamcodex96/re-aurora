import { ICONS } from './icon.constants.generated.js';

export { ICONS };

/** Official Lucide kebab-case names exposed by Aurora. */
export type BuiltInIconName = (typeof ICONS.outline)[keyof typeof ICONS.outline];

/** Namespaced identifiers for application-provided icons. */
export type CustomIconName = `custom:${string}`;

/** Previous namespaced outline identifiers remain accepted during migration. */
export type LegacyIconName = `outline:${string}`;
export type IconName = BuiltInIconName | CustomIconName | LegacyIconName;

const builtInIconNames = new Set<string>(Object.values(ICONS.outline));
const legacyAliases: Readonly<Record<string, string>> = {
  home: 'house',
  close: 'x',
  warning: 'triangle-alert',
};

/** Resolve legacy namespaces and semantic aliases to official Lucide slugs. */
export function normalizeIconName(value: string | undefined): BuiltInIconName | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  const slug = value.startsWith('outline:') ? value.slice('outline:'.length) : value;
  const normalized = legacyAliases[slug] ?? slug;
  return builtInIconNames.has(normalized) ? (normalized as BuiltInIconName) : undefined;
}

export function isBuiltInIconName(value: unknown): value is BuiltInIconName {
  return typeof value === 'string' && builtInIconNames.has(value);
}

/** Shared size options for the au-icon primitive. */
export const ICON_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type IconSize = (typeof ICON_SIZES)[keyof typeof ICON_SIZES];

const iconSizeValues = new Set<string>(Object.values(ICON_SIZES));

export const isIconSize = (value: unknown): value is IconSize =>
  typeof value === 'string' && iconSizeValues.has(value);
