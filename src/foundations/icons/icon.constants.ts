import { ICONS } from './icon.constants.generated.js';
import { normalizeIconSlug } from './icon-slug.js';

export { ICONS };

/** Official Lucide kebab-case names exposed by Aurora. */
export type BuiltInIconName = (typeof ICONS.outline)[keyof typeof ICONS.outline];

/** Namespaced identifiers for application-provided icons. */
export type CustomIconName = `custom:${string}`;

/** Previous namespaced outline identifiers remain accepted during migration. */
export type LegacyIconName = `outline:${string}`;
export type IconName = BuiltInIconName | CustomIconName | LegacyIconName;

// Built on first use, so that importing this module only for its types or for `ICON_SIZES` has no
// load-time work (and a bundler can drop the `ICONS` object when nothing reads it).
let builtInIconNames: ReadonlySet<string> | undefined;
const getBuiltInIconNames = (): ReadonlySet<string> =>
  (builtInIconNames ??= new Set<string>(Object.values(ICONS.outline)));

/** Resolve legacy namespaces and semantic aliases to official Lucide slugs. */
export function normalizeIconName(value: string | undefined): BuiltInIconName | undefined {
  const slug = normalizeIconSlug(value);
  return slug !== undefined && getBuiltInIconNames().has(slug)
    ? (slug as BuiltInIconName)
    : undefined;
}

export function isBuiltInIconName(value: unknown): value is BuiltInIconName {
  return typeof value === 'string' && getBuiltInIconNames().has(value);
}

export { ICON_SIZES, isIconSize } from './icon-sizes.js';
export type { IconSize } from './icon-sizes.js';
