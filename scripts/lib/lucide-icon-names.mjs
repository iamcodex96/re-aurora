/**
 * Convert an official kebab-case Lucide slug into a stable TypeScript property key.
 *
 * Numeric segments after the first segment are separated with underscores. This
 * preserves segment boundaries: `arrow-down-0-1` becomes `arrowDown_0_1`, while
 * `arrow-down-01` becomes `arrowDown_01` instead of colliding at `arrowDown01`.
 */
export function toLucideIconKey(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`Invalid Lucide icon slug '${String(slug)}'.`);
  }

  const [first, ...segments] = slug.split('-');
  const initial = /^\d/.test(first) ? `icon${first[0].toUpperCase()}${first.slice(1)}` : first;
  return segments.reduce((key, segment) => {
    if (/^\d/.test(segment)) return `${key}_${segment}`;
    return `${key}${segment[0].toUpperCase()}${segment.slice(1)}`;
  }, initial);
}

/** Ensure source names remain unique after conversion to TypeScript property keys. */
export function createLucideIconEntries(slugs) {
  const entries = [];
  const keys = new Map();
  const values = new Set();

  for (const slug of [...slugs].sort((left, right) => left.localeCompare(right))) {
    const key = toLucideIconKey(slug);
    const previous = keys.get(key);
    if (previous)
      throw new Error(
        `Lucide icon slugs '${previous}' and '${slug}' collide at property '${key}'.`,
      );
    if (values.has(slug)) throw new Error(`Duplicate Lucide icon slug '${slug}'.`);
    keys.set(key, slug);
    values.add(slug);
    entries.push([key, slug]);
  }

  return entries;
}
