/**
 * Icon name normalization without a name list (spec `docs/specs/phase5-step8-foundations.md`, IC-D1).
 * It is a syntax check, so importing it costs nothing: no `ICONS` names object is pulled in.
 * `normalizeIconName` (the public, list-backed function) is built on it.
 */
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Stable semantic aliases and the previous namespaced outline identifiers. */
const legacyAliases: Readonly<Record<string, string>> = {
  home: 'house',
  close: 'x',
  warning: 'triangle-alert',
};

/**
 * Resolve an `outline:` prefix and the legacy aliases to a lowercase kebab-case Lucide slug, or
 * `undefined` when the value is not one (`custom:` names, other namespaces, other casing). It does not
 * say that the slug names a Lucide icon: only a registry, a core importer or the autoload hook can.
 */
export function normalizeIconSlug(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  const slug = value.startsWith('outline:') ? value.slice('outline:'.length) : value;
  const normalized = Object.prototype.hasOwnProperty.call(legacyAliases, slug)
    ? (legacyAliases[slug] as string)
    : slug;
  return slugPattern.test(normalized) ? normalized : undefined;
}
